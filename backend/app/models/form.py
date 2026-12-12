from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import JSON, CheckConstraint, ForeignKey, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, Timestamps, UUIDPrimaryKey
from app.db.types import UTCDateTime
from app.models.enums import FormStatus, sql_in

if TYPE_CHECKING:
    from app.models.logic import LogicRule
    from app.models.question import Question
    from app.models.response import Response

DEFAULT_FORM_TITLE = "My new form"


class Form(UUIDPrimaryKey, Timestamps, Base):
    __tablename__ = "forms"
    __table_args__ = (
        CheckConstraint(f"status IN ({sql_in(FormStatus)})", name="status"),
        Index("ix_forms_owner_id_updated_at", "owner_id", text("updated_at DESC")),
    )

    owner_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False, default=DEFAULT_FORM_TITLE)
    slug: Mapped[str] = mapped_column(String(32), nullable=False, unique=True)
    status: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default=FormStatus.DRAFT.value,
        server_default="draft",
    )
    published_at: Mapped[datetime | None] = mapped_column(UTCDateTime())
    theme: Mapped[dict[str, Any]] = mapped_column(
        JSON, nullable=False, default=dict, server_default=text("'{}'")
    )
    settings: Mapped[dict[str, Any]] = mapped_column(
        JSON, nullable=False, default=dict, server_default=text("'{}'")
    )

    questions: Mapped[list["Question"]] = relationship(
        back_populates="form",
        order_by="Question.position",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    logic_rules: Mapped[list["LogicRule"]] = relationship(
        order_by="LogicRule.position", cascade="all, delete-orphan", passive_deletes=True
    )
    responses: Mapped[list["Response"]] = relationship(
        back_populates="form", cascade="all, delete-orphan", passive_deletes=True
    )

    @property
    def active_questions(self) -> list["Question"]:
        """Questions visible in the builder and the public form (soft-deleted ones hidden)."""
        return [q for q in self.questions if q.deleted_at is None]
