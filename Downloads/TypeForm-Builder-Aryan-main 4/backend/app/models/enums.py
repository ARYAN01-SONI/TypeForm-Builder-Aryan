"""Domain enums. Their values are also enforced by CHECK constraints in the database."""

from enum import StrEnum


class FormStatus(StrEnum):
    DRAFT = "draft"
    PUBLISHED = "published"


class QuestionType(StrEnum):
    SHORT_TEXT = "short_text"
    LONG_TEXT = "long_text"
    MULTIPLE_CHOICE = "multiple_choice"
    DROPDOWN = "dropdown"
    EMAIL = "email"
    NUMBER = "number"
    YES_NO = "yes_no"
    RATING = "rating"
    FILE_UPLOAD = "file_upload"
    PAYMENT = "payment"


class LogicOp(StrEnum):
    """How a logic rule compares the source question's answer with its value."""

    IS = "is"
    IS_NOT = "is_not"
    EQ = "eq"
    NEQ = "neq"
    LT = "lt"
    LTE = "lte"
    GT = "gt"
    GTE = "gte"
    ALWAYS = "always"


class ResponseStatus(StrEnum):
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


def sql_in(values: type[StrEnum]) -> str:
    """Render an enum as a SQL `IN (...)` list for CHECK constraints."""
    return ", ".join(f"'{member.value}'" for member in values)
