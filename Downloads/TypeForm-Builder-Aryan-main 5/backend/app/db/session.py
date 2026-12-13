"""Engine and session factory. SQLite PRAGMAs are applied on every new connection."""

from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool


def _set_sqlite_pragmas(dbapi_connection: Any, _: Any) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON")  # SQLite ignores FKs without this
    cursor.execute("PRAGMA journal_mode = WAL")  # readers don't block the writer
    cursor.execute("PRAGMA busy_timeout = 5000")  # wait instead of failing on a brief lock
    cursor.close()


def create_db_engine(database_url: str) -> Engine:
    kwargs: dict[str, Any] = {}
    if database_url.startswith("sqlite"):
        # FastAPI may run a request's sync code on different threads.
        kwargs["connect_args"] = {"check_same_thread": False}
        if database_url in ("sqlite://", "sqlite:///:memory:"):
            # One shared connection, otherwise every connection gets its own empty DB.
            kwargs["poolclass"] = StaticPool
    engine = create_engine(database_url, **kwargs)
    if engine.dialect.name == "sqlite":
        event.listen(engine, "connect", _set_sqlite_pragmas)
    return engine


def create_session_factory(engine: Engine) -> sessionmaker[Session]:
    # expire_on_commit=False: objects stay readable after commit, so responses can be built.
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@contextmanager
def transaction(session: Session) -> Iterator[Session]:
    """Run a unit of work atomically: commit on success, roll back on any error.

    Equivalent to ``with session.begin():`` but also works when the request has already
    started a transaction by reading (SQLAlchemy autobegin).
    """
    try:
        yield session
        session.commit()
    except BaseException:
        session.rollback()
        raise
