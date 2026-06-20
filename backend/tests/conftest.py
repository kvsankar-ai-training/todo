"""Shared pytest fixtures for the backend tests."""

import os
import sys
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Make ``main`` importable no matter which directory pytest is run from.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Redirect the database to a temp file *before* importing the app, so simply
# importing ``main`` never creates or touches the real ``todos.db``.
os.environ.setdefault(
    "TODO_DB_PATH", str(Path(tempfile.gettempdir()) / "todo_test_import.db")
)

import main  # noqa: E402  (import must follow the env var above)


@pytest.fixture
def db_path(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Give each test its own empty SQLite database."""
    path = tmp_path / "todos.db"
    monkeypatch.setenv("TODO_DB_PATH", str(path))
    main.init_db()
    return path


@pytest.fixture
def client(db_path: Path) -> TestClient:
    """A FastAPI test client backed by the per-test database."""
    return TestClient(main.app)
