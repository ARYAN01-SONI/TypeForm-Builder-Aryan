import csv
import io
import re
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.models import Response
from app.services import response_service
from tests.conftest import API, create_form, get_form, publish, submit

QUESTIONS: list[dict[str, Any]] = [
    {"type": "short_text", "title": "Name", "required": True},
    {"type": "email", "title": "Email"},
    {"type": "number", "title": "Age", "properties": {"min": 0, "max": 120}},
    {"type": "rating", "title": "Rate us", "required": True, "properties": {"steps": 5}},
    {"type": "yes_no", "title": "Recommend?"},
    {
        "type": "multiple_choice",
        "title": "Colours",
        "properties": {"allow_multiple": True},
        "options": [{"label": "Red"}, {"label": "Blue"}],
    },
]


@pytest.fixture
def survey(client: TestClient) -> tuple[str, str, dict[str, dict[str, Any]]]:
    form_id = create_form(client, *QUESTIONS)
    slug = publish(client, form_id)
    questions = {q["title"]: q for q in get_form(client, form_id)["questions"]}
    return form_id, slug, questions


def test_public_form_hides_drafts(client: TestClient) -> None:
    form_id = create_form(client, QUESTIONS[0])
    slug = get_form(client, form_id)["slug"]
    for res in (
        client.get(f"{API}/public/forms/{slug}"),
        client.get(f"{API}/public/forms/does-not-exist"),
        submit(client, slug, {}),
    ):
        assert res.status_code == 404
        assert res.json()["error"]["code"] == "not_found"


def test_public_form_shape(client: TestClient, survey: Any) -> None:
    _, slug, _ = survey
    body = client.get(f"{API}/public/forms/{slug}").json()
    assert "id" not in body
    assert body["slug"] == slug
    assert [q["title"] for q in body["questions"]] == [q["title"] for q in QUESTIONS]


def test_submit_success(client: TestClient, survey: Any) -> None:
    form_id, slug, q = survey
    red = q["Colours"]["options"][0]["id"]
    res = submit(
        client,
        slug,
        {
            q["Name"]["id"]: "Jane",
            q["Email"]["id"]: "jane@example.com",
            q["Age"]["id"]: 31,
            q["Rate us"]["id"]: 4,
            q["Recommend?"]["id"]: True,
            q["Colours"]["id"]: [red],
        },
    )
    assert res.status_code == 201
    response_id = res.json()["response_id"]

    detail = client.get(f"{API}/forms/{form_id}/responses/{response_id}").json()
    values = {a["question_id"]: a["value"] for a in detail["answers"]}
    assert values[q["Name"]["id"]] == "Jane"
    assert values[q["Age"]["id"]] == 31
    assert values[q["Recommend?"]["id"]] is True
    colours = next(a for a in detail["answers"] if a["question_id"] == q["Colours"]["id"])
    assert colours["selected_options"] == [{"id": red, "label": "Red", "deleted": False}]


def test_submit_422_lists_every_problem(client: TestClient, survey: Any) -> None:
    _, slug, q = survey
    res = submit(
        client,
        slug,
        {
            q["Email"]["id"]: "not-an-email",
            q["Age"]["id"]: 500,
            q["Rate us"]["id"]: 9,
            q["Colours"]["id"]: ["bogus"],
            "unknown-question": "x",
        },
    )
    assert res.status_code == 422
    error = res.json()["error"]
    assert error["code"] == "validation_error"
    problems = {d["question_id"]: d["message"] for d in error["details"]}
    assert problems == {
        "unknown-question": "This question is not part of the form.",
        q["Name"]["id"]: "Please fill this in.",
        q["Email"]["id"]: "Hmm, that email doesn't look right.",
        q["Age"]["id"]: "Please enter a number no greater than 120.",
        q["Rate us"]["id"]: "Please choose a rating from 1 to 5.",
        q["Colours"]["id"]: "Please choose one of the listed options.",
    }


def test_required_selection_asks_for_a_selection(client: TestClient, survey: Any) -> None:
    _, slug, q = survey
    res = submit(client, slug, {q["Name"]["id"]: "Jane"})
    details = res.json()["error"]["details"]
    assert details == [
        {"question_id": q["Rate us"]["id"], "field": None, "message": "Please make a selection."}
    ]


