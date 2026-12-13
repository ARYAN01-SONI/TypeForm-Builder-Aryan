from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    false,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, Timestamps, UUIDPrimaryKey
from app.db.types import UTCDateTime
from app.models.enums import QuestionType, sql_in

if TYPE_CHECKING:
    from app.models.form import Form


class Question(UUIDPrimaryKey, Timestamps, Base):
    __tablename__ = "questions"
    __table_args__ = (
        CheckConstraint(f"type IN ({sql_in(QuestionType)})", name="type"),
        CheckConstraint("position >= 0", name="position_non_negative"),
        # Deliberately not UNIQUE: SQLite checks uniqueness row by row, which would break
        # swapping positions inside a reorder transaction (docs/architecture/03).
        Index("ix_questions_form_id_position", "form_id", "position"),
    )

    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), nullable=False)
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    type: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False, default="")
    description: Mapped[str | None] = mapped_column(Text)
    required: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=false()
    )
    properties: Mapped[dict[str, Any]] = mapped_column(
        JSON, nullable=False, default=dict, server_default=text("'{}'")
    )
    deleted_at: Mapped[datetime | None] = mapped_column(UTCDateTime())

    form: Mapped["Form"] = relationship(back_populates="questions")
    options: Mapped[list["QuestionOption"]] = relationship(
        back_populates="question",
        order_by="QuestionOption.position",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    @property
    def active_options(self) -> list["QuestionOption"]:
        return [o for o in self.options if o.deleted_at is None]

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None


class QuestionOption(UUIDPrimaryKey, Base):
    """A choice of a `multiple_choice` or `dropdown` question, with a stable ID."""

    __tablename__ = "question_options"
    __table_args__ = (
        CheckConstraint("position >= 0", name="position_non_negative"),
        Index("ix_question_options_question_id_position", "question_id", "position"),
    )

    question_id: Mapped[str] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), nullable=False
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    label: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    deleted_at: Mapped[datetime | None] = mapped_column(UTCDateTime())

    question: Mapped[Question] = relationship(back_populates="options")
