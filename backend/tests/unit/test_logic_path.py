"""compute_path / rule_matches. The cases match the frontend's src/lib/logic.test.ts."""

from typing import Any

import pytest

from app.models import LogicOp, LogicRule, Question
from app.services.logic_service import compute_path, rule_matches

QUESTIONS = [Question(id=qid) for qid in ("c", "r", "y", "n", "t", "e")]


def rule(source: str, op: str, value: Any, target: str | None) -> LogicRule:
    return LogicRule(question_id=source, op=op, value=value, target_question_id=target)


# c: multiple choice (multi-select) · r: rating · y: yes/no · n: number · t, e: text
RULES = [
    rule("c", "is", "o1", "n"),
    rule("c", "is_not", "o2", "y"),
    rule("r", "lte", 2, None),
    rule("r", "gte", 4, "t"),
    rule("r", "gte", 3, "e"),
    rule("y", "is", True, "e"),
    rule("n", "gt", 10, "e"),
    rule("t", "always", None, None),
]

CASES: list[tuple[dict[str, Any], str]] = [
    ({}, "c r y n t"),  # nothing matches an empty answer except `always`
    ({"c": ["o1"]}, "c n t"),
    ({"c": ["o2", "o1"]}, "c n t"),  # "is" on a multi-select means "includes"
    ({"c": ["o3"]}, "c y n t"),  # is_not
    ({"c": ["o2"], "r": 1}, "c r"),  # End
    ({"c": ["o2"], "r": 5}, "c r t"),  # first match wins (gte 4 before gte 3)
    ({"c": ["o2"], "r": 3}, "c r e"),
    ({"y": True}, "c r y e"),
    ({"y": False}, "c r y n t"),
    ({"c": ["o1"], "n": 11.0}, "c n e"),
    ({"c": ["o1"], "n": 10.0}, "c n t"),
    ({"c": ["o3"], "y": True, "n": 50.0}, "c y e"),  # n is off the path
]


@pytest.mark.parametrize(("answers", "path"), CASES)
def test_compute_path(answers: dict[str, Any], path: str) -> None:
    assert [q.id for q in compute_path(QUESTIONS, RULES, answers)] == path.split()


def test_path_without_rules_is_every_question() -> None:
    assert compute_path(QUESTIONS, [], {}) == QUESTIONS
    assert compute_path([], RULES, {}) == []


@pytest.mark.parametrize(
    ("op", "value", "answer", "expected"),
    [
        (LogicOp.EQ, 3, 3, True),
        (LogicOp.NEQ, 3, 3, False),
        (LogicOp.LT, 3, 2.5, True),
        (LogicOp.LTE, 3, 3, True),
        (LogicOp.GT, 3, 3, False),
        (LogicOp.GTE, 3, 3, True),
        (LogicOp.IS, "a", ["a"], True),
        (LogicOp.IS_NOT, "a", ["a", "b"], False),
        (LogicOp.IS, False, False, True),
        (LogicOp.IS_NOT, "a", None, False),
        (LogicOp.ALWAYS, None, None, True),
    ],
)
def test_rule_matches(op: LogicOp, value: Any, answer: Any, expected: bool) -> None:
    assert rule_matches(rule("q", op, value, None), answer) is expected
