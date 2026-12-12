from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, CreatedAt, UUIDPrimaryKey

if TYPE_CHECKING:
    from app.models.form import Form


class User(UUIDPrimaryKey, CreatedAt, Base):
    """The creator. One row is seeded; auth is out of scope (docs/architecture/01)."""

    __tablename__ = "users"

    name: Mapped[str] = mapped_column(String(200), nullable=False)
    email: Mapped[str] = mapped_column(String(320), nullable=False, unique=True)

    forms: Mapped[list["Form"]] = relationship(back_populates="owner", passive_deletes=True)
