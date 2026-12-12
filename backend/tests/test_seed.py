from collections.abc import Iterator

import pytest
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.time import utcnow
from app.db.base import Base
from app.db.session import create_db_engine, create_session_factory
from app.models import Form, Response
from app.schemas.form import FormSettings, Theme
from app.seed.run import seed_if_empty

SETTINGS = Settings(database_url="sqlite://", _env_file=None)


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_db_engine(SETTINGS.database_url)
    Base.metadata.create_all(engine)
    with create_session_factory(engine)() as s:
        yield s


def count(session: Session, model: type[Form] | type[Response]) -> int:
    return session.scalar(select(func.count()).select_from(model)) or 0


def test_seed_is_idempotent(session: Session) -> None:
    assert seed_if_empty(session, SETTINGS) is True
    assert (count(session, Form), count(session, Response)) == (3, 40)
    assert seed_if_empty(session, SETTINGS) is False
    assert (count(session, Form), count(session, Response)) == (3, 40)


def test_seed_runs_only_without_users(session: Session) -> None:
    seed_if_empty(session, SETTINGS)
    session.execute(delete(Form))
    session.commit()
    assert seed_if_empty(session, SETTINGS) is False
    assert count(session, Form) == 0


def test_seeded_responses_fall_within_the_form_lifetime(session: Session) -> None:
    seed_if_empty(session, SETTINGS)
    now = utcnow()
    for form in session.scalars(select(Form)):
        assert form.published_at is None or form.created_at <= form.published_at
        for response in form.responses:
            assert response.submitted_at is not None
            assert form.created_at <= response.started_at < response.submitted_at <= now


def test_seeded_theme_and_settings_match_the_schema(session: Session) -> None:
    seed_if_empty(session, SETTINGS)
    forms = list(session.scalars(select(Form)))
    for form in forms:
        Theme.model_validate(form.theme)
        FormSettings.model_validate(form.settings)
    assert any(form.theme for form in forms)


def test_seeded_feedback_follows_its_logic(session: Session) -> None:
    """Rating ≤ 2 jumps from Q3 to the last question; everyone else ends before it."""
    seed_if_empty(session, SETTINGS)
    form = session.scalars(select(Form).where(Form.slug == "feedback")).one()
    questions = form.active_questions
    rating, improve = questions[2], questions[-1]
    unhappy_path = {q.id for q in questions[:3]} | {improve.id}
    unhappy = 0
    for response in form.responses:
        answers = {a.question_id: a for a in response.answers}
        if (answers[rating.id].value_number or 0) <= 2:
            unhappy += 1
            assert improve.id in answers
            assert set(answers) <= unhappy_path
        else:
            assert improve.id not in answers
    assert 0 < unhappy < len(form.responses)
