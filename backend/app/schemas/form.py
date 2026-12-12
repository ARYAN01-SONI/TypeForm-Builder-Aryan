from datetime import datetime
from typing import Annotated, Any

from pydantic import Field, StringConstraints

from app.models import Form, FormStatus
from app.schemas.common import RequestSchema, Schema
from app.schemas.question import QuestionOut

FORM_TITLE_MAX = 500

FormTitle = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=FORM_TITLE_MAX)
]


class FormCreate(RequestSchema):
    title: FormTitle | None = None


class FormUpdate(RequestSchema):
    """Partial update. `theme` and `settings` replace the stored JSON objects."""

    title: FormTitle | None = None
    theme: dict[str, Any] | None = None
    settings: dict[str, Any] | None = None


class FormListItem(Schema):
    id: str
    title: str
    status: FormStatus
    response_count: int
    updated_at: datetime
    public_url: str


class FormDetail(Schema):
    id: str
    title: str
    slug: str
    status: FormStatus
    public_url: str
    published_at: datetime | None
    theme: dict[str, Any]
    settings: dict[str, Any]
    created_at: datetime
    updated_at: datetime
    questions: list[QuestionOut] = Field(description="Active questions, in order.")

    @classmethod
    def from_model(cls, form: Form, public_url: str) -> "FormDetail":
        return cls(
            id=form.id,
            title=form.title,
            slug=form.slug,
            status=FormStatus(form.status),
            public_url=public_url,
            published_at=form.published_at,
            theme=form.theme,
            settings=form.settings,
            created_at=form.created_at,
            updated_at=form.updated_at,
            questions=[QuestionOut.from_model(q) for q in form.active_questions],
        )


class PublishResult(Schema):
    status: FormStatus
    public_url: str


class PublicForm(Schema):
    """A published form for respondents. The internal form ID is not exposed."""

    slug: str
    title: str
    theme: dict[str, Any]
    settings: dict[str, Any]
    questions: list[QuestionOut]

    @classmethod
    def from_model(cls, form: Form) -> "PublicForm":
        return cls(
            slug=form.slug,
            title=form.title,
            theme=form.theme,
            settings=form.settings,
            questions=[QuestionOut.from_model(q) for q in form.active_questions],
        )
