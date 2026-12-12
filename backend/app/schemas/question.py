from typing import Any

from pydantic import Field, StrictBool, StrictInt

from app.models import Question, QuestionOption, QuestionType
from app.schemas.common import RequestSchema, Schema

TITLE_MAX = 1000
DESCRIPTION_MAX = 2000
OPTION_LABEL_MAX = 500
OPTIONS_MAX = 100


class OptionIn(RequestSchema):
    """An option in a question PATCH. With `id`: update it. Without: create it."""

    id: str | None = None
    label: str = Field(default="", max_length=OPTION_LABEL_MAX)
    position: int | None = Field(default=None, description="Ignored; the array order wins.")


class OptionOut(Schema):
    id: str
    label: str
    position: int

    @classmethod
    def from_model(cls, option: QuestionOption) -> "OptionOut":
        return cls(id=option.id, label=option.label, position=option.position)


class QuestionCreate(RequestSchema):
    type: QuestionType
    title: str = Field(default="", max_length=TITLE_MAX)
    description: str | None = Field(default=None, max_length=DESCRIPTION_MAX)
    required: StrictBool = False
    properties: dict[str, Any] | None = None
    options: list[OptionIn] | None = Field(
        default=None,
        max_length=OPTIONS_MAX,
        description="Choice types only. Defaults to two placeholder options.",
    )
    position: StrictInt | None = Field(
        default=None,
        ge=0,
        description="0-based insert position; appended when omitted.",
    )


class QuestionUpdate(RequestSchema):
    """Partial update. Omitted fields are left unchanged."""

    title: str | None = Field(default=None, max_length=TITLE_MAX)
    description: str | None = Field(default=None, max_length=DESCRIPTION_MAX)
    required: StrictBool | None = None
    properties: dict[str, Any] | None = Field(
        default=None, description="Merged into the current properties (send only changed keys)."
    )
    options: list[OptionIn] | None = Field(
        default=None,
        min_length=1,
        max_length=OPTIONS_MAX,
        description="The full ordered list. Missing existing options are deleted.",
    )


class QuestionReorder(RequestSchema):
    question_ids: list[str] = Field(description="Every active question ID, in the new order.")


class QuestionOut(Schema):
    id: str
    type: QuestionType
    title: str
    description: str | None
    required: bool
    position: int
    properties: dict[str, Any]
    options: list[OptionOut] = Field(description="Empty for non-choice types.")

    @classmethod
    def from_model(cls, q: Question) -> "QuestionOut":
        return cls(
            id=q.id,
            type=QuestionType(q.type),
            title=q.title,
            description=q.description,
            required=q.required,
            position=q.position,
            properties=q.properties,
            options=[OptionOut.from_model(o) for o in q.active_options],
        )
