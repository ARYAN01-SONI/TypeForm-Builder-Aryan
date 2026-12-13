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


class FileUploadProperties(TypeProperties):
    max_size_mb: int = Field(default=10, ge=1, le=50)
    allowed_types: str = Field(default="pdf,png,jpg,docx", max_length=200)


class FileUploadHandler(QuestionTypeHandler[FileUploadProperties]):
    type = QuestionType.FILE_UPLOAD
    properties_model = FileUploadProperties

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        if not isinstance(raw, str) or not raw.strip():
            raise AnswerError("Please upload a file.")
        text = raw.strip()
        if len(text) > 10000:
            raise AnswerError("File reference is too long.")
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
