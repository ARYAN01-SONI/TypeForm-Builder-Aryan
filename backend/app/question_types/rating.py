from typing import Any

from pydantic import Field

from app.models import Answer, Question, QuestionType
from app.question_types.base import (
    SELECT_MESSAGE,
    AnswerColumns,
    AnswerError,
    AnswerValue,
    QuestionTypeHandler,
    TypeProperties,
    require_number,
)
from app.repositories.response_repo import SummaryStats, number_summary
from app.schemas.summary import RatingShape, RatingSummary


class RatingProperties(TypeProperties):
    steps: int = Field(default=5, ge=3, le=10)
    shape: RatingShape = "star"


class RatingHandler(QuestionTypeHandler[RatingProperties]):
    type = QuestionType.RATING
    required_message = SELECT_MESSAGE
    properties_model = RatingProperties

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        steps = self.props(q).steps
        message = f"Please choose a rating from 1 to {steps}."
        value = require_number(raw, message)
        if not value.is_integer() or not 1 <= value <= steps:
            raise AnswerError(message)
        return int(value)

    def format_answer(self, q: Question, value: AnswerValue) -> str:
        return f"{value} / {self.props(q).steps}"

    def to_columns(self, value: AnswerValue) -> AnswerColumns:
        assert isinstance(value, int | float)
        return AnswerColumns(value_number=float(value))

    def from_columns(self, answer: Answer) -> AnswerValue | None:
        return int(answer.value_number) if answer.value_number is not None else None

    def summarize(self, q: Question, stats: SummaryStats) -> RatingSummary:
        props = self.props(q)
        steps = props.steps
        counts = stats.number_counts[q.id]
        return RatingSummary(
            **self.summary_base(q, stats),
            steps=steps,
            shape=props.shape,
            average=number_summary(counts)[0],
            # Scores above a since-lowered `steps` still count, so the totals add up.
            distribution={
                str(score): counts.get(score, 0)
                for score in range(1, int(max([steps, *counts])) + 1)
            },
        )
