from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.db.session import transaction
from app.models import User


def ensure_default_creator(session: Session, settings: Settings) -> User:
    """The single creator every request acts as (auth is out of scope); created on first use."""
    user = session.scalar(select(User).where(User.email == settings.default_creator_email))
    if user is None:
        user = User(name=settings.default_creator_name, email=settings.default_creator_email)
        with transaction(session):
            session.add(user)
    return user
