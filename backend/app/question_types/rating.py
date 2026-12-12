from typing import Any, Literal

from pydantic import Field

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
from app.schemas.summary import RatingSummary

RatingShape = Literal["star", "heart", "thumb", "crown", "lightning"]


class RatingProperties(TypeProperties):
    steps: int = Field(default=5, ge=3, le=10)
    shape: RatingShape = "star"


class RatingHandler(QuestionTypeHandler[RatingProperties]):
    type = QuestionType.RATING
    properties_model = RatingProperties

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        steps = self.props(q).steps
        message = f"Please choose a rating from 1 to {steps}."
        value = require_number(raw, message)
        if not value.is_integer() or not 1 <= value <= steps:
            raise AnswerError(message)
        return int(value)

    def to_columns(self, value: AnswerValue) -> AnswerColumns:
        assert isinstance(value, int | float)
        return AnswerColumns(value_number=float(value))

    def from_columns(self, answer: Answer) -> AnswerValue | None:
        return int(answer.value_number) if answer.value_number is not None else None

    def summarize(self, q: Question, stats: SummaryStats) -> RatingSummary:
        steps = self.props(q).steps
        counts = stats.number_counts[q.id]
        return RatingSummary(
            **self.summary_base(q, stats),
            steps=steps,
            average=number_summary(counts)[0],
            # Scores above a since-lowered `steps` still count, so the totals add up.
            distribution={
                str(score): counts.get(score, 0)
                for score in range(1, int(max([steps, *counts])) + 1)
            },
        )
