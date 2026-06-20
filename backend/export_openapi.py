"""Export the FastAPI OpenAPI schema to ``openapi.json`` (the API contract).

The committed ``backend/openapi.json`` is the published, reviewable contract
for the API. It is generated from the live app so the code stays the single
source of truth.

Usage::

    uv run python export_openapi.py          # (re)write openapi.json
    uv run python export_openapi.py --check   # fail if it is out of date

The ``--check`` mode is what pre-commit and CI run: it regenerates the schema
in memory and exits non-zero if the committed file differs, so the contract
can never drift from the code.
"""

import json
import sys
from pathlib import Path

# Make ``import main`` work no matter what directory this is run from.
sys.path.insert(0, str(Path(__file__).parent))

from main import app  # noqa: E402  (import after sys.path tweak)

SPEC_PATH = Path(__file__).parent / "openapi.json"


def render() -> str:
    """Return the OpenAPI schema as deterministic JSON text.

    ``sort_keys`` keeps the output stable across machines and Python runs so
    the drift check only fires on real contract changes.
    """
    return json.dumps(app.openapi(), indent=2, sort_keys=True, ensure_ascii=False) + "\n"


def main() -> int:
    text = render()
    check = "--check" in sys.argv[1:]

    if check:
        current = SPEC_PATH.read_text(encoding="utf-8") if SPEC_PATH.exists() else ""
        if current != text:
            print(
                f"{SPEC_PATH.name} is out of date. "
                "Regenerate it with: uv run python export_openapi.py",
                file=sys.stderr,
            )
            return 1
        return 0

    SPEC_PATH.write_text(text, encoding="utf-8")
    print(f"Wrote {SPEC_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
