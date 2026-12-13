from typing import Any

from sqlalchemy import Row, exists, func, select
from sqlalchemy.orm import Session, selectinload

from app.models import Form, Question, Response, ResponseStatus


class FormRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def list_with_counts(self, owner_id: str) -> list[Row[Any]]:
        """Workspace rows with completed-response counts in one grouped query (no N+1)."""
        counts = (
            select(Response.form_id, func.count().label("n"))
            .where(Response.status == ResponseStatus.COMPLETED)
            .group_by(Response.form_id)
            .subquery()
        )
        stmt = (
            select(
                Form.id,
                Form.title,
                Form.slug,
                Form.status,
                func.coalesce(counts.c.n, 0).label("response_count"),
                Form.updated_at,
                func.json_extract(Form.theme, "$.button_color").label("accent_color"),
            )
            .outerjoin(counts, counts.c.form_id == Form.id)
            .where(Form.owner_id == owner_id)
            .order_by(Form.updated_at.desc())
        )
        return list(self.session.execute(stmt).all())

    def get(self, owner_id: str, form_id: str) -> Form | None:
        return self.session.scalar(
            select(Form).where(Form.id == form_id, Form.owner_id == owner_id).options(*_tree)
        )

    def get_by_slug(self, slug: str) -> Form | None:
        return self.session.scalar(select(Form).where(Form.slug == slug).options(*_tree))

    def slug_exists(self, slug: str) -> bool:
        return bool(self.session.scalar(select(exists().where(Form.slug == slug))))


# Form → questions → options, and the logic rules: three extra queries, never one per question.
_tree = (
    selectinload(Form.questions).selectinload(Question.options),
    selectinload(Form.logic_rules),
)
