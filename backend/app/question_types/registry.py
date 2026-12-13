"""The question-type registry: look up `REGISTRY[type]` instead of `if/elif` chains."""

from typing import Any

from app.models import QuestionType
from app.question_types.base import QuestionTypeHandler
from app.question_types.dropdown import DropdownHandler
from app.question_types.email import EmailHandler
from app.question_types.file_upload import FileUploadHandler
from app.question_types.long_text import LongTextHandler
from app.question_types.multiple_choice import MultipleChoiceHandler
from app.question_types.number import NumberHandler
from app.question_types.payment import PaymentHandler
from app.question_types.rating import RatingHandler
from app.question_types.short_text import ShortTextHandler
from app.question_types.yes_no import YesNoHandler

REGISTRY: dict[QuestionType, QuestionTypeHandler[Any]] = {
    h.type: h
    for h in (
        ShortTextHandler(),
        LongTextHandler(),
        MultipleChoiceHandler(),
        DropdownHandler(),
        EmailHandler(),
        NumberHandler(),
        YesNoHandler(),
        RatingHandler(),
        FileUploadHandler(),
        PaymentHandler(),
    )
}


def get_handler(question_type: str) -> QuestionTypeHandler[Any]:
    return REGISTRY[QuestionType(question_type)]


def uses_options(question_type: str) -> bool:
    """Choice types store their answers as option IDs in `answer_choices`."""
    return question_type in (QuestionType.MULTIPLE_CHOICE, QuestionType.DROPDOWN)
