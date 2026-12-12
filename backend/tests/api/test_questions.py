import pytest
from fastapi.testclient import TestClient

from tests.conftest import API, create_form, get_form, publish, submit


def titles(client: TestClient, form_id: str) -> list[str]:
    return [q["title"] for q in get_form(client, form_id)["questions"]]


def test_add_question_with_defaults(client: TestClient) -> None:
    form_id = create_form(client)
    res = client.post(f"{API}/forms/{form_id}/questions", json={"type": "rating"})
    assert res.status_code == 201
    q = res.json()
    assert q["properties"] == {"steps": 5, "shape": "star"}
    assert q["options"] == []
    assert q["position"] == 0

    choice = client.post(f"{API}/forms/{form_id}/questions", json={"type": "dropdown"}).json()
    assert [o["label"] for o in choice["options"]] == ["Choice 1", "Choice 2"]


def test_insert_at_position_keeps_positions_contiguous(client: TestClient) -> None:
    form_id = create_form(client, *({"type": "short_text", "title": t} for t in "ABC"))
    client.post(
        f"{API}/forms/{form_id}/questions",
        json={"type": "short_text", "title": "X", "position": 1},
    )
    questions = get_form(client, form_id)["questions"]
    assert [q["title"] for q in questions] == ["A", "X", "B", "C"]
    assert [q["position"] for q in questions] == [0, 1, 2, 3]


def test_invalid_properties_and_options_are_422(client: TestClient) -> None:
    form_id = create_form(client)
    res = client.post(
        f"{API}/forms/{form_id}/questions", json={"type": "rating", "properties": {"steps": 50}}
    )
    assert res.status_code == 422
    assert res.json()["error"]["details"][0]["field"] == "properties.steps"

    res = client.post(
        f"{API}/forms/{form_id}/questions",
        json={"type": "email", "options": [{"label": "nope"}]},
    )
    assert res.status_code == 422


def test_update_question_fields(client: TestClient) -> None:
    form_id = create_form(client, {"type": "number", "title": "Age", "description": "Years"})
    qid = get_form(client, form_id)["questions"][0]["id"]
    res = client.patch(
        f"{API}/forms/{form_id}/questions/{qid}",
        json={"title": "Your age?", "required": True, "properties": {"min": 18}},
    )
    assert res.status_code == 200
    q = res.json()
    assert (q["title"], q["required"], q["description"]) == ("Your age?", True, "Years")
    assert q["properties"] == {"min": 18, "max": None}

    cleared = client.patch(f"{API}/forms/{form_id}/questions/{qid}", json={"description": None})
    assert cleared.json()["description"] is None


def test_update_options_creates_updates_and_deletes(client: TestClient) -> None:
    form_id = create_form(
        client,
        {"type": "multiple_choice", "title": "Q", "options": [{"label": "A"}, {"label": "B"}]},
    )
    q = get_form(client, form_id)["questions"][0]
    a, b = q["options"]
    res = client.patch(
        f"{API}/forms/{form_id}/questions/{q['id']}",
        json={"options": [{"label": "New"}, {"id": b["id"], "label": "B2"}]},
    )
    assert res.status_code == 200
    options = res.json()["options"]
    assert [o["label"] for o in options] == ["New", "B2"]
    assert options[1]["id"] == b["id"]
    assert a["id"] not in {o["id"] for o in options}

    bad = client.patch(
        f"{API}/forms/{form_id}/questions/{q['id']}",
        json={"options": [{"id": "not-mine", "label": "x"}]},
    )
    assert bad.status_code == 422


def test_reorder(client: TestClient) -> None:
    form_id = create_form(client, *({"type": "short_text", "title": t} for t in "ABC"))
    ids = [q["id"] for q in get_form(client, form_id)["questions"]]
    res = client.put(
        f"{API}/forms/{form_id}/questions/order", json={"question_ids": [ids[2], ids[0], ids[1]]}
    )
    assert res.status_code == 200
    assert [q["title"] for q in res.json()] == ["C", "A", "B"]
    assert titles(client, form_id) == ["C", "A", "B"]


