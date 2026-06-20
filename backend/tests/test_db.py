"""Unit tests for the database helpers in :mod:`main`."""

import sqlite3
from pathlib import Path

import main


def test_get_db_path_reads_env(db_path: Path) -> None:
    assert main.get_db_path() == db_path


def test_init_db_creates_todos_table(db_path: Path) -> None:
    with main.get_db() as db:
        row = db.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='todos'"
        ).fetchone()
    assert row is not None


def test_get_db_uses_row_factory(db_path: Path) -> None:
    with main.get_db() as db:
        db.execute("INSERT INTO todos (title) VALUES (?)", ("demo",))
        row = db.execute("SELECT id, title, done FROM todos").fetchone()
    # The row factory lets us read columns by name.
    assert isinstance(row, sqlite3.Row)
    assert row["title"] == "demo"
    assert row["done"] == 0
