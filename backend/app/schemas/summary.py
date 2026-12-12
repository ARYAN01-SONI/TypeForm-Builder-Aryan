"""Per-question result statistics. The shape depends on the question type (`kind`)."""

from typing import Annotated, Literal

from pydantic import Field

from app.models.enums import QuestionType
from app.schemas.common import Schema

RatingShape = Literal["star", "heart", "thumb", "crown", "lightning"]


class SummaryBase(Schema):
    question_id: str
    type: QuestionType
    title: str
    deleted: bool = Field(description="True for soft-deleted questions that still have answers.")
    answered: int = Field(description="Number of completed responses that answered it.")


class OptionStat(Schema):
    option_id: str
    label: str
    count: int
    percent: float = Field(description="Share of `answered`, 0-100, one decimal.")
    deleted: bool = False


class ChoiceSummary(SummaryBase):
    kind: Literal["choice"] = "choice"
    options: list[OptionStat]


class RatingSummary(SummaryBase):
    kind: Literal["rating"] = "rating"
    steps: int
    shape: RatingShape
    average: float | None
    distribution: dict[str, int] = Field(description='Count per score, keys "1".."steps".')


class NumberSummary(SummaryBase):
    kind: Literal["number"] = "number"
    average: float | None
    min: float | None
    max: float | None


class YesNoSummary(SummaryBase):
    kind: Literal["yes_no"] = "yes_no"
    yes: int
    no: int
    yes_percent: float
    no_percent: float


class TextSummary(SummaryBase):
    kind: Literal["text"] = "text"
    latest: list[str] = Field(description="Most recent answers first.")


QuestionSummaryItem = ChoiceSummary | RatingSummary | NumberSummary | YesNoSummary | TextSummary

QuestionSummary = Annotated[QuestionSummaryItem, Field(discriminator="kind")]


class FormSummary(Schema):
    total_responses: int
    average_seconds: float | None = Field(
        description="Average time from opening the form to submitting it."
    )
    questions: list[QuestionSummary]


def percent(count: int, total: int) -> float:
    """One decimal, but never 0 for some answers or 100 for not all of them."""
    if not total:
        return 0.0
    value = round(count * 100 / total, 1)
    if count and value == 0:
        return 0.1
    if count < total and value == 100:
        return 99.9
    return value
