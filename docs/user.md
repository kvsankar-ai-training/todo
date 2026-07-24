# User Guide

This is a classic todo list you run on your own machine.

Once both servers are running (see the [developer guide](developer.md) for
setup), you can:

- **Add** a task — type it in the box and click **Add**.
- **Complete / reopen** a task — click the task text to toggle it (done
  tasks show a line through them).
- **Delete** a task — click its **Delete** button.

Each task shows the date and time it was created, next to its title.

Open the app at the URL Vite prints (default <http://localhost:5173>) — or use
VS Code's **Simple Browser** (Command Palette → *Simple Browser: Show*) to
preview it inside the editor.

> Note: tasks are saved in a SQLite database (`backend/todos.db`), so they
> persist across backend restarts. Delete that file to start from a clean slate.
