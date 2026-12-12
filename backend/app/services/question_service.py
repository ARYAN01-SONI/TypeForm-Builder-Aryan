"""Question use cases: add, edit (including options), delete (hard or soft), reorder.

Deleting a question or option, or a reorder, also deletes the logic rules it breaks."""

from typing import Any

from pydantic import ValidationError
from sqlalchemy import exists, select
from sqlalchemy.orm import Session

from app.core.errors import NotFound, ValidationFailed
from app.core.time import utcnow
from app.db.session import transaction
from app.models import Answer, AnswerChoice, Form, Question, QuestionOption
from app.question_types.registry import get_handler, uses_options
from app.schemas.common import ErrorDetail
from app.schemas.question import OptionIn, QuestionCreate, QuestionUpdate
from app.services.logic_service import prune_logic

DEFAULT_OPTION_LABELS = ("Choice 1", "Choice 2")


class QuestionService:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get(self, form: Form, question_id: str) -> Question:
        for q in form.active_questions:
            if q.id == question_id:
                return q
        raise NotFound("Question not found.")

    def create(self, form: Form, data: QuestionCreate) -> Question:
        properties = self._parse_properties(data.type, data.properties)
        if data.options is not None and not uses_options(data.type):
            raise _options_not_allowed()

        active = form.active_questions
        position = len(active) if data.position is None else min(data.position, len(active))
        with transaction(self.session):
            for q in active[position:]:
                q.position += 1
            question = Question(
                type=data.type,
                position=position,
                title=data.title,
                description=data.description,
                required=data.required,
                properties=properties,
            )
            if uses_options(data.type):
                labels = (
                    [o.label for o in data.options] if data.options else list(DEFAULT_OPTION_LABELS)
                )
                question.options = [
                    QuestionOption(position=i, label=label) for i, label in enumerate(labels)
                ]
            form.questions.append(question)
            self._renumber(form)
        return question

    def update(self, form: Form, question_id: str, data: QuestionUpdate) -> Question:
        question = self.get(form, question_id)
        fields = data.model_fields_set
        properties = (
            # Merge, so autosave can send only the changed keys.
            self._parse_properties(question.type, {**question.properties, **data.properties})
            if data.properties is not None
            else None
        )
        if data.options is not None:
            if not uses_options(question.type):
                raise _options_not_allowed()
            self._check_option_ids(question, data.options)

        with transaction(self.session):
            if data.title is not None:
                question.title = data.title
            if "description" in fields:
                question.description = data.description
            if data.required is not None:
                question.required = data.required
            if properties is not None:
                question.properties = properties
            if data.options is not None:
                self._sync_options(question, data.options)
                prune_logic(form)
            question.updated_at = utcnow()
            form.updated_at = utcnow()
        return question

    def delete(self, form: Form, question_id: str) -> None:
        """Hard delete when unanswered; otherwise soft delete so results stay readable."""
        question = self.get(form, question_id)
        with transaction(self.session):
            if self._exists(Answer.question_id == question.id):
                question.deleted_at = utcnow()
            else:
                form.questions.remove(question)  # delete-orphan → DELETE on flush
            self._renumber(form)
            prune_logic(form)

    def reorder(self, form: Form, question_ids: list[str]) -> list[Question]:
        active = {q.id: q for q in form.active_questions}
        if len(question_ids) != len(active) or set(question_ids) != set(active):
            raise ValidationFailed(
                "question_ids must list every question of the form exactly once.",
                [ErrorDetail(field="question_ids", message="Expected each question ID once.")],
            )
        with transaction(self.session):
            for position, question_id in enumerate(question_ids):
                active[question_id].position = position
            self._renumber(form)
            prune_logic(form)
        return form.active_questions

    def _exists(self, condition: Any) -> bool:
        return bool(self.session.scalar(select(exists().where(condition))))

    @staticmethod
    def _parse_properties(question_type: str, raw: dict[str, Any] | None) -> dict[str, Any]:
        try:
            return get_handler(question_type).parse_properties(raw)
        except ValidationError as exc:
            details = [
                ErrorDetail(
                    field=".".join(["properties", *map(str, e["loc"])]),
                    message=e["msg"],
                )
                for e in exc.errors()
            ]
            raise ValidationFailed("The question properties are invalid.", details) from exc

    def _check_option_ids(self, question: Question, items: list[OptionIn]) -> None:
        existing = {o.id for o in question.active_options}
        ids = [item.id for item in items if item.id is not None]
        details = [
            ErrorDetail(field=f"options.{i}.id", message="Unknown option for this question.")
            for i, item in enumerate(items)
            if item.id is not None and item.id not in existing
        ]
        if len(set(ids)) != len(ids):
            details.append(ErrorDetail(field="options", message="Option IDs must be unique."))
        if details:
            raise ValidationFailed("The options are invalid.", details)

    def _sync_options(self, question: Question, items: list[OptionIn]) -> None:
        existing = {o.id: o for o in question.active_options}
        kept: set[str] = set()
        for position, item in enumerate(items):
            if item.id is not None:
                option = existing[item.id]
                option.label = item.label
                option.position = position
                kept.add(item.id)
            else:
                question.options.append(QuestionOption(position=position, label=item.label))
        for option_id, option in existing.items():
            if option_id in kept:
                continue
            if self._exists(AnswerChoice.option_id == option_id):
                option.deleted_at = utcnow()
            else:
                question.options.remove(option)
        question.options.sort(key=lambda o: o.position)

    @staticmethod
    def _renumber(form: Form) -> None:
        """Keep active positions contiguous (0..n-1) and the in-memory list in order."""
        ordered = sorted(form.active_questions, key=lambda q: q.position)
        for position, q in enumerate(ordered):
            q.position = position
        form.questions.sort(key=lambda q: (q.deleted_at is not None, q.position))
        form.updated_at = utcnow()


def _options_not_allowed() -> ValidationFailed:
    return ValidationFailed(
        "Only multiple choice and dropdown questions have options.",
        [ErrorDetail(field="options", message="Options are not allowed for this type.")],
    )
