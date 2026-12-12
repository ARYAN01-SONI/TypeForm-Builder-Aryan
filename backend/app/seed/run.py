"""Idempotent demo seed: `python -m app.seed.run [--reset]`."""

import argparse
from datetime import timedelta
from random import Random

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.time import utcnow
from app.db.session import create_db_engine, create_session_factory
from app.models import Form
from app.schemas.form import FormCreate
from app.schemas.question import OptionIn, QuestionCreate
from app.schemas.response import AnswerIn, SubmitRequest
from app.seed.data import SEED_FORMS, SeedForm
from app.services.form_service import FormService
from app.services.question_service import QuestionService
from app.services.response_service import ResponseService
from app.services.user_service import ensure_default_creator

RANDOM_SEED = 2026


def seed(session: Session, settings: Settings) -> None:
    """Create the demo forms through the services, so the data obeys every business rule."""
    rng = Random(RANDOM_SEED)
    forms = FormService(session, settings, ensure_default_creator(session, settings))
    for spec in SEED_FORMS:
        _seed_form(session, forms, spec, rng)


def seed_if_empty(session: Session, settings: Settings) -> bool:
    if session.scalar(select(func.count(Form.id))):
        return False
    seed(session, settings)
    return True


def _seed_form(session: Session, forms: FormService, spec: SeedForm, rng: Random) -> None:
    form = forms.create(FormCreate(title=spec.title))
    form.slug = spec.slug
    form.settings = spec.settings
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
    if spec.published:
        forms.publish(form.id)

    responses = ResponseService(session)
    now = utcnow()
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
    parser.add_argument("--reset", action="store_true", help="delete all forms, then seed")
    args = parser.parse_args()

    settings = get_settings()
    with create_session_factory(create_db_engine(settings.database_url))() as session:
        if args.reset:
            session.execute(delete(Form))  # cascades to questions, responses, answers
            session.commit()
        print("Seeded demo data." if seed_if_empty(session, settings) else "Already seeded.")


if __name__ == "__main__":
    main()
