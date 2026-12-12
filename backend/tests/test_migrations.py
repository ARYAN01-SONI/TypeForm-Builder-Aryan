from pathlib import Path

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import inspect, text

from app.db.base import Base
from app.db.session import create_db_engine

BACKEND = Path(__file__).resolve().parents[1]
# SQLite can't reflect `col DESC` indexes, so autogenerate can't compare them; checked by name.
DESC_INDEXES = {"ix_forms_owner_id_updated_at", "ix_responses_form_id_submitted_at"}


def alembic_config(url: str) -> Config:
    config = Config(BACKEND / "alembic.ini")
    config.set_main_option("script_location", str(BACKEND / "app/db/migrations"))
    config.attributes["database_url"] = url
    return config


def test_migration_matches_models(tmp_path: Path) -> None:
    url = f"sqlite:///{tmp_path / 'migrated.db'}"
    command.upgrade(alembic_config(url), "head")

    engine = create_db_engine(url)
    with engine.connect() as conn:
        diff = compare_metadata(MigrationContext.configure(conn), Base.metadata)
        indexes = {
            i["name"] for table in ("forms", "responses") for i in inspect(conn).get_indexes(table)
        }
    engine.dispose()
    assert [d for d in diff if getattr(d[1], "name", None) not in DESC_INDEXES] == []
    assert indexes >= DESC_INDEXES


def test_upgrade_keeps_existing_data(tmp_path: Path) -> None:
    """A database created by 0001 that already has forms upgrades cleanly to head."""
    url = f"sqlite:///{tmp_path / 'old.db'}"
    config = alembic_config(url)
    command.upgrade(config, "0001")
    engine = create_db_engine(url)
    with engine.begin() as conn:
        conn.execute(text("INSERT INTO users VALUES ('u', 'Ada', 'ada@x.io', '2026-01-01')"))
        conn.execute(
            text(
                "INSERT INTO forms (id, owner_id, title, slug, created_at, updated_at) "
                "VALUES ('f', 'u', 'Old form', 'oldform', '2026-01-01', '2026-01-01')"
            )
        )
    command.upgrade(config, "head")
    with engine.connect() as conn:
        assert conn.scalar(text("SELECT title FROM forms")) == "Old form"
        assert conn.scalar(text("SELECT COUNT(*) FROM logic_rules")) == 0
    command.downgrade(config, "0001")
    with engine.connect() as conn:
        assert "logic_rules" not in inspect(conn).get_table_names()
    engine.dispose()
