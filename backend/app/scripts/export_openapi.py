"""Write the OpenAPI schema to a file without starting a server.

    python -m app.scripts.export_openapi [path]   (default: openapi.json)
"""

import json
import sys
from pathlib import Path

from app.main import create_app


def main() -> None:
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "openapi.json")
    path.write_text(json.dumps(create_app().openapi(), indent=2) + "\n")
    print(f"Wrote {path}")


if __name__ == "__main__":
    main()
