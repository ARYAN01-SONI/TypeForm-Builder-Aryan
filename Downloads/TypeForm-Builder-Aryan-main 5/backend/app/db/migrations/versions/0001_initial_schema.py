"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-12-13
"""

from collections.abc import Sequence
from datetime import datetime

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

QUESTION_TYPES = (
    "'short_text', 'long_text', 'multiple_choice', 'dropdown', "
    "'email', 'number', 'yes_no', 'rating'"
)
EMPTY_JSON = sa.text("'{}'")


def _id() -> sa.Column[str]:
    return sa.Column("id", sa.String(36), primary_key=True)


def _fk(column: str, target: str) -> sa.Column[str]:
    return sa.Column(
        column, sa.String(36), sa.ForeignKey(target, ondelete="CASCADE"), nullable=False
    )


def _timestamps() -> list[sa.Column[datetime]]:
    return [
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    ]


def upgrade() -> None:
    op.create_table(
        "users",
        _id(),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("email", sa.String(320), nullable=False, unique=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_table(
        "forms",
        _id(),
        _fk("owner_id", "users.id"),
        sa.Column("title", sa.String(500), nullable=False),
        sa.Column("slug", sa.String(32), nullable=False, unique=True),
        sa.Column("status", sa.String(16), server_default="draft", nullable=False),
        sa.Column("published_at", sa.DateTime()),
        sa.Column("theme", sa.JSON(), server_default=EMPTY_JSON, nullable=False),
        sa.Column("settings", sa.JSON(), server_default=EMPTY_JSON, nullable=False),
        *_timestamps(),
        sa.CheckConstraint("status IN ('draft', 'published')", name="status"),
    )
    op.create_index(
        "ix_forms_owner_id_updated_at", "forms", ["owner_id", sa.text("updated_at DESC")]
    )

    op.create_table(
        "questions",
        _id(),
        _fk("form_id", "forms.id"),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("type", sa.String(32), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text()),
        sa.Column("required", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("properties", sa.JSON(), server_default=EMPTY_JSON, nullable=False),
        sa.Column("deleted_at", sa.DateTime()),
        *_timestamps(),
        sa.CheckConstraint(f"type IN ({QUESTION_TYPES})", name="type"),
        sa.CheckConstraint("position >= 0", name="position_non_negative"),
    )
    op.create_index("ix_questions_form_id_position", "questions", ["form_id", "position"])

    op.create_table(
        "question_options",
        _id(),
        _fk("question_id", "questions.id"),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("label", sa.String(500), nullable=False),
        sa.Column("deleted_at", sa.DateTime()),
        sa.CheckConstraint("position >= 0", name="position_non_negative"),
    )
    op.create_index(
        "ix_question_options_question_id_position", "question_options", ["question_id", "position"]
    )

    op.create_table(
        "responses",
        _id(),
        _fk("form_id", "forms.id"),
        sa.Column("status", sa.String(16), server_default="completed", nullable=False),
        sa.Column("started_at", sa.DateTime(), nullable=False),
        sa.Column("submitted_at", sa.DateTime()),
        sa.Column("metadata", sa.JSON(), server_default=EMPTY_JSON, nullable=False),
        sa.CheckConstraint("status IN ('in_progress', 'completed')", name="status"),
    )
    op.create_index(
        "ix_responses_form_id_submitted_at", "responses", ["form_id", sa.text("submitted_at DESC")]
    )

    op.create_table(
        "answers",
        _id(),
        _fk("response_id", "responses.id"),
        _fk("question_id", "questions.id"),
        sa.Column("value_text", sa.Text()),
        sa.Column("value_number", sa.Float()),
        sa.Column("value_bool", sa.Boolean()),
        sa.UniqueConstraint("response_id", "question_id"),
        sa.CheckConstraint(
            "(value_text IS NOT NULL) + (value_number IS NOT NULL) + (value_bool IS NOT NULL) <= 1",
            name="single_value_column",
        ),
    )
    op.create_index("ix_answers_question_id", "answers", ["question_id"])

    op.create_table(
        "answer_choices",
        sa.Column(
            "answer_id",
            sa.String(36),
            sa.ForeignKey("answers.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "option_id",
            sa.String(36),
            sa.ForeignKey("question_options.id", ondelete="CASCADE"),
            primary_key=True,
        ),
    )
    op.create_index("ix_answer_choices_option_id", "answer_choices", ["option_id"])


def downgrade() -> None:
    # Dropping a table drops its indexes; children first.
    for table in (
        "answer_choices",
        "answers",
        "responses",
        "question_options",
        "questions",
        "forms",
        "users",
    ):
        op.drop_table(table)
