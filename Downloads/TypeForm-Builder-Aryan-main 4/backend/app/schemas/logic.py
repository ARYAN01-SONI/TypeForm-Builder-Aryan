from pydantic import Field

from app.models import Form, LogicOp, LogicRule
from app.schemas.common import RequestSchema, Schema

RULES_MAX = 500

# An option ID (choice types), a boolean (yes/no) or a number (number, rating); null for `always`.
LogicValue = str | float | bool | None


class LogicRuleIn(RequestSchema):
    question_id: str = Field(description="The source question.")
    op: LogicOp
    value: LogicValue = None
    target_question_id: str | None = Field(
        description="A later question, or null for End (the thank-you screen)."
    )


class LogicUpdate(RequestSchema):
    rules: list[LogicRuleIn] = Field(
        max_length=RULES_MAX,
        description="The form's whole rule set. Each question's rules are tried in array order.",
    )


class LogicRuleOut(Schema):
    id: str
    question_id: str
    op: LogicOp
    value: LogicValue
    target_question_id: str | None

    @classmethod
    def from_model(cls, rule: LogicRule) -> "LogicRuleOut":
        return cls(
            id=rule.id,
            question_id=rule.question_id,
            op=LogicOp(rule.op),
            value=rule.value,
            target_question_id=rule.target_question_id,
        )


def logic_out(form: Form) -> list[LogicRuleOut]:
    """The form's rules in form order: by source question, then each question's rule order."""
    positions = {q.id: q.position for q in form.active_questions}
    rules = sorted(form.logic_rules, key=lambda r: (positions[r.question_id], r.position))
    return [LogicRuleOut.from_model(r) for r in rules]