def test_reorder_requires_every_question_once(client: TestClient) -> None:
    form_id = create_form(client, *({"type": "short_text", "title": t} for t in "AB"))
    ids = [q["id"] for q in get_form(client, form_id)["questions"]]
    for bad in ([ids[0]], [ids[0], ids[0]], [*ids, "extra"]):
        res = client.put(f"{API}/forms/{form_id}/questions/order", json={"question_ids": bad})
        assert res.status_code == 422
    assert titles(client, form_id) == ["A", "B"]


def test_delete_unanswered_question_is_hard_delete(client: TestClient) -> None:
    form_id = create_form(client, *({"type": "short_text", "title": t} for t in "AB"))
    qid = get_form(client, form_id)["questions"][0]["id"]
    assert client.delete(f"{API}/forms/{form_id}/questions/{qid}").status_code == 204
    questions = get_form(client, form_id)["questions"]
    assert [(q["title"], q["position"]) for q in questions] == [("B", 0)]
    assert client.get(f"{API}/forms/{form_id}/summary").json()["questions"][0]["title"] == "B"


def test_delete_answered_question_is_soft_delete(client: TestClient) -> None:
    form_id = create_form(client, *({"type": "short_text", "title": t} for t in "AB"))
    slug = publish(client, form_id)
    a_id = get_form(client, form_id)["questions"][0]["id"]
    submit(client, slug, {a_id: "kept"})

    assert client.delete(f"{API}/forms/{form_id}/questions/{a_id}").status_code == 204
    assert titles(client, form_id) == ["B"]
    public = client.get(f"{API}/public/forms/{slug}").json()
    assert [q["title"] for q in public["questions"]] == ["B"]

    # Results still show the deleted question and its answer.
    page = client.get(f"{API}/forms/{form_id}/responses").json()
    columns = [(c["title"], c["deleted"]) for c in page["questions"]]
    assert columns == [("B", False), ("A", True)]
    assert page["items"][0]["answers"][0]["value"] == "kept"
    # And it can't be edited any more.
    res = client.patch(f"{API}/forms/{form_id}/questions/{a_id}", json={"title": "x"})
    assert res.status_code == 404


def test_removing_answered_option_soft_deletes_it(client: TestClient) -> None:
    form_id = create_form(
        client,
        {"type": "dropdown", "title": "Q", "options": [{"label": "A"}, {"label": "B"}]},
    )
    slug = publish(client, form_id)
    q = get_form(client, form_id)["questions"][0]
    a, b = q["options"]
    submit(client, slug, {q["id"]: [a["id"]]})

    client.patch(
        f"{API}/forms/{form_id}/questions/{q['id']}",
        json={"options": [b]},  # OptionOut round-trips as OptionIn
    )
    assert [o["label"] for o in get_form(client, form_id)["questions"][0]["options"]] == ["B"]
    stats = client.get(f"{API}/forms/{form_id}/summary").json()["questions"][0]["options"]
    assert [(o["label"], o["count"], o["deleted"]) for o in stats] == [
        ("A", 1, True),
        ("B", 0, False),
    ]


@pytest.mark.parametrize(
    "body",
    [
        {"type": "multiple_choice", "properties": {"allow_multiple": "yes"}},
        {"type": "short_text", "required": "yes"},
        {"type": "short_text", "position": "1"},
        {"type": "short_text", "colour": "red"},
    ],
)
def test_question_bodies_are_strict(client: TestClient, body: dict[str, object]) -> None:
    form_id = create_form(client)
    assert client.post(f"{API}/forms/{form_id}/questions", json=body).status_code == 422


def test_patch_merges_properties(client: TestClient) -> None:
    form_id = create_form(client, {"type": "rating", "properties": {"steps": 10, "shape": "heart"}})
    qid = get_form(client, form_id)["questions"][0]["id"]
    url = f"{API}/forms/{form_id}/questions/{qid}"
    assert client.patch(url, json={"properties": {"steps": 7}}).json()["properties"] == {
        "steps": 7,
        "shape": "heart",
    }
