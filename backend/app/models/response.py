from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Float,
    ForeignKey,
    Index,
    String,
    Text,
    UniqueConstraint,
    select,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.time import utcnow
from app.db.base import Base, UUIDPrimaryKey
from app.db.types import UTCDateTime
from app.models.enums import ResponseStatus, sql_in
from app.models.question import QuestionOption

if TYPE_CHECKING:
    from app.models.form import Form


class Response(UUIDPrimaryKey, Base):
    """One submission of a form."""

    __tablename__ = "responses"
    __table_args__ = (
        CheckConstraint(f"status IN ({sql_in(ResponseStatus)})", name="status"),
        Index("ix_responses_form_id_submitted_at", "form_id", text("submitted_at DESC")),
    )

    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), nullable=False)
    status: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default=ResponseStatus.COMPLETED.value,
        server_default="completed",
    )
    started_at: Mapped[datetime] = mapped_column(UTCDateTime(), nullable=False, default=utcnow)
    submitted_at: Mapped[datetime | None] = mapped_column(UTCDateTime())
    # `metadata` is reserved on declarative classes, so the attribute is named `meta`.
    meta: Mapped[dict[str, Any]] = mapped_column(
        "metadata", JSON, nullable=False, default=dict, server_default=text("'{}'")
    )

    form: Mapped["Form"] = relationship(back_populates="responses")
    answers: Mapped[list["Answer"]] = relationship(
        back_populates="response", cascade="all, delete-orphan", passive_deletes=True
    )


class Answer(UUIDPrimaryKey, Base):
    """One answered question in one response, stored in a typed column (ADR-0003)."""

    __tablename__ = "answers"
    __table_args__ = (
        UniqueConstraint("response_id", "question_id"),
        # At most one typed value column is used per row; choice answers use none.
        CheckConstraint(
            "(value_text IS NOT NULL) + (value_number IS NOT NULL) + (value_bool IS NOT NULL) <= 1",
            name="single_value_column",
        ),
        # Summary stats aggregate per question.
        Index("ix_answers_question_id", "question_id"),
    )

    response_id: Mapped[str] = mapped_column(
        ForeignKey("responses.id", ondelete="CASCADE"), nullable=False
    )
    question_id: Mapped[str] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), nullable=False
    )
    value_text: Mapped[str | None] = mapped_column(Text)
    value_number: Mapped[float | None] = mapped_column(Float)
    value_bool: Mapped[bool | None] = mapped_column(Boolean)

    response: Mapped[Response] = relationship(back_populates="answers")
    # Picked options in the question's option order, wherever an answer is read.
    choices: Mapped[list["AnswerChoice"]] = relationship(
        back_populates="answer",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by=lambda: (
            select(QuestionOption.position)
            .where(QuestionOption.id == AnswerChoice.option_id)
            .scalar_subquery()
        ),
    )


class AnswerChoice(Base):
    """Join table answer ↔ option; supports single- and multi-select with one model."""

    __tablename__ = "answer_choices"
    __table_args__ = (Index("ix_answer_choices_option_id", "option_id"),)

    answer_id: Mapped[str] = mapped_column(
        ForeignKey("answers.id", ondelete="CASCADE"), primary_key=True
    )
    option_id: Mapped[str] = mapped_column(
        ForeignKey("question_options.id", ondelete="CASCADE"), primary_key=True
    )

    answer: Mapped[Answer] = relationship(back_populates="choices")
