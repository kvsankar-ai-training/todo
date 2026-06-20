"""Contract test: the committed openapi.json must match the live app.

This is the drift guard. If someone changes a route or model in ``main.py``
without regenerating ``openapi.json``, this test fails and tells them how to
fix it. Pre-commit runs the same check via ``export_openapi.py --check``.
"""

import importlib
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import export_openapi
import main


def test_committed_openapi_matches_app() -> None:
    spec_path = Path(export_openapi.__file__).parent / "openapi.json"
    assert spec_path.exists(), "openapi.json is missing; run: uv run python export_openapi.py"

    committed = spec_path.read_text(encoding="utf-8")
    expected = export_openapi.render()

    assert committed == expected, (
        "openapi.json is out of date. Regenerate it with: "
        "uv run python export_openapi.py"
    )


def test_docs_disabled_in_production(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    """With TODO_ENABLE_DOCS=0 the doc routes are gone, but the schema (used by
    export_openapi) is still generatable."""
    monkeypatch.setenv("TODO_ENABLE_DOCS", "0")
    monkeypatch.setenv("TODO_DB_PATH", str(tmp_path / "todos.db"))
    importlib.reload(main)
    try:
        client = TestClient(main.app)
        assert main.app.docs_url is None
        assert client.get("/docs").status_code == 404
        assert client.get("/openapi.json").status_code == 404
        # The app can still build the contract internally.
        assert "Todo" in main.app.openapi()["components"]["schemas"]
        # Real endpoints keep working with docs off.
        assert client.get("/todos").status_code == 200
    finally:
        # Restore the default (docs-enabled) app for the rest of the suite.
        monkeypatch.delenv("TODO_ENABLE_DOCS", raising=False)
        importlib.reload(main)
