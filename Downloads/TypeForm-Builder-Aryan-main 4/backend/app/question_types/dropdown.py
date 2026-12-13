from app.models import QuestionType
from app.question_types._choice import ChoiceHandlerBase
from app.question_types.base import TypeProperties


class DropdownProperties(TypeProperties):
    alphabetical_order: bool = False


class DropdownHandler(ChoiceHandlerBase[DropdownProperties]):
    """Single-select from a (usually long) list, shown as a type-to-filter dropdown."""

    type = QuestionType.DROPDOWN
    properties_model = DropdownProperties
