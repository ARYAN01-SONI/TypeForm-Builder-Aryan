"""Idempotent demo seed: `python -m app.seed.run [--reset]`."""

import argparse
from datetime import timedelta
from random import Random

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.time import utcnow
from app.db.session import create_db_engine, create_session_factory
from app.models import User
from app.schemas.form import FormCreate
from app.schemas.logic import LogicRuleIn, LogicUpdate
from app.schemas.question import OptionIn, QuestionCreate
from app.schemas.response import AnswerIn, SubmitRequest
from app.seed.data import SEED_FORMS, SeedForm
from app.services.form_service import FormService
from app.services.logic_service import LogicService
from app.services.question_service import QuestionService
from app.services.response_service import ResponseService
from app.services.user_service import ensure_default_creator

RANDOM_SEED = 2026
CREATED_DAYS_AGO = 45  # responses are spread over the last 30 days


def seed(session: Session, settings: Settings) -> None:
    """Create the demo forms through the services, so the data obeys every business rule."""
    rng = Random(RANDOM_SEED)
    forms = FormService(session, settings, ensure_default_creator(session, settings))
    for spec in SEED_FORMS:
        _seed_form(session, forms, spec, rng)


def seed_if_empty(session: Session, settings: Settings) -> bool:
    """Seed a brand-new database only (no users yet), so deleted demo forms stay deleted."""
    if session.scalar(select(func.count(User.id))):
        return False
    seed(session, settings)
    return True


def _seed_form(session: Session, forms: FormService, spec: SeedForm, rng: Random) -> None:
    form = forms.create(FormCreate(title=spec.title))
    form.slug = spec.slug
    form.settings = spec.settings
    form.theme = spec.theme
    questions = QuestionService(session)
    created = [
        questions.create(
            form,
            QuestionCreate(
                type=q.type,
                title=q.title,
                description=q.description,
                required=q.required,
                properties=q.properties,
                options=[OptionIn(label=label) for label in q.options] or None,
            ),
        )
        for q in spec.questions
    ]
    rules = [
        LogicRuleIn(
            question_id=created[rule.source].id,
            op=rule.op,
            value=rule.value,
            target_question_id=None if rule.target is None else created[rule.target].id,
        )
        for rule in spec.logic
    ]
    LogicService(session).replace(form, LogicUpdate(rules=rules))
    now = utcnow()
    # Backdate the form so every seeded response falls between its creation and now.
    form.created_at = now - timedelta(days=CREATED_DAYS_AGO)
    if spec.published:
        forms.publish(form.id)
        form.published_at = form.created_at

    # Answers are generated for every question; submit keeps only those on the logic path.
    responses = ResponseService(session)
    for _ in range(spec.response_count):
        answers = []
        for q, model in zip(spec.questions, created, strict=True):
            value = q.answer(rng) if q.answer else None
            if value is None:
                continue
            if model.options:  # choice answers are generated as labels
                ids = {o.label: o.id for o in model.options}
                value = [ids[label] for label in value]
            answers.append(AnswerIn(question_id=model.id, value=value))
        response = responses.submit(form, SubmitRequest(answers=answers))
        response.submitted_at = now - timedelta(minutes=rng.randint(30, 60 * 24 * 30))
        response.started_at = response.submitted_at - timedelta(seconds=rng.randint(40, 400))
    session.commit()


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed the database with demo forms.")
    parser.add_argument("--reset", action="store_true", help="delete all data, then seed")
    args = parser.parse_args()

    settings = get_settings()
    with create_session_factory(create_db_engine(settings.database_url))() as session:
        if args.reset:
            session.execute(delete(User))  # cascades to forms and everything below them
            session.commit()
        print("Seeded demo data." if seed_if_empty(session, settings) else "Already seeded.")


if __name__ == "__main__":
    main()
