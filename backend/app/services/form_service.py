"""Form use cases: workspace list, CRUD, duplicate, publish / unpublish, public lookup."""

from typing import Any

from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import Conflict, NotFound
from app.core.ids import new_id, new_slug
from app.core.time import utcnow
from app.db.session import transaction
from app.models import (
    DEFAULT_FORM_TITLE,
    Form,
    FormStatus,
    LogicRule,
    Question,
    QuestionOption,
    User,
)
from app.repositories.form_repo import FormRepository
from app.schemas.form import (
    FORM_TITLE_MAX,
    FormCreate,
    FormListItem,
    FormSettings,
    FormUpdate,
    PublishResult,
    Theme,
    lenient,
)

MAX_SLUG_ATTEMPTS = 10
COPY_PREFIX = "Copy of "


class FormService:
    def __init__(self, session: Session, settings: Settings, owner: User) -> None:
        self.session = session
        self.settings = settings
        self.owner = owner
        self.forms = FormRepository(session)

    def list(self) -> list[FormListItem]:
        rows = self.forms.list_with_counts(self.owner.id)
        return [
            FormListItem(**row._mapping, public_url=self.settings.public_url_for(row.slug))
            for row in rows
        ]

    def get(self, form_id: str) -> Form:
        form = self.forms.get(self.owner.id, form_id)
        if form is None:
            raise NotFound("Form not found.")
        return form

    def public_url(self, form: Form) -> str:
        return self.settings.public_url_for(form.slug)

    def create(self, data: FormCreate) -> Form:
        form = Form(
            owner_id=self.owner.id,
            title=data.title or DEFAULT_FORM_TITLE,
            slug=self._unique_slug(),
            status=FormStatus.DRAFT,
            questions=[],
        )
        with transaction(self.session):
            self.session.add(form)
        return form

    def update(self, form_id: str, data: FormUpdate) -> Form:
        form = self.get(form_id)
        sent = data.model_fields_set
        # Validated before the transaction, so an invalid result never commits.
        theme = _merged(Theme, form.theme, data.theme) if "theme" in sent else None
        settings = (
            _merged(FormSettings, form.settings, data.settings) if "settings" in sent else None
        )
        with transaction(self.session):
            if data.title is not None:
                form.title = data.title
            if theme is not None:
                form.theme = theme
            if settings is not None:
                form.settings = settings
            form.updated_at = utcnow()
        return form

    def delete(self, form_id: str) -> None:
        form = self.get(form_id)
        with transaction(self.session):
            self.session.delete(form)  # ON DELETE CASCADE removes everything below it

    def duplicate(self, form_id: str) -> Form:
        """Deep-copy active questions, options and logic with new IDs. Responses aren't copied."""
        source = self.get(form_id)
        ids: dict[str, str] = {}  # source question / option ID → the copy's ID

        def copy_id(source_id: str) -> str:
            ids[source_id] = new_id()
            return ids[source_id]

        questions = [
            Question(
                id=copy_id(q.id),
                position=position,
                type=q.type,
                title=q.title,
                description=q.description,
                required=q.required,
                properties=dict(q.properties),
                options=[
                    QuestionOption(id=copy_id(o.id), position=i, label=o.label)
                    for i, o in enumerate(q.active_options)
                ],
            )
            for position, q in enumerate(source.active_questions)
        ]
        copy = Form(
            owner_id=self.owner.id,
            title=f"{COPY_PREFIX}{source.title}"[:FORM_TITLE_MAX],
            slug=self._unique_slug(),
            status=FormStatus.DRAFT,
            theme=dict(source.theme),
            settings=dict(source.settings),
            questions=questions,
            logic_rules=[
                LogicRule(
                    question_id=ids[r.question_id],
                    position=r.position,
                    op=r.op,
                    # A choice rule's value is an option ID.
                    value=ids.get(r.value, r.value) if isinstance(r.value, str) else r.value,
                    target_question_id=r.target_question_id and ids[r.target_question_id],
                )
                for r in source.logic_rules
            ],
        )
        with transaction(self.session):
            self.session.add(copy)
        return copy

    def publish(self, form_id: str) -> PublishResult:
        form = self.get(form_id)
        if not form.active_questions:
            raise Conflict("Add at least one question before publishing.")
        with transaction(self.session):
            form.status = FormStatus.PUBLISHED
            if form.published_at is None:
                form.published_at = utcnow()
        return PublishResult(status=FormStatus.PUBLISHED, public_url=self.public_url(form))

    def unpublish(self, form_id: str) -> PublishResult:
        form = self.get(form_id)
        with transaction(self.session):
            form.status = FormStatus.DRAFT
        return PublishResult(status=FormStatus.DRAFT, public_url=self.public_url(form))

    def _unique_slug(self) -> str:
        for _ in range(MAX_SLUG_ATTEMPTS):
            slug = new_slug()
            if not self.forms.slug_exists(slug):
                return slug
        raise RuntimeError("Could not generate a unique slug.")


def _merged[M: BaseModel](
    model: type[M], stored: dict[str, Any], patch: M | None
) -> dict[str, Any]:
    """The stored JSON (invalid parts dropped) with `patch` merged in, validated. None clears."""
    if patch is None:
        return {}
    merged = _merge(
        lenient(model, stored).model_dump(exclude_none=True), patch.model_dump(exclude_unset=True)
    )
    return model.model_validate(merged).model_dump(exclude_none=True)


def _merge(stored: dict[str, Any], patch: dict[str, Any]) -> dict[str, Any]:
    """Like `properties`: sent keys replace stored ones, `null` removes one, objects merge."""
    merged = dict(stored)
    for key, value in patch.items():
        if value is None:
            merged.pop(key, None)
        elif isinstance(value, dict):
            merged[key] = _merge(merged.get(key) or {}, value)
        else:
            merged[key] = value
    return merged


class PublicFormService:
    """Respondent-facing lookups. No owner: anyone with the link may read a published form."""

    def __init__(self, session: Session) -> None:
        self.forms = FormRepository(session)

    def get_published(self, slug: str) -> Form:
        form = self.forms.get_by_slug(slug)
        # Drafts get the same 404 as missing forms, so their existence can't be detected.
        if form is None or form.status != FormStatus.PUBLISHED:
            raise NotFound("This form doesn't exist or is no longer accepting responses.")
        return form
