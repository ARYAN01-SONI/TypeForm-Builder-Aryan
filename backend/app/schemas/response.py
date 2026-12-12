from datetime import datetime
from typing import Any

from pydantic import Field

from app.models import QuestionType, ResponseStatus
from app.schemas.common import Page, RequestSchema, Schema

MAX_ANSWERS = 500

# Mirrors app.question_types.AnswerValue: text, number, boolean, or a list of option IDs.
AnswerValueOut = str | float | bool | list[str]


class AnswerIn(RequestSchema):
    question_id: str
    value: Any = Field(
        default=None,
        description="Text, number, boolean, or a list of option IDs (choice types).",
    )


class SubmitRequest(RequestSchema):
    answers: list[AnswerIn] = Field(default_factory=list, max_length=MAX_ANSWERS)
    started_at: datetime | None = Field(
        default=None, description="When the respondent opened the form (ISO 8601)."
    )


class SubmitResult(Schema):
    response_id: str


class SelectedOption(Schema):
    id: str
    label: str
    deleted: bool = False


class AnswerOut(Schema):
    question_id: str
    type: QuestionType
    value: AnswerValueOut | None
    selected_options: list[SelectedOption] | None = Field(
        default=None,
        description="Choice types only: the picked options with labels (even if deleted).",
    )


class ResponseOut(Schema):
    id: str
    status: ResponseStatus
    started_at: datetime
    submitted_at: datetime | None
    answers: list[AnswerOut]


class ResultColumn(Schema):
    """A question as a results column. Includes soft-deleted questions that have answers."""

    question_id: str
    type: QuestionType
    title: str
    deleted: bool
    properties: dict[str, Any] = Field(description="The type's settings, e.g. rating `steps`.")


class ResponsePage(Page[ResponseOut]):
    questions: list[ResultColumn] = Field(description="Table columns, in form order.")
