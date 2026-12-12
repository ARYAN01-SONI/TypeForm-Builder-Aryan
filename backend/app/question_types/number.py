from typing import Any, Self

from pydantic import model_validator

from app.models import Answer, Question, QuestionType
from app.question_types.base import (
    AnswerColumns,
    AnswerError,
    AnswerValue,
    QuestionTypeHandler,
    TypeProperties,
    require_number,
)
from app.repositories.response_repo import SummaryStats, number_summary
from app.schemas.summary import NumberSummary


class NumberProperties(TypeProperties):
    min: float | None = None
    max: float | None = None

    @model_validator(mode="after")
    def _check_range(self) -> Self:
        if self.min is not None and self.max is not None and self.min > self.max:
            raise ValueError("min must be less than or equal to max")
        return self


def _fmt(value: float) -> str:
    return str(int(value)) if value.is_integer() else str(value)


class NumberHandler(QuestionTypeHandler[NumberProperties]):
    type = QuestionType.NUMBER
    properties_model = NumberProperties

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        value = require_number(raw)
        props = self.props(q)
        if props.min is not None and value < props.min:
            raise AnswerError(f"Please enter a number of at least {_fmt(props.min)}.")
        if props.max is not None and value > props.max:
            raise AnswerError(f"Please enter a number no greater than {_fmt(props.max)}.")
        return value

    def format_answer(self, q: Question, value: AnswerValue) -> str:
        assert isinstance(value, float)
        return _fmt(value)

    def to_columns(self, value: AnswerValue) -> AnswerColumns:
        assert isinstance(value, int | float)
        return AnswerColumns(value_number=float(value))

    def from_columns(self, answer: Answer) -> AnswerValue | None:
        return answer.value_number

    def summarize(self, q: Question, stats: SummaryStats) -> NumberSummary:
        average, low, high = number_summary(stats.number_counts[q.id])
        return NumberSummary(**self.summary_base(q, stats), average=average, min=low, max=high)
