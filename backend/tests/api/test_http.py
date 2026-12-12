from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from httpx import Response

from tests.conftest import API

ORIGIN = "http://localhost:3000"
TOO_BIG = 1_000_001


def assert_error(res: Response, status: int, code: str) -> None:
    assert res.status_code == status
    assert res.json()["error"]["code"] == code
    assert res.headers["access-control-allow-origin"] == ORIGIN


def test_body_limit_with_content_length(client: TestClient) -> None:
    res = client.post(f"{API}/forms", content=b" " * TOO_BIG, headers={"Origin": ORIGIN})
    assert_error(res, 413, "payload_too_large")


def test_body_limit_with_chunked_upload(client: TestClient) -> None:
    def chunks() -> Iterator[bytes]:
        for _ in range(11):
            yield b" " * 100_000

    res = client.post(f"{API}/forms", content=chunks(), headers={"Origin": ORIGIN})
    assert "content-length" not in res.request.headers
    assert_error(res, 413, "payload_too_large")


def test_unhandled_error_is_500_envelope_with_cors(client: TestClient) -> None:
    @client.app.get("/boom")  # type: ignore[attr-defined]  # TestClient.app is our FastAPI app
    def boom() -> None:
        raise RuntimeError("boom")

    assert_error(client.get("/boom", headers={"Origin": ORIGIN}), 500, "internal_error")


def test_not_found_has_cors(client: TestClient) -> None:
    assert_error(client.get(f"{API}/forms/nope", headers={"Origin": ORIGIN}), 404, "not_found")


@pytest.mark.parametrize("page", [0, 10_001, 999_999_999_999_999_999])
def test_page_is_bounded(client: TestClient, page: int) -> None:
    form_id = client.post(f"{API}/forms").json()["id"]
    res = client.get(f"{API}/forms/{form_id}/responses", params={"page": page})
    assert res.status_code == 422
