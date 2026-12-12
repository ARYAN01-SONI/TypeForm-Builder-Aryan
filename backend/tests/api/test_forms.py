import pytest
from fastapi.testclient import TestClient

from tests.conftest import API, create_form, get_form, publish, submit

TEXT = {"type": "short_text", "title": "Name?"}
CHOICE = {"type": "multiple_choice", "title": "Pick", "options": [{"label": "A"}, {"label": "B"}]}


def test_health(client: TestClient) -> None:
    assert client.get("/health").json() == {"status": "ok"}


def test_me_returns_default_creator(client: TestClient) -> None:
    assert client.get(f"{API}/me").json()["email"] == "creator@formflow.dev"


def test_create_form_defaults(client: TestClient) -> None:
    res = client.post(f"{API}/forms")
    assert res.status_code == 201
    body = res.json()
    assert body["title"] == "My new form"
    assert body["status"] == "draft"
    assert body["questions"] == []
    assert len(body["slug"]) == 8
    assert body["public_url"] == f"http://test/to/{body['slug']}"


def test_list_forms_with_response_counts(client: TestClient) -> None:
    busy = create_form(client, TEXT, title="Busy")
    create_form(client, title="Empty")
    slug = publish(client, busy)
    question_id = get_form(client, busy)["questions"][0]["id"]
    for name in ("Ann", "Bo"):
        assert submit(client, slug, {question_id: name}).status_code == 201

    forms = client.get(f"{API}/forms").json()
    assert [(f["title"], f["response_count"]) for f in forms] == [("Busy", 2), ("Empty", 0)]
    assert set(forms[1]) == {"id", "title", "status", "response_count", "updated_at", "public_url"}
    assert forms[0]["public_url"] == f"http://test/to/{slug}"


def test_get_rename_and_settings(client: TestClient) -> None:
    form_id = create_form(client)
    res = client.patch(
        f"{API}/forms/{form_id}",
        json={"title": "Renamed", "settings": {"thank_you_screen": {"title": "Thanks!"}}},
    )
    assert res.status_code == 200
    assert res.json()["title"] == "Renamed"
    assert get_form(client, form_id)["settings"] == {"thank_you_screen": {"title": "Thanks!"}}


@pytest.mark.parametrize("title", ["", "   "])
def test_rename_rejects_blank_title_with_envelope(client: TestClient, title: str) -> None:
    form_id = create_form(client, title="Kept")
    res = client.patch(f"{API}/forms/{form_id}", json={"title": title})
    assert res.status_code == 422
    error = res.json()["error"]
    assert error["code"] == "validation_error"
    assert error["details"][0]["field"] == "body.title"
    assert get_form(client, form_id)["title"] == "Kept"


def test_rename_trims_whitespace(client: TestClient) -> None:
    form_id = create_form(client)
    assert client.patch(f"{API}/forms/{form_id}", json={"title": "  Hi  "}).json()["title"] == "Hi"


def test_unknown_fields_are_rejected(client: TestClient) -> None:
    form_id = create_form(client)
    assert client.patch(f"{API}/forms/{form_id}", json={"titel": "typo"}).status_code == 422


def test_unknown_form_is_404_envelope(client: TestClient) -> None:
    res = client.get(f"{API}/forms/nope")
    assert res.status_code == 404
    assert res.json()["error"]["code"] == "not_found"


def test_delete_form_cascades(client: TestClient) -> None:
    form_id = create_form(client, TEXT)
    slug = publish(client, form_id)
    submit(client, slug, {get_form(client, form_id)["questions"][0]["id"]: "x"})
    assert client.delete(f"{API}/forms/{form_id}").status_code == 204
    assert client.get(f"{API}/forms/{form_id}").status_code == 404
    assert client.get(f"{API}/public/forms/{slug}").status_code == 404


def test_duplicate_is_deep_copy_without_responses(client: TestClient) -> None:
    form_id = create_form(client, TEXT, CHOICE, title="Original")
    slug = publish(client, form_id)
    original = get_form(client, form_id)
    submit(client, slug, {original["questions"][0]["id"]: "x"})

    res = client.post(f"{API}/forms/{form_id}/duplicate")
    assert res.status_code == 201
    copy = res.json()
    assert copy["title"] == "Copy of Original"
    assert copy["status"] == "draft"
    assert copy["slug"] != original["slug"]
    assert [q["title"] for q in copy["questions"]] == ["Name?", "Pick"]
    assert {q["id"] for q in copy["questions"]}.isdisjoint(q["id"] for q in original["questions"])
    copy_options = copy["questions"][1]["options"]
    assert [o["label"] for o in copy_options] == ["A", "B"]
    assert copy_options[0]["id"] != original["questions"][1]["options"][0]["id"]
    assert client.get(f"{API}/forms/{copy['id']}/responses").json()["total"] == 0


def test_publish_requires_a_question(client: TestClient) -> None:
    form_id = create_form(client)
    res = client.post(f"{API}/forms/{form_id}/publish")
    assert res.status_code == 409
    assert res.json()["error"]["code"] == "conflict"


def test_publish_and_unpublish(client: TestClient) -> None:
    form_id = create_form(client, TEXT)
    res = client.post(f"{API}/forms/{form_id}/publish").json()
    slug = get_form(client, form_id)["slug"]
    assert res == {"status": "published", "public_url": f"http://test/to/{slug}"}
    published_at = get_form(client, form_id)["published_at"]
    assert published_at is not None
    assert client.get(f"{API}/public/forms/{slug}").status_code == 200

    assert client.post(f"{API}/forms/{form_id}/unpublish").json()["status"] == "draft"
    assert client.get(f"{API}/public/forms/{slug}").status_code == 404

    # Same link after republishing; first publish time is kept.
    publish(client, form_id)
    assert get_form(client, form_id)["slug"] == slug
    assert get_form(client, form_id)["published_at"] == published_at


def test_unpublished_form_is_404_for_respondents(client: TestClient) -> None:
    form_id = create_form(client, TEXT)
    slug = publish(client, form_id)
    question_id = get_form(client, form_id)["questions"][0]["id"]
    client.post(f"{API}/forms/{form_id}/unpublish")
    assert client.get(f"{API}/public/forms/{slug}").status_code == 404
    assert submit(client, slug, {question_id: "late"}).status_code == 404