def test_submit_body_shape_is_validated(client: TestClient, survey: Any) -> None:
    _, slug, _ = survey
    res = client.post(f"{API}/public/forms/{slug}/responses", json={"answers": "nope"})
    assert res.status_code == 422
    assert res.json()["error"]["details"][0]["field"] == "body.answers"


def test_summary_numbers(client: TestClient, survey: Any) -> None:
    form_id, slug, q = survey
    red, blue = (o["id"] for o in q["Colours"]["options"])
    rows = [
        ("Ann", 5, True, [red, blue], 20),
        ("Bo", 4, True, [red], 30),
        ("Cy", 4, False, None, None),
        ("Di", 1, None, [blue], 40),
    ]
    for name, rating, yes, colours, age in rows:
        answers = {
            q["Name"]["id"]: name,
            q["Rate us"]["id"]: rating,
            q["Recommend?"]["id"]: yes,
            q["Colours"]["id"]: colours,
            q["Age"]["id"]: age,
        }
        assert submit(client, slug, answers).status_code == 201

    summary = client.get(f"{API}/forms/{form_id}/summary").json()
    assert summary["total_responses"] == 4
    stats = {s["title"]: s for s in summary["questions"]}

    assert stats["Rate us"]["kind"] == "rating"
    assert (stats["Rate us"]["average"], stats["Rate us"]["shape"]) == (3.5, "star")
    assert stats["Rate us"]["distribution"] == {"1": 1, "2": 0, "3": 0, "4": 2, "5": 1}

    assert (stats["Recommend?"]["yes"], stats["Recommend?"]["no"]) == (2, 1)
    assert stats["Recommend?"]["yes_percent"] == 66.7

    colours = stats["Colours"]
    assert colours["answered"] == 3
    assert [(o["label"], o["count"], o["percent"]) for o in colours["options"]] == [
        ("Red", 2, 66.7),
        ("Blue", 2, 66.7),
    ]

    assert (stats["Age"]["average"], stats["Age"]["min"], stats["Age"]["max"]) == (30, 20, 40)
    assert stats["Name"]["kind"] == "text"
    assert sorted(stats["Name"]["latest"]) == ["Ann", "Bo", "Cy", "Di"]
    assert stats["Email"]["answered"] == 0


def test_responses_pagination_and_delete(client: TestClient, survey: Any) -> None:
    form_id, slug, q = survey
    for i in range(3):
        submit(client, slug, {q["Name"]["id"]: f"P{i}", q["Rate us"]["id"]: 3})

    page = client.get(f"{API}/forms/{form_id}/responses", params={"page_size": 2}).json()
    assert (page["total"], page["page"], page["page_size"], len(page["items"])) == (3, 1, 2, 2)
    assert [c["title"] for c in page["questions"]] == [q["title"] for q in QUESTIONS]
    assert page["questions"][3]["properties"] == {"steps": 5, "shape": "star"}

    response_id = page["items"][0]["id"]
    url = f"{API}/forms/{form_id}/responses/{response_id}"
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404
    assert client.get(f"{API}/forms/{form_id}/summary").json()["total_responses"] == 2


def test_rating_distribution_survives_lowering_steps(client: TestClient) -> None:
    form_id = create_form(client, {"type": "rating", "title": "R", "properties": {"steps": 10}})
    slug = publish(client, form_id)
    qid = get_form(client, form_id)["questions"][0]["id"]
    for score in (9, 2):
        submit(client, slug, {qid: score})
    client.patch(f"{API}/forms/{form_id}/questions/{qid}", json={"properties": {"steps": 5}})

    stats = client.get(f"{API}/forms/{form_id}/summary").json()["questions"][0]
    assert sum(stats["distribution"].values()) == stats["answered"] == 2
    assert stats["distribution"]["9"] == 1


