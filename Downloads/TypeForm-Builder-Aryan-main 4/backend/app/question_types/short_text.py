from pydantic import Field

from app.models import QuestionType
from app.question_types._text import TextHandlerBase
from app.question_types.base import TypeProperties

SHORT_TEXT_MAX = 1000


class ShortTextProperties(TypeProperties):
    max_length: int | None = Field(default=None, ge=1, le=SHORT_TEXT_MAX)


class ShortTextHandler(TextHandlerBase[ShortTextProperties]):
    type = QuestionType.SHORT_TEXT
    properties_model = ShortTextProperties
    hard_max_length = SHORT_TEXT_MAX
