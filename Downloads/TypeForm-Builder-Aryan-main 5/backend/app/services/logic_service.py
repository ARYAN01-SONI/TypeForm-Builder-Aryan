"""Logic jumps (ADR-0009): rule validation, clean-up after edits, and the respondent's path.

`rule_matches` and `compute_path` are mirrored by the frontend's `src/lib/logic.ts`; their tests
share the same cases, so the server's path and the respondent's screens always agree.
"""

import math
import operator
from collections import Counter, defaultdict
from collections.abc import Callable, Iterable, Mapping, Sequence
from typing import Any, Protocol

from sqlalchemy.orm import Session

from app.core.errors import ValidationFailed
from app.core.time import utcnow
from app.db.session import transaction
from app.models import Form, LogicOp, LogicRule, Question, QuestionType
from app.question_types.base import AnswerValue
from app.question_types.registry import uses_options
from app.schemas.common import ErrorDetail
from app.schemas.logic import LogicUpdate

_CHOICE = frozenset({LogicOp.IS, LogicOp.IS_NOT})
_NUMBER = frozenset({LogicOp.EQ, LogicOp.NEQ, LogicOp.LT, LogicOp.LTE, LogicOp.GT, LogicOp.GTE})
# Conditions per type. `always` works on every type; text types have no conditions.
CONDITIONS: dict[str, frozenset[LogicOp]] = {
    QuestionType.MULTIPLE_CHOICE: _CHOICE,
    QuestionType.DROPDOWN: _CHOICE,
    QuestionType.YES_NO: frozenset({LogicOp.IS}),
    QuestionType.NUMBER: _NUMBER,
    QuestionType.RATING: _NUMBER,
}
_COMPARE: dict[str, Callable[[Any, Any], bool]] = {
    LogicOp.EQ: operator.eq,
    LogicOp.NEQ: operator.ne,
    LogicOp.LT: operator.lt,
    LogicOp.LTE: operator.le,
    LogicOp.GT: operator.gt,
    LogicOp.GTE: operator.ge,
}


class Rule(Protocol):
    """A stored rule or a rule in a PUT body."""

    @property
    def question_id(self) -> str: ...
    @property
    def op(self) -> str: ...
    @property
    def value(self) -> Any: ...
    @property
    def target_question_id(self) -> str | None: ...


def rule_matches(rule: Rule, answer: AnswerValue | None) -> bool:
    """Whether a rule applies to a (validated) answer. Only `always` matches an empty answer."""
    if rule.op == LogicOp.ALWAYS:
        return True
    if answer is None:
        return False
    if rule.op in _CHOICE:
        # On a multi-select answer, "is" means "includes".
        hit = rule.value in answer if isinstance(answer, list) else answer == rule.value
        return hit == (rule.op == LogicOp.IS)
    return isinstance(answer, int | float) and _COMPARE[rule.op](answer, rule.value)


def compute_path(
    questions: Sequence[Question],
    rules: Iterable[Rule],
    answers: Mapping[str, AnswerValue],
) -> list[Question]:
    """The questions a respondent sees, in order.

    Start at the first question. After each one, its first matching rule decides: jump to the
    target, or End. Without a match, go to the next question by position.
    """
    index = {q.id: i for i, q in enumerate(questions)}
    by_source: dict[str, list[Rule]] = defaultdict(list)
    for r in rules:
        by_source[r.question_id].append(r)
    path: list[Question] = []
    i = 0
    while i < len(questions):
        question = questions[i]
        path.append(question)
        answer = answers.get(question.id)
        rule = next((r for r in by_source[question.id] if rule_matches(r, answer)), None)
        if rule is None:
            i += 1
        elif rule.target_question_id is None:
            break
        else:
            # Targets are always later questions, so the walk always ends.
            i = max(index[rule.target_question_id], i + 1)
    return path


def rule_problem(rule: Rule, questions: Mapping[str, Question]) -> tuple[str, str] | None:
    """The first (field, message) that makes a rule invalid for the form's active questions."""
    source = questions.get(rule.question_id)
    if source is None:
        return "question_id", "This question is not part of the form."
    if rule.target_question_id is not None:
        target = questions.get(rule.target_question_id)
        if target is None:
            return "target_question_id", "This question is not part of the form."
        if target.position <= source.position:
            return "target_question_id", "Logic can only jump to a later question."
    if rule.op != LogicOp.ALWAYS and rule.op not in CONDITIONS.get(source.type, ()):
        return "op", "This condition isn't available for this question type."
    message = _value_problem(source, rule.op, rule.value)
    return ("value", message) if message else None


def _value_problem(q: Question, op: str, value: Any) -> str | None:
    if op == LogicOp.ALWAYS:
        return None if value is None else "An unconditional jump has no value."
    if uses_options(q.type):
        ok = isinstance(value, str) and value in {o.id for o in q.active_options}
        return None if ok else "Choose one of the question's options."
    if q.type == QuestionType.YES_NO:
        return None if isinstance(value, bool) else "Choose Yes or No."
    number = isinstance(value, int | float) and not isinstance(value, bool)
    if q.type == QuestionType.RATING:
        steps = q.properties.get("steps", 5)
        ok = number and float(value).is_integer() and 1 <= value <= steps
        return None if ok else f"Choose a rating from 1 to {steps}."
    return None if number and math.isfinite(value) else "Enter a number."


def prune_logic(form: Form) -> None:
    """Delete rules that no longer apply after an edit: their question, target or option is
    gone, or a reorder made the jump point backwards. Runs inside the edit's transaction."""
    questions = {q.id: q for q in form.active_questions}
    for rule in [r for r in form.logic_rules if rule_problem(r, questions)]:
        form.logic_rules.remove(rule)  # delete-orphan → DELETE on flush


class LogicService:
    def __init__(self, session: Session) -> None:
        self.session = session

    def replace(self, form: Form, data: LogicUpdate) -> None:
        """Validate the whole rule set, then swap it in atomically."""
        questions = {q.id: q for q in form.active_questions}
        details = []
        for i, rule in enumerate(data.rules):
            if problem := rule_problem(rule, questions):
                details.append(ErrorDetail(field=f"rules.{i}.{problem[0]}", message=problem[1]))
        if details:
            raise ValidationFailed("Some logic rules are invalid.", details)

        positions: Counter[str] = Counter()
        rules = []
        for rule in data.rules:
            rules.append(
                LogicRule(
                    form_id=form.id,
                    question_id=rule.question_id,
                    position=positions[rule.question_id],
                    op=rule.op,
                    value=rule.value,
                    target_question_id=rule.target_question_id,
                )
            )
            positions[rule.question_id] += 1
        with transaction(self.session):
            form.logic_rules = rules
            form.updated_at = utcnow()
