from pydantic import Field

from app.models import QuestionType
from app.question_types._text import TextHandlerBase
from app.question_types.base import TypeProperties

LONG_TEXT_MAX = 10_000


class LongTextProperties(TypeProperties):
    max_length: int | None = Field(default=None, ge=1, le=LONG_TEXT_MAX)


class LongTextHandler(TextHandlerBase[LongTextProperties]):
    type = QuestionType.LONG_TEXT
    properties_model = LongTextProperties
    hard_max_length = LONG_TEXT_MAX
