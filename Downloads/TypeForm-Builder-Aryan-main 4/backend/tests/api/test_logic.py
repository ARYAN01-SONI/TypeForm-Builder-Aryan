from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.conftest import API, create_form, get_form, publish, submit

# Q0 choice → Q1 rating → Q2 yes/no → Q3 text → Q4 number (required) → Q5 text
QUESTIONS: list[dict[str, Any]] = [
    {"type": "multiple_choice", "title": "Plan", "options": [{"label": "Free"}, {"label": "Pro"}]},
    {"type": "rating", "title": "Rate us", "required": True},
    {"type": "yes_no", "title": "Recommend?"},
    {"type": "short_text", "title": "Why?", "required": True},
    {"type": "number", "title": "Team size", "required": True},
    {"type": "short_text", "title": "Anything else?"},
]

Form = tuple[str, list[dict[str, Any]]]


@pytest.fixture
def form(client: TestClient) -> Form:
    form_id = create_form(client, *QUESTIONS)
    return form_id, get_form(client, form_id)["questions"]


def rule(source: dict[str, Any], op: str, target: dict[str, Any] | None, value: Any = None) -> Any:
    return {
        "question_id": source["id"],
        "op": op,
        "value": value,
        "target_question_id": target and target["id"],
    }


def put_logic(client: TestClient, form_id: str, *rules: Any) -> Any:
    return client.put(f"{API}/forms/{form_id}/logic", json={"rules": list(rules)})


def logic(client: TestClient, form_id: str) -> list[dict[str, Any]]:
    res = client.get(f"{API}/forms/{form_id}/logic")
    assert res.status_code == 200
    rules: list[dict[str, Any]] = res.json()
    return rules


def test_replace_logic_round_trip(client: TestClient, form: Form) -> None:
    form_id, q = form
    pro = q[0]["options"][1]["id"]
    rules = [
        rule(q[0], "is", q[2], pro),
        rule(q[1], "lte", None, 2),
        rule(q[1], "always", q[4]),
        rule(q[2], "is", q[5], False),
    ]
    res = put_logic(client, form_id, *rules)
    assert res.status_code == 200, res.text
    stored = [{k: v for k, v in r.items() if k != "id"} for r in logic(client, form_id)]
    assert stored == rules
    assert get_form(client, form_id)["logic"] == logic(client, form_id)
    slug = publish(client, form_id)
    assert client.get(f"{API}/public/forms/{slug}").json()["logic"] == logic(client, form_id)

    assert put_logic(client, form_id).status_code == 200
    assert logic(client, form_id) == []


def test_invalid_rules_are_422_with_a_field_per_rule(client: TestClient, form: Form) -> None:
    form_id, q = form
    other_id = create_form(client, QUESTIONS[0])
    other = get_form(client, other_id)["questions"][0]
    put_logic(client, form_id, rule(q[1], "lte", None, 2))
    res = put_logic(
        client,
        form_id,
        rule(other, "always", None),  # not this form's question
        rule(q[0], "always", other),  # target from another form
        rule(q[2], "always", q[1]),  # backward
        rule(q[2], "always", q[2]),  # to itself
        rule(q[3], "is", None, "x"),  # text types only support `always`
        rule(q[2], "eq", None, 1),  # yes/no supports `is` only
        rule(q[0], "is", None, other["options"][0]["id"]),  # another question's option
        rule(q[1], "gt", None, "3"),  # a number as a string
        rule(q[2], "is", None, 1),  # not a boolean
        rule(q[1], "always", None, 3),  # `always` has no value
        rule(q[1], "eq", None, 2.5),  # ratings are whole numbers
        rule(q[1], "gt", None, 6),  # beyond the 5 steps
    )
    assert res.status_code == 422
    error = res.json()["error"]
    assert error["code"] == "validation_error"
    fields = [d["field"] for d in error["details"]]
    assert fields == [
        "rules.0.question_id",
        "rules.1.target_question_id",
        "rules.2.target_question_id",
        "rules.3.target_question_id",
        "rules.4.op",
        "rules.5.op",
        "rules.6.value",
        "rules.7.value",
        "rules.8.value",
        "rules.9.value",
        "rules.10.value",
        "rules.11.value",
    ]
    assert "later question" in error["details"][2]["message"]
    # Nothing was replaced.
    assert len(logic(client, form_id)) == 1

    bad_op = put_logic(client, form_id, rule(q[1], "between", None, 2))
    assert bad_op.status_code == 422


