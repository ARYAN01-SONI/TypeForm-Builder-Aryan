from logging.config import fileConfig

from alembic import context

import app.models  # noqa: F401  (registers every table on Base.metadata)
from app.core.config import get_settings
from app.db.base import Base
from app.db.session import create_db_engine

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Tests pass a URL explicitly; otherwise use the app's DATABASE_URL.
url = config.attributes.get("database_url") or get_settings().database_url


def run_migrations() -> None:
    engine = create_db_engine(url)
    with engine.connect() as connection:
        # Batch mode lets later migrations ALTER tables on SQLite (copy-and-move).
        context.configure(
            connection=connection, target_metadata=Base.metadata, render_as_batch=True
        )
        with context.begin_transaction():
            context.run_migrations()
    engine.dispose()


run_migrations()
