from typing import Any

from pydantic import Field

from app.models import Answer, Question, QuestionType
from app.question_types.base import (
    AnswerColumns,
    AnswerError,
    AnswerValue,
    QuestionTypeHandler,
    TypeProperties,
)
from app.repositories.response_repo import SummaryStats
from app.schemas.summary import TextSummary


class PaymentProperties(TypeProperties):
    amount: float = Field(default=29.0, ge=0.5, le=100000.0)
    currency: str = Field(default="USD", min_length=3, max_length=3)
    description: str = Field(default="One-time payment", max_length=200)


class PaymentHandler(QuestionTypeHandler[PaymentProperties]):
    type = QuestionType.PAYMENT
    properties_model = PaymentProperties

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        if not isinstance(raw, str) or not raw.strip():
            raise AnswerError("Please complete the payment step.")
        text = raw.strip()
        if len(text) > 500:
            raise AnswerError("Payment reference is too long.")
        return text

    def format_answer(self, q: Question, value: AnswerValue) -> str:
        assert isinstance(value, str)
        return value

    def to_columns(self, value: AnswerValue) -> AnswerColumns:
        assert isinstance(value, str)
        return AnswerColumns(value_text=value)

    def from_columns(self, answer: Answer) -> AnswerValue | None:
        return answer.value_text

    def summarize(self, q: Question, stats: SummaryStats) -> TextSummary:
        return TextSummary(**self.summary_base(q, stats), latest=stats.latest_texts[q.id])
