from typing import Any

from sqlalchemy import JSON, CheckConstraint, ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, UUIDPrimaryKey
from app.models.enums import LogicOp, sql_in
from app.models.question import Question


class LogicRule(UUIDPrimaryKey, Base):
    """IF the source question's answer `op` `value` THEN jump to the target (null = End).

    A question's rules are tried in `position` order; the first match wins (ADR-0009).
    """

    __tablename__ = "logic_rules"
    __table_args__ = (
        CheckConstraint(f"op IN ({sql_in(LogicOp)})", name="op"),
        CheckConstraint("position >= 0", name="position_non_negative"),
        Index("ix_logic_rules_form_id_question_id_position", "form_id", "question_id", "position"),
        # Deleting a target question looks up the rules that point at it.
        Index("ix_logic_rules_target_question_id", "target_question_id"),
    )

    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), nullable=False)
    question_id: Mapped[str] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), nullable=False
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    op: Mapped[str] = mapped_column(String(16), nullable=False)
    # An option ID, a boolean or a number, depending on the source question's type.
    value: Mapped[Any] = mapped_column(JSON, nullable=True)
    target_question_id: Mapped[str | None] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE")
    )

    # Never read; they tell a flush to insert questions before the rules that point at them,
    # and to delete rules before their questions.
    question: Mapped[Question] = relationship(foreign_keys=[question_id])
    target: Mapped[Question | None] = relationship(foreign_keys=[target_question_id])
