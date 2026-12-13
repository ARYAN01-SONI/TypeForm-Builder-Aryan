"""add file_upload and payment question types

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-13
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

OLD_TYPES = (
    "'short_text', 'long_text', 'multiple_choice', 'dropdown', "
    "'email', 'number', 'yes_no', 'rating'"
)
NEW_TYPES = f"{OLD_TYPES}, 'file_upload', 'payment'"


def upgrade() -> None:
    with op.batch_alter_table("questions") as batch_op:
        batch_op.drop_constraint("type", type_="check")
        batch_op.create_check_constraint("type", f"type IN ({NEW_TYPES})")


def downgrade() -> None:
    with op.batch_alter_table("questions") as batch_op:
        batch_op.drop_constraint("type", type_="check")
        batch_op.create_check_constraint("type", f"type IN ({OLD_TYPES})")
