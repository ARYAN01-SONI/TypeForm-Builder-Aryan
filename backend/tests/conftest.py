from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.db.base import Base
from app.main import create_app

API = "/api/v1"


@pytest.fixture
def client() -> Iterator[TestClient]:
    """A fresh app on an in-memory database for every test."""
    settings = Settings(database_url="sqlite://", public_base_url="http://test", _env_file=None)
    app = create_app(settings)
    Base.metadata.create_all(app.state.session_factory.kw["bind"])
    with TestClient(app) as test_client:
        yield test_client


def create_form(client: TestClient, *questions: dict[str, Any], title: str = "Test form") -> str:
    form_id: str = client.post(f"{API}/forms", json={"title": title}).json()["id"]
    for question in questions:
        res = client.post(f"{API}/forms/{form_id}/questions", json=question)
        assert res.status_code == 201, res.text
    return form_id


def get_form(client: TestClient, form_id: str) -> dict[str, Any]:
    res = client.get(f"{API}/forms/{form_id}")
    assert res.status_code == 200
    body: dict[str, Any] = res.json()
    return body


def publish(client: TestClient, form_id: str) -> str:
    res = client.post(f"{API}/forms/{form_id}/publish")
    assert res.status_code == 200, res.text
    slug: str = get_form(client, form_id)["slug"]
    return slug


def submit(client: TestClient, slug: str, answers: dict[str, Any]) -> Any:
    body = {"answers": [{"question_id": k, "value": v} for k, v in answers.items()]}
    return client.post(f"{API}/public/forms/{slug}/responses", json=body)
