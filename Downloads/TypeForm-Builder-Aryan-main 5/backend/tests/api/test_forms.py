from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.models import Form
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
    assert set(forms[1]) == {
        "id",
        "title",
        "status",
        "response_count",
        "updated_at",
        "public_url",
        "accent_color",
    }
    assert forms[0]["public_url"] == f"http://test/to/{slug}"


def test_get_rename_and_settings(client: TestClient) -> None:
    form_id = create_form(client)
    res = client.patch(
        f"{API}/forms/{form_id}",
        json={"title": "Renamed", "settings": {"thank_you_screen": {"title": "Thanks!"}}},
    )
    assert res.status_code == 200
    assert res.json()["title"] == "Renamed"
    assert get_form(client, form_id)["settings"]["thank_you_screen"]["title"] == "Thanks!"


def patch_form(client: TestClient, form_id: str, body: dict[str, Any]) -> Any:
    return client.patch(f"{API}/forms/{form_id}", json=body)


def test_theme_patches_merge_and_null_clears(client: TestClient) -> None:
    form_id = create_form(client)
    dark = {"background_color": "#191919", "question_color": "#FFFFFF", "font": "lora"}
    assert patch_form(client, form_id, {"theme": dark}).status_code == 200
    res = patch_form(client, form_id, {"theme": {"button_color": "#0445af", "font": None}})
    theme = res.json()["theme"]
    assert theme["background_color"] == "#191919"  # kept
    assert theme["button_color"] == "#0445af"  # added
    assert theme["font"] is None  # cleared
    assert get_form(client, form_id)["theme"] == theme

    forms = client.get(f"{API}/forms").json()
    assert forms[0]["accent_color"] == "#0445af"


def test_settings_screens_merge_key_by_key(client: TestClient) -> None:
    form_id = create_form(client)
    screen = {"title": "Thanks!", "description": "Bye", "button_text": "More"}
    patch_form(client, form_id, {"settings": {"thank_you_screen": screen}})
    patch_form(client, form_id, {"settings": {"welcome_screen": {"title": "Hi"}}})
    res = patch_form(
        client,
        form_id,
        {"settings": {"thank_you_screen": {"description": None, "button_url": "https://x.io/a"}}},
    )
    settings = res.json()["settings"]
    assert settings["welcome_screen"]["title"] == "Hi"
    thank_you = settings["thank_you_screen"]
    assert (thank_you["title"], thank_you["description"]) == ("Thanks!", None)
    assert (thank_you["button_text"], thank_you["button_url"]) == ("More", "https://x.io/a")

    res = patch_form(client, form_id, {"settings": {"welcome_screen": None}})
    assert res.json()["settings"]["welcome_screen"] is None


@pytest.mark.parametrize(
    ("body", "field"),
    [
        ({"theme": {"button_color": "red"}}, "body.theme.button_color"),
        ({"theme": {"answer_color": "#12345"}}, "body.theme.answer_color"),
        ({"theme": {"font": "comic_sans"}}, "body.theme.font"),
        ({"theme": {"background_image": "x"}}, "body.theme.background_image"),
        ({"settings": {"thank_you_screen": {"button_url": "javascript:alert(1)"}}}, None),
        ({"settings": {"thank_you_screen": {"button_text": "x" * 41}}}, None),
        ({"settings": {"footer": {}}}, "body.settings.footer"),
    ],
)
def test_invalid_theme_and_settings_are_rejected(
    client: TestClient, body: dict[str, Any], field: str | None
) -> None:
    form_id = create_form(client)
    res = patch_form(client, form_id, body)
    assert res.status_code == 422
    if field:
        assert res.json()["error"]["details"][0]["field"] == field
    assert get_form(client, form_id)["theme"]["button_color"] is None


def test_public_form_returns_theme_and_settings(client: TestClient) -> None:
    form_id = create_form(client, TEXT)
    patch_form(
        client,
        form_id,
        {"theme": {"font": "nunito"}, "settings": {"thank_you_screen": {"title": "Done"}}},
    )
    slug = publish(client, form_id)
    body = client.get(f"{API}/public/forms/{slug}").json()
    assert body["theme"]["font"] == "nunito"
    assert body["settings"]["thank_you_screen"]["title"] == "Done"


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


def test_invalid_stored_json_is_dropped_on_read_and_patch(client: TestClient) -> None:
    form_id = create_form(client)
    with client.app.state.session_factory() as session:  # type: ignore[attr-defined]
        form = session.get(Form, form_id)
        form.theme = {"button_color": "red", "font": "lora", "legacy": 1}
        form.settings = {"thank_you_screen": {"title": "Hi", "button_url": 5}, "footer": {}}
        session.commit()

    body = get_form(client, form_id)
    assert (body["theme"]["button_color"], body["theme"]["font"]) == (None, "lora")
    assert body["settings"]["thank_you_screen"] == {
        "title": "Hi",
        "description": None,
        "button_text": None,
        "button_url": None,
    }

    assert patch_form(client, form_id, {"theme": {"answer_color": "#123456"}}).status_code == 200
    with client.app.state.session_factory() as session:  # type: ignore[attr-defined]
        assert session.get(Form, form_id).theme == {"font": "lora", "answer_color": "#123456"}


def test_screen_text_is_stripped_and_links_ignore_case(client: TestClient) -> None:
    form_id = create_form(client)
    screen = {"title": "  Thanks  ", "button_text": "   ", "button_url": "HTTPS://X.IO"}
    res = patch_form(client, form_id, {"settings": {"thank_you_screen": screen}})
    assert res.status_code == 200
    thank_you = res.json()["settings"]["thank_you_screen"]
    assert (thank_you["title"], thank_you["button_text"]) == ("Thanks", "")
    assert thank_you["button_url"] == "HTTPS://X.IO"


def test_null_theme_or_settings_clears_it(client: TestClient) -> None:
    form_id = create_form(client)
    patch_form(client, form_id, {"theme": {"font": "lora"}, "settings": {"welcome_screen": {}}})
    res = patch_form(client, form_id, {"theme": None})
    assert res.json()["theme"]["font"] is None
    assert res.json()["settings"]["welcome_screen"] is not None  # untouched