def test_reorder_deletes_rules_that_now_jump_backwards(client: TestClient, form: Form) -> None:
    form_id, q = form
    put_logic(client, form_id, rule(q[1], "lte", q[4], 2), rule(q[2], "always", q[3]))
    order = [q[i]["id"] for i in (0, 4, 1, 2, 3, 5)]  # the target Q4 moves above its source
    res = client.put(f"{API}/forms/{form_id}/questions/order", json={"question_ids": order})
    assert res.status_code == 200
    assert [r["question_id"] for r in logic(client, form_id)] == [q[2]["id"]]


@pytest.mark.parametrize("answered", [False, True])
def test_deleting_a_question_deletes_its_rules(
    client: TestClient, form: Form, answered: bool
) -> None:
    """Hard and soft deletes alike drop rules from and to the question."""
    form_id, q = form
    if answered:
        slug = publish(client, form_id)
        res = submit(client, slug, {q[1]["id"]: 1, q[3]["id"]: "x", q[4]["id"]: 2})
        assert res.status_code == 201
    put_logic(
        client,
        form_id,
        rule(q[1], "lte", q[3], 2),  # from Q1 to Q3
        rule(q[3], "always", q[5]),  # from Q3
        rule(q[2], "always", q[4]),  # unrelated
    )
    assert client.delete(f"{API}/forms/{form_id}/questions/{q[3]['id']}").status_code == 204
    assert [r["question_id"] for r in logic(client, form_id)] == [q[2]["id"]]


def test_deleting_an_option_deletes_its_rules(client: TestClient, form: Form) -> None:
    form_id, q = form
    free, pro = q[0]["options"]
    put_logic(
        client, form_id, rule(q[0], "is", q[2], free["id"]), rule(q[0], "is", q[3], pro["id"])
    )
    res = client.patch(
        f"{API}/forms/{form_id}/questions/{q[0]['id']}",
        json={"options": [{"id": pro["id"], "label": "Pro"}, {"label": "Team"}]},
    )
    assert res.status_code == 200
    assert [r["value"] for r in logic(client, form_id)] == [pro["id"]]


def test_duplicate_copies_logic_with_the_new_ids(client: TestClient, form: Form) -> None:
    form_id, q = form
    put_logic(client, form_id, rule(q[0], "is", q[3], q[0]["options"][1]["id"]))
    copy = client.post(f"{API}/forms/{form_id}/duplicate").json()
    new = copy["questions"]
    assert copy["logic"][0] | {"id": None} == {
        "id": None,
        "question_id": new[0]["id"],
        "op": "is",
        "value": new[0]["options"][1]["id"],
        "target_question_id": new[3]["id"],
    }


def test_submit_enforces_required_only_on_the_path(client: TestClient, form: Form) -> None:
    """Rating ≤ 2 ends the form, so the required Q3 and Q4 are skipped."""
    form_id, q = form
    put_logic(client, form_id, rule(q[1], "lte", None, 2), rule(q[2], "is", q[4], True))
    slug = publish(client, form_id)

    low = submit(client, slug, {q[1]["id"]: 2, q[3]["id"]: "dropped", q[4]["id"]: "not a number"})
    assert low.status_code == 201, low.text
    stored = client.get(f"{API}/forms/{form_id}/responses/{low.json()['response_id']}").json()
    assert [a["question_id"] for a in stored["answers"]] == [q[1]["id"]]

    # Rating 4 continues; yes jumps over the required Q3 to Q4, which is then required.
    res = submit(client, slug, {q[1]["id"]: 4, q[2]["id"]: True})
    assert res.status_code == 422
    assert [d["question_id"] for d in res.json()["error"]["details"]] == [q[4]["id"]]

    # No jump: the required Q3 is on the path.
    res = submit(client, slug, {q[1]["id"]: 4, q[2]["id"]: False, q[4]["id"]: 3})
    assert [d["question_id"] for d in res.json()["error"]["details"]] == [q[3]["id"]]


def test_invalid_answer_on_the_path_is_still_rejected(client: TestClient, form: Form) -> None:
    form_id, q = form
    put_logic(client, form_id, rule(q[1], "lte", None, 2))
    slug = publish(client, form_id)
    res = submit(client, slug, {q[1]["id"]: 9})
    assert res.status_code == 422
    assert res.json()["error"]["details"][0]["question_id"] == q[1]["id"]
