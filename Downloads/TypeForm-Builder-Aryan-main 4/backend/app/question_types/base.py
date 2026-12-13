"""The contract every question type implements (ADR-0005).

Each type owns its `properties` schema, answer validation, the mapping onto the typed
storage columns (ADR-0003) and its summary stats.
"""

import math
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any

from pydantic import BaseModel, ConfigDict

from app.models import Answer, Question, QuestionType
from app.repositories.response_repo import SummaryStats
from app.schemas.summary import QuestionSummaryItem

# A validated answer, in the same shape the client submits.
AnswerValue = str | float | bool | list[str]

REQUIRED_MESSAGE = "Please fill this in."
SELECT_MESSAGE = "Please make a selection."


class AnswerError(Exception):
    """An answer failed validation. The message is shown to the respondent."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


@dataclass(frozen=True)
class AnswerColumns:
    """Where an answer is stored: one typed column, or rows in `answer_choices`."""

    value_text: str | None = None
    value_number: float | None = None
    value_bool: bool | None = None
    option_ids: tuple[str, ...] = ()


class TypeProperties(BaseModel):
    # Strict: `"allow_multiple": "yes"` is a mistake, not `true`.
    model_config = ConfigDict(extra="forbid", strict=True)


class QuestionTypeHandler[P: TypeProperties](ABC):
    properties_model: type[P]
    type: QuestionType
    # Shown when a required question is left empty; selection types override it.
    required_message = REQUIRED_MESSAGE

    def parse_properties(self, raw: dict[str, Any] | None) -> dict[str, Any]:
        """Validate `properties` and fill in defaults. Raises pydantic.ValidationError."""
        return self.properties_model.model_validate(raw or {}).model_dump()

    def props(self, q: Question) -> P:
        return self.properties_model.model_validate(q.properties)

    def is_empty(self, raw: Any) -> bool:
        return raw is None or raw == [] or (isinstance(raw, str) and not raw.strip())

    def summary_base(self, q: Question, stats: SummaryStats) -> dict[str, Any]:
        return {
            "question_id": q.id,
            "type": q.type,
            "title": q.title,
            "deleted": q.deleted_at is not None,
            "answered": stats.answered.get(q.id, 0),
        }

    def format_answer(self, q: Question, value: AnswerValue) -> str:
        """Plain text for the CSV export, like the frontend registry's `formatAnswer`."""
        return str(value)

    @abstractmethod
    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        """Return the cleaned value or raise AnswerError. `raw` is known to be non-empty."""

    @abstractmethod
    def to_columns(self, value: AnswerValue) -> AnswerColumns: ...

    @abstractmethod
    def from_columns(self, answer: Answer) -> AnswerValue | None: ...

    @abstractmethod
    def summarize(self, q: Question, stats: SummaryStats) -> QuestionSummaryItem: ...


def require_number(raw: Any, message: str = "Please enter a number.") -> float:
    # bool is an int subclass in Python, but `true` is not a number answer.
    if isinstance(raw, bool) or not isinstance(raw, int | float) or not math.isfinite(raw):
        raise AnswerError(message)
    return float(raw)
