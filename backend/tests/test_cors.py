"""Regression tests for production cross-origin chat streaming."""

from config import Config

FRONTEND_ORIGIN = "https://cha-cha-chaudari.harshakurtkoti.in"
UNKNOWN_ORIGIN = "https://untrusted.example"


def test_custom_domain_is_in_default_cors_allowlist():
    assert FRONTEND_ORIGIN in Config._DEFAULT_ORIGINS


def test_wildcard_config_is_not_allowed_for_credentialed_endpoints(monkeypatch):
    monkeypatch.setattr(Config, "FRONTEND_URL", "*")
    origins = Config.get_cors_origins()
    assert "*" not in origins
    assert FRONTEND_ORIGIN in origins


def test_stream_preflight_from_production_origin(client):
    response = client.options(
        "/llama-chat-stream",
        headers={
            "Origin": FRONTEND_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert response.status_code == 200
    assert response.headers["Access-Control-Allow-Origin"] == FRONTEND_ORIGIN
    assert "POST" in response.headers["Access-Control-Allow-Methods"]


def test_stream_response_from_production_origin(client):
    # An invalid payload avoids calling the LLM while testing actual POST CORS headers.
    response = client.post(
        "/llama-chat-stream",
        json={},
        headers={"Origin": FRONTEND_ORIGIN},
    )
    assert response.status_code == 400
    assert response.headers["Access-Control-Allow-Origin"] == FRONTEND_ORIGIN
    assert response.get_json()["error"]


def test_stream_rejects_untrusted_origin(client):
    response = client.post(
        "/llama-chat-stream",
        json={},
        headers={"Origin": UNKNOWN_ORIGIN},
    )
    assert "Access-Control-Allow-Origin" not in response.headers
