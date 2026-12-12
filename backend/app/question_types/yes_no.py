from typing import Any

from app.models import Answer, Question, QuestionType
from app.question_types.base import (
    SELECT_MESSAGE,
    AnswerColumns,
    AnswerError,
    AnswerValue,
    QuestionTypeHandler,
    TypeProperties,
)
from app.repositories.response_repo import SummaryStats
from app.schemas.summary import YesNoSummary, percent


class YesNoProperties(TypeProperties):
    pass


class YesNoHandler(QuestionTypeHandler[YesNoProperties]):
    type = QuestionType.YES_NO
    required_message = SELECT_MESSAGE
    properties_model = YesNoProperties

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        if not isinstance(raw, bool):
            raise AnswerError("Please choose Yes or No.")
        return raw

    def format_answer(self, q: Question, value: AnswerValue) -> str:
        return "Yes" if value else "No"

    def to_columns(self, value: AnswerValue) -> AnswerColumns:
        assert isinstance(value, bool)
        return AnswerColumns(value_bool=value)

    def from_columns(self, answer: Answer) -> AnswerValue | None:
        return answer.value_bool

    def summarize(self, q: Question, stats: SummaryStats) -> YesNoSummary:
        counts = stats.bool_counts[q.id]
        yes, no = counts.get(True, 0), counts.get(False, 0)
        answered = yes + no
        return YesNoSummary(
            **self.summary_base(q, stats),
            yes=yes,
            no=no,
            yes_percent=percent(yes, answered),
            no_percent=percent(no, answered),
        )
