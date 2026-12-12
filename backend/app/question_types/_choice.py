"""Shared implementation for the option-based types (multiple choice, dropdown)."""

from typing import Any

from app.models import Answer, Question
from app.question_types.base import (
    SELECT_MESSAGE,
    AnswerColumns,
    AnswerError,
    AnswerValue,
    QuestionTypeHandler,
    TypeProperties,
)
from app.repositories.response_repo import SummaryStats
from app.schemas.summary import ChoiceSummary, OptionStat, percent


class ChoiceHandlerBase[P: TypeProperties](QuestionTypeHandler[P]):
    required_message = SELECT_MESSAGE

    def allows_multiple(self, q: Question) -> bool:
        return False

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        # Accept a bare option ID for single-select convenience; store a list either way.
        selected = [raw] if isinstance(raw, str) else raw
        if not isinstance(selected, list) or not all(isinstance(v, str) for v in selected):
            raise AnswerError("Please choose an option.")
        if len(set(selected)) != len(selected):
            raise AnswerError("Each option can only be chosen once.")
        if not self.allows_multiple(q) and len(selected) > 1:
            raise AnswerError("Please choose only one option.")
        valid_ids = {o.id for o in q.active_options}
        if any(option_id not in valid_ids for option_id in selected):
            raise AnswerError("Please choose one of the listed options.")
        return list(selected)

    def format_answer(self, q: Question, value: AnswerValue) -> str:
        assert isinstance(value, list)
        options = {o.id: o for o in q.options}
        picked = (options[option_id] for option_id in value)
        return ", ".join(f"{o.label} (deleted)" if o.deleted_at else o.label for o in picked)

    def to_columns(self, value: AnswerValue) -> AnswerColumns:
        assert isinstance(value, list)
        return AnswerColumns(option_ids=tuple(value))

    def from_columns(self, answer: Answer) -> AnswerValue | None:
        return [choice.option_id for choice in answer.choices]

    def summarize(self, q: Question, stats: SummaryStats) -> ChoiceSummary:
        counts = stats.option_counts
        answered = stats.answered.get(q.id, 0)
        options = [
            OptionStat(
                option_id=o.id,
                label=o.label,
                count=counts.get(o.id, 0),
                percent=percent(counts.get(o.id, 0), answered),
                deleted=o.deleted_at is not None,
            )
            for o in q.options
            # Soft-deleted options are only shown if someone picked them.
            if o.deleted_at is None or counts.get(o.id, 0) > 0
        ]
        return ChoiceSummary(**self.summary_base(q, stats), options=options)
