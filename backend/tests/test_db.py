"""Unit tests for the database helpers in :mod:`main`."""

import sqlite3
from pathlib import Path

import pytest

import main


def test_get_db_path_reads_env(db_path: Path) -> None:
    assert main.get_db_path() == db_path


def test_init_db_creates_todos_table(db_path: Path) -> None:
    with main.get_db() as db:
        row = db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='todos'"
        ).fetchone()
    assert row is not None


def test_init_db_migrates_legacy_table_without_created_at(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    path = tmp_path / "legacy.db"
    monkeypatch.setenv("TODO_DB_PATH", str(path))

    # Simulate a database created before the created_at column existed.
    with sqlite3.connect(path) as legacy_db:
        legacy_db.execute(
            "CREATE TABLE todos (id INTEGER PRIMARY KEY AUTOINCREMENT, "
            "title TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0)"
        )

    main.init_db()

    with main.get_db() as db:
        columns = {row["name"] for row in db.execute("PRAGMA table_info(todos)")}
    assert "created_at" in columns


def test_get_db_uses_row_factory(db_path: Path) -> None:
    with main.get_db() as db:
        db.execute("INSERT INTO todos (title) VALUES (?)", ("demo",))
        row = db.execute("SELECT id, title, done FROM todos").fetchone()
    # The row factory lets us read columns by name.
    assert isinstance(row, sqlite3.Row)
    assert row["title"] == "demo"
    assert row["done"] == 0
