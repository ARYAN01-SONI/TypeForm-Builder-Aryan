from pathlib import Path

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import inspect

from app.db.base import Base
from app.db.session import create_db_engine

BACKEND = Path(__file__).resolve().parents[1]
# SQLite can't reflect `col DESC` indexes, so autogenerate can't compare them; checked by name.
DESC_INDEXES = {"ix_forms_owner_id_updated_at", "ix_responses_form_id_submitted_at"}


def test_migration_matches_models(tmp_path: Path) -> None:
    url = f"sqlite:///{tmp_path / 'migrated.db'}"
    config = Config(BACKEND / "alembic.ini")
    config.set_main_option("script_location", str(BACKEND / "app/db/migrations"))
    config.attributes["database_url"] = url
    command.upgrade(config, "head")

    engine = create_db_engine(url)
    with engine.connect() as conn:
        diff = compare_metadata(MigrationContext.configure(conn), Base.metadata)
        indexes = {
            i["name"] for table in ("forms", "responses") for i in inspect(conn).get_indexes(table)
        }
    engine.dispose()
    assert [d for d in diff if getattr(d[1], "name", None) not in DESC_INDEXES] == []
    assert indexes >= DESC_INDEXES
