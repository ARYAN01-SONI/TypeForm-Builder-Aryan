"""Shared implementation for the free-text types (short text, long text, email)."""

from typing import Any

from app.models import Answer, Question
from app.question_types.base import (
    AnswerColumns,
    AnswerError,
    AnswerValue,
    QuestionTypeHandler,
    TypeProperties,
)
from app.repositories.response_repo import SummaryStats
from app.schemas.summary import TextSummary


class TextHandlerBase[P: TypeProperties](QuestionTypeHandler[P]):
    hard_max_length: int

    def max_length(self, q: Question) -> int:
        limit: int | None = getattr(self.props(q), "max_length", None)
        return limit or self.hard_max_length

    def clean_text(self, q: Question, raw: Any) -> str:
        if not isinstance(raw, str):
            raise AnswerError("Please enter some text.")
        value = raw.strip()
        limit = self.max_length(q)
        if len(value) > limit:
            raise AnswerError(f"Please use at most {limit} characters.")
        return value

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        return self.clean_text(q, raw)

    def format_answer(self, q: Question, value: AnswerValue) -> str:
        # Respondents type these: keep spreadsheets from running them as formulas.
        text = str(value)
        return f"'{text}" if text.startswith(("=", "+", "-", "@")) else text

    def to_columns(self, value: AnswerValue) -> AnswerColumns:
        assert isinstance(value, str)
        return AnswerColumns(value_text=value)

    def from_columns(self, answer: Answer) -> AnswerValue | None:
        return answer.value_text

    def summarize(self, q: Question, stats: SummaryStats) -> TextSummary:
        return TextSummary(**self.summary_base(q, stats), latest=stats.latest_texts[q.id])