def test_choices_come_back_in_option_order(client: TestClient, survey: Any) -> None:
    form_id, slug, q = survey
    red, blue = (o["id"] for o in q["Colours"]["options"])
    for picked in ([blue, red], [red, blue]):
        submit(
            client, slug, {q["Name"]["id"]: "X", q["Rate us"]["id"]: 3, q["Colours"]["id"]: picked}
        )

    for response in client.get(f"{API}/forms/{form_id}/responses").json()["items"]:
        colours = next(a for a in response["answers"] if a["question_id"] == q["Colours"]["id"])
        assert colours["value"] == [red, blue]
        assert [o["label"] for o in colours["selected_options"]] == ["Red", "Blue"]


def test_csv_export(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(response_service, "EXPORT_BATCH", 1)  # exercise keyset paging
    form_id = create_form(
        client,
        {"type": "short_text", "title": "=Name"},
        {"type": "number", "title": "Delta"},
        {
            "type": "multiple_choice",
            "title": "Pick",
            "properties": {"allow_multiple": True},
            "options": [{"label": "A"}, {"label": "=B"}, {"label": "C"}],
        },
        {"type": "yes_no", "title": "Recommend?"},
    )
    slug = publish(client, form_id)
    q = {x["title"]: x for x in get_form(client, form_id)["questions"]}
    a, b, c = (o["id"] for o in q["Pick"]["options"])
    first = submit(
        client, slug, {q["=Name"]["id"]: "=1+1", q["Delta"]["id"]: -5.5, q["Pick"]["id"]: [b]}
    )
    submit(
        client,
        slug,
        {
            q["=Name"]["id"]: "Jane, Jr.",
            q["Delta"]["id"]: 3,
            q["Pick"]["id"]: [c, b, a],
            q["Recommend?"]["id"]: False,
        },
    )
    pick_url = f"{API}/forms/{form_id}/questions/{q['Pick']['id']}"
    client.patch(pick_url, json={"options": [{"id": a, "label": "A"}, {"id": b, "label": "=B"}]})
    client.delete(f"{API}/forms/{form_id}/questions/{q['Recommend?']['id']}")

    res = client.get(f"{API}/forms/{form_id}/responses/export.csv")
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("text/csv")
    assert f'filename="{slug}-responses.csv"' in res.headers["content-disposition"]
    assert res.content.startswith(b"\xef\xbb\xbf")
    header, newest, oldest = csv.reader(io.StringIO(res.content.decode("utf-8-sig")))
    assert header == [
        "Response ID",
        "Submitted at",
        "'=Name",
        "Delta",
        "Pick",
        "Recommend? (deleted)",
    ]
    assert newest[2:] == ["Jane, Jr.", "3", "A, =B, C (deleted)", "No"]
    assert oldest[0] == first.json()["response_id"]
    assert re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+00:00", oldest[1])
    assert oldest[2:] == ["'=1+1", "-5.5", "'=B", ""]


def test_summary_average_completion_time(client: TestClient, survey: Any) -> None:
    form_id, slug, q = survey
    assert client.get(f"{API}/forms/{form_id}/summary").json()["average_seconds"] is None
    for minutes in (1, 2):
        started = (datetime.now(UTC) - timedelta(minutes=minutes)).isoformat()
        body = {
            "answers": [
                {"question_id": q["Name"]["id"], "value": "A"},
                {"question_id": q["Rate us"]["id"], "value": 3},
            ],
            "started_at": started,
        }
        assert client.post(f"{API}/public/forms/{slug}/responses", json=body).status_code == 201

    average = client.get(f"{API}/forms/{form_id}/summary").json()["average_seconds"]
    assert average == pytest.approx(90, abs=2)


def test_summary_average_never_negative(client: TestClient, survey: Any) -> None:
    form_id, slug, q = survey
    body = {
        "answers": [
            {"question_id": q["Name"]["id"], "value": "A"},
            {"question_id": q["Rate us"]["id"], "value": 3},
        ]
    }
    assert client.post(f"{API}/public/forms/{slug}/responses", json=body).status_code == 201
    with client.app.state.session_factory() as session:  # type: ignore[attr-defined]
        for response in session.scalars(select(Response)):
            response.started_at = response.submitted_at + timedelta(hours=1)
        session.commit()
    assert client.get(f"{API}/forms/{form_id}/summary").json()["average_seconds"] == 0
