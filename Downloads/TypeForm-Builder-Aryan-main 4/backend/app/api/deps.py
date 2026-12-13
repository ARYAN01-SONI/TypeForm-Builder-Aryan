"""Request-scoped dependencies: DB session, settings, current user, services."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models import Form, User
from app.services.form_service import FormService
from app.services.user_service import ensure_creator_for_email, ensure_default_creator


def get_db(request: Request) -> Iterator[Session]:
    """One session per request. Services commit their own units of work."""
    with request.app.state.session_factory() as session:
        yield session


def get_settings(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    return settings


DB = Annotated[Session, Depends(get_db)]
AppSettings = Annotated[Settings, Depends(get_settings)]


def get_current_user(db: DB, settings: AppSettings, request: Request) -> User:
    """Resolve the active creator from X-User-Email header so each account has its own forms."""
    email = request.headers.get("x-user-email", "").strip()
    name = request.headers.get("x-user-name", "").strip()
    if email:
        return ensure_creator_for_email(db, settings, email, name or None)
    return ensure_default_creator(db, settings)


CurrentUser = Annotated[User, Depends(get_current_user)]


def get_form_service(db: DB, settings: AppSettings, user: CurrentUser) -> FormService:
    return FormService(db, settings, user)


Forms = Annotated[FormService, Depends(get_form_service)]


def get_owned_form(form_id: str, forms: Forms) -> Form:
    return forms.get(form_id)


OwnedForm = Annotated[Form, Depends(get_owned_form)]
