from app.models import Question, QuestionType
from app.question_types._choice import ChoiceHandlerBase
from app.question_types.base import TypeProperties


class MultipleChoiceProperties(TypeProperties):
    allow_multiple: bool = False


class MultipleChoiceHandler(ChoiceHandlerBase[MultipleChoiceProperties]):
    type = QuestionType.MULTIPLE_CHOICE
    properties_model = MultipleChoiceProperties

    def allows_multiple(self, q: Question) -> bool:
        return self.props(q).allow_multiple
