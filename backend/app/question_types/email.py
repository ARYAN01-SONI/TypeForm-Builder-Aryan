import re
from typing import Any

from app.models import Question, QuestionType
from app.question_types._text import TextHandlerBase
from app.question_types.base import AnswerError, AnswerValue, TypeProperties

EMAIL_MAX = 254
# Deliberately simple and identical to the frontend's Zod rule: something@something.tld
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


class EmailProperties(TypeProperties):
    pass


class EmailHandler(TextHandlerBase[EmailProperties]):
    type = QuestionType.EMAIL
    properties_model = EmailProperties
    hard_max_length = EMAIL_MAX

    def validate_answer(self, q: Question, raw: Any) -> AnswerValue:
        value = self.clean_text(q, raw)
        if not EMAIL_PATTERN.match(value):
            raise AnswerError("Hmm, that email doesn't look right.")
        return value
