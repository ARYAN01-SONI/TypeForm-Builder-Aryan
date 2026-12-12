from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from app.models import QuestionType, ResponseStatus
from app.schemas.common import Page

MAX_ANSWERS = 500

# Mirrors app.question_types.AnswerValue: text, number, boolean, or a list of option IDs.
AnswerValueOut = str | float | bool | list[str]


class AnswerIn(BaseModel):
    question_id: str
    value: Any = Field(
        default=None,
        description="Text, number, boolean, or a list of option IDs (choice types).",
    )


class SubmitRequest(BaseModel):
    answers: list[AnswerIn] = Field(default_factory=list, max_length=MAX_ANSWERS)
    started_at: datetime | None = Field(
        default=None, description="When the respondent opened the form (ISO 8601)."
    )


class SubmitResult(BaseModel):
    response_id: str


class SelectedOption(BaseModel):
    id: str
    label: str


class AnswerOut(BaseModel):
    question_id: str
    type: QuestionType
    value: AnswerValueOut | None
    selected_options: list[SelectedOption] | None = Field(
        default=None,
        description="Choice types only: the picked options with labels (even if deleted).",
    )


class ResponseOut(BaseModel):
    id: str
    status: ResponseStatus
    started_at: datetime
    submitted_at: datetime | None
    answers: list[AnswerOut]


class ResultColumn(BaseModel):
    """A question as a results column. Includes soft-deleted questions that have answers."""

    question_id: str
    type: QuestionType
    title: str
    deleted: bool


class ResponsePage(Page[ResponseOut]):
    questions: list[ResultColumn] = Field(description="Table columns, in form order.")
