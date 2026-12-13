from typing import Any

import pytest
from pydantic import ValidationError

from app.core.time import utcnow
from app.models import Question, QuestionOption, QuestionType
from app.question_types.base import AnswerColumns, AnswerError
from app.question_types.registry import REGISTRY, get_handler
from app.schemas.summary import percent


def make_question(type_: QuestionType, properties: dict[str, Any] | None = None) -> Question:
    q = Question(
        id="q1",
        type=type_,
        title="Q",
        properties=get_handler(type_).parse_properties(properties),
    )
    q.options = [
        QuestionOption(id="a", label="A", position=0),
        QuestionOption(id="b", label="B", position=1),
        QuestionOption(id="gone", label="Old", position=2, deleted_at=None),
    ]
    return q


def validate(type_: QuestionType, raw: Any, properties: dict[str, Any] | None = None) -> Any:
    return get_handler(type_).validate_answer(make_question(type_, properties), raw)


def test_registry_covers_every_type() -> None:
    assert set(REGISTRY) == set(QuestionType)


@pytest.mark.parametrize("raw", [None, "", "   ", []])
def test_empty_values(raw: Any) -> None:
    assert get_handler(QuestionType.SHORT_TEXT).is_empty(raw)


@pytest.mark.parametrize("raw", [0, False, "x", ["a"]])
def test_non_empty_values(raw: Any) -> None:
    assert not get_handler(QuestionType.SHORT_TEXT).is_empty(raw)


# --- text ------------------------------------------------------------------------------


def test_short_text_strips_and_stores_text() -> None:
    handler = get_handler(QuestionType.SHORT_TEXT)
    value = validate(QuestionType.SHORT_TEXT, "  Jane  ")
    assert value == "Jane"
    assert handler.to_columns(value) == AnswerColumns(value_text="Jane")


@pytest.mark.parametrize("raw", [5, True, ["x"], "x" * 11])
def test_short_text_rejects_bad_values(raw: Any) -> None:
    with pytest.raises(AnswerError):
        validate(QuestionType.SHORT_TEXT, raw, {"max_length": 10})


def test_long_text_allows_long_answers_up_to_hard_limit() -> None:
    assert validate(QuestionType.LONG_TEXT, "a" * 5000) == "a" * 5000
    with pytest.raises(AnswerError):
        validate(QuestionType.LONG_TEXT, "a" * 10_001)


@pytest.mark.parametrize("raw", ["jane@example.com", "  a.b+c@sub.example.io "])
def test_email_accepts_valid(raw: str) -> None:
    assert validate(QuestionType.EMAIL, raw) == raw.strip()


@pytest.mark.parametrize("raw", ["jane", "jane@", "jane@example", "a b@c.de", 42])
def test_email_rejects_invalid(raw: Any) -> None:
    with pytest.raises(AnswerError):
        validate(QuestionType.EMAIL, raw)


# --- number and rating -----------------------------------------------------------------


def test_number_in_range() -> None:
    handler = get_handler(QuestionType.NUMBER)
    value = validate(QuestionType.NUMBER, 7, {"min": 0, "max": 10})
    assert value == 7
    assert handler.to_columns(value) == AnswerColumns(value_number=7.0)


@pytest.mark.parametrize("raw", [-1, 11, "5", True, float("nan")])
def test_number_rejects(raw: Any) -> None:
    with pytest.raises(AnswerError):
        validate(QuestionType.NUMBER, raw, {"min": 0, "max": 10})


def test_number_properties_require_min_not_above_max() -> None:
    with pytest.raises(ValidationError):
        get_handler(QuestionType.NUMBER).parse_properties({"min": 5, "max": 1})


def test_rating_valid_and_columns() -> None:
    handler = get_handler(QuestionType.RATING)
    assert validate(QuestionType.RATING, 3, {"steps": 5}) == 3
    assert handler.to_columns(3) == AnswerColumns(value_number=3.0)


@pytest.mark.parametrize("raw", [0, 6, 2.5, "3", True])
def test_rating_rejects_out_of_scale(raw: Any) -> None:
    with pytest.raises(AnswerError):
        validate(QuestionType.RATING, raw, {"steps": 5})


def test_rating_properties_defaults_and_limits() -> None:
    handler = get_handler(QuestionType.RATING)
    assert handler.parse_properties(None) == {"steps": 5, "shape": "star"}
    with pytest.raises(ValidationError):
        handler.parse_properties({"steps": 11})
    with pytest.raises(ValidationError):
        handler.parse_properties({"unknown": 1})


# --- yes / no --------------------------------------------------------------------------


def test_yes_no() -> None:
    handler = get_handler(QuestionType.YES_NO)
    assert validate(QuestionType.YES_NO, False) is False
    assert handler.to_columns(True) == AnswerColumns(value_bool=True)
    with pytest.raises(AnswerError):
        validate(QuestionType.YES_NO, "yes")


# --- choices ---------------------------------------------------------------------------


def test_single_choice_accepts_one_option() -> None:
    handler = get_handler(QuestionType.DROPDOWN)
    assert validate(QuestionType.DROPDOWN, ["a"]) == ["a"]
    assert validate(QuestionType.DROPDOWN, "b") == ["b"]
    assert handler.to_columns(["a"]) == AnswerColumns(option_ids=("a",))


@pytest.mark.parametrize("raw", [["a", "b"], ["zzz"], [1], {"id": "a"}])
def test_single_choice_rejects(raw: Any) -> None:
    with pytest.raises(AnswerError):
        validate(QuestionType.MULTIPLE_CHOICE, raw)


def test_multi_choice_allows_several_but_not_duplicates() -> None:
    props = {"allow_multiple": True}
    assert validate(QuestionType.MULTIPLE_CHOICE, ["a", "b"], props) == ["a", "b"]
    with pytest.raises(AnswerError):
        validate(QuestionType.MULTIPLE_CHOICE, ["a", "a"], props)


def test_choice_rejects_soft_deleted_option() -> None:
    q = make_question(QuestionType.MULTIPLE_CHOICE)
    q.options[2].deleted_at = utcnow()
    with pytest.raises(AnswerError):
        get_handler(QuestionType.MULTIPLE_CHOICE).validate_answer(q, ["gone"])


def test_max_length_is_inclusive_and_message_says_so() -> None:
    assert validate(QuestionType.SHORT_TEXT, "x" * 10, {"max_length": 10}) == "x" * 10
    with pytest.raises(AnswerError, match="at most 10 characters"):
        validate(QuestionType.SHORT_TEXT, "x" * 11, {"max_length": 10})


@pytest.mark.parametrize(
    ("count", "total", "expected"),
    [
        (1, 3, 33.3),
        (0, 5, 0.0),
        (1, 10_000, 0.1),
        (9_999, 10_000, 99.9),
        (4, 4, 100.0),
        (0, 0, 0.0),
    ],
)
def test_percent_never_rounds_to_0_or_100_misleadingly(
    count: int, total: int, expected: float
) -> None:
    assert percent(count, total) == expected
