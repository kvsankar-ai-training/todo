"""API tests covering every Todo endpoint via the FastAPI TestClient."""

from fastapi.testclient import TestClient


def test_list_is_empty_initially(client: TestClient) -> None:
    response = client.get("/todos")
    assert response.status_code == 200
    assert response.json() == []


def test_create_todo(client: TestClient) -> None:
    response = client.post("/todos", json={"title": "Buy milk"})
    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Buy milk"
    assert body["done"] is False
    assert isinstance(body["id"], int)


def test_created_todo_appears_in_list(client: TestClient) -> None:
    client.post("/todos", json={"title": "Walk dog"})
    todos = client.get("/todos").json()
    assert [t["title"] for t in todos] == ["Walk dog"]


def test_toggle_todo_flips_done(client: TestClient) -> None:
    created = client.post("/todos", json={"title": "Task"}).json()

    toggled = client.put(f"/todos/{created['id']}").json()
    assert toggled["done"] is True

    toggled_again = client.put(f"/todos/{created['id']}").json()
    assert toggled_again["done"] is False


def test_toggle_missing_todo_returns_404(client: TestClient) -> None:
    response = client.put("/todos/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Todo not found"


def test_update_todo_changes_title(client: TestClient) -> None:
    created = client.post("/todos", json={"title": "Old title"}).json()

    updated = client.patch(f"/todos/{created['id']}", json={"title": "New title"})
    assert updated.status_code == 200
    body = updated.json()
    assert body["title"] == "New title"
    assert body["id"] == created["id"]


def test_update_todo_keeps_done_status(client: TestClient) -> None:
    created = client.post("/todos", json={"title": "Task"}).json()
    client.put(f"/todos/{created['id']}")  # mark done

    updated = client.patch(f"/todos/{created['id']}", json={"title": "Renamed"}).json()
    assert updated["done"] is True


def test_update_todo_trims_title(client: TestClient) -> None:
    created = client.post("/todos", json={"title": "Task"}).json()

    updated = client.patch(f"/todos/{created['id']}", json={"title": "  Trimmed  "}).json()
    assert updated["title"] == "Trimmed"


def test_update_rejects_empty_title(client: TestClient) -> None:
    created = client.post("/todos", json={"title": "Task"}).json()

    response = client.patch(f"/todos/{created['id']}", json={"title": "   "})
    assert response.status_code == 422


def test_update_missing_todo_returns_404(client: TestClient) -> None:
    response = client.patch("/todos/999", json={"title": "Nope"})
    assert response.status_code == 404
    assert response.json()["detail"] == "Todo not found"


def test_delete_todo(client: TestClient) -> None:
    created = client.post("/todos", json={"title": "Temp"}).json()

    response = client.delete(f"/todos/{created['id']}")
    assert response.status_code == 200
    assert response.json() == {"deleted": created["id"]}
    assert client.get("/todos").json() == []


def test_delete_missing_todo_returns_404(client: TestClient) -> None:
    response = client.delete("/todos/123")
    assert response.status_code == 404
    assert response.json()["detail"] == "Todo not found"


def test_create_requires_title(client: TestClient) -> None:
    response = client.post("/todos", json={})
    assert response.status_code == 422


def test_create_rejects_empty_title(client: TestClient) -> None:
    response = client.post("/todos", json={"title": ""})
    assert response.status_code == 422


def test_create_rejects_whitespace_title(client: TestClient) -> None:
    response = client.post("/todos", json={"title": "   "})
    assert response.status_code == 422


def test_create_trims_title(client: TestClient) -> None:
    body = client.post("/todos", json={"title": "  Buy eggs  "}).json()
    assert body["title"] == "Buy eggs"
