"""logic rules

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-13
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

LOGIC_OPS = "'is', 'is_not', 'eq', 'neq', 'lt', 'lte', 'gt', 'gte', 'always'"


def _fk(column: str, target: str, nullable: bool = False) -> sa.Column[str]:
    return sa.Column(
        column, sa.String(36), sa.ForeignKey(target, ondelete="CASCADE"), nullable=nullable
    )


def upgrade() -> None:
    op.create_table(
        "logic_rules",
        sa.Column("id", sa.String(36), primary_key=True),
        _fk("form_id", "forms.id"),
        _fk("question_id", "questions.id"),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("op", sa.String(16), nullable=False),
        sa.Column("value", sa.JSON()),
        _fk("target_question_id", "questions.id", nullable=True),
        sa.CheckConstraint(f"op IN ({LOGIC_OPS})", name="op"),
        sa.CheckConstraint("position >= 0", name="position_non_negative"),
    )
    op.create_index(
        "ix_logic_rules_form_id_question_id_position",
        "logic_rules",
        ["form_id", "question_id", "position"],
    )
    op.create_index("ix_logic_rules_target_question_id", "logic_rules", ["target_question_id"])


def downgrade() -> None:
    op.drop_table("logic_rules")
