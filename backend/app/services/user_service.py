from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.db.session import transaction
from app.models import User


def ensure_default_creator(session: Session, settings: Settings) -> User:
    """The fallback creator when no X-User-Email header is provided."""
    user = session.scalar(select(User).where(User.email == settings.default_creator_email))
    if user is None:
        user = User(name=settings.default_creator_name, email=settings.default_creator_email)
        with transaction(session):
            session.add(user)
    return user


def ensure_creator_for_email(
    session: Session, settings: Settings, email: str, name: str | None = None
) -> User:
    """Return the User for `email`, creating an isolated account on first request."""
    clean_email = email.strip().lower()[:320]
    if not clean_email:
        return ensure_default_creator(session, settings)
    user = session.scalar(select(User).where(User.email == clean_email))
    if user is None:
        display_name = (name or "").strip()[:200] or clean_email.split("@")[0] or "Creator"
        user = User(name=display_name, email=clean_email)
        with transaction(session):
            session.add(user)
    return user
