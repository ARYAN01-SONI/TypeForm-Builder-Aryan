"""Respondent endpoints. No auth: anyone with the link can read and submit."""

from fastapi import APIRouter, Header, status

from app.api.deps import DB
from app.schemas.form import PublicForm
from app.schemas.response import SubmitRequest, SubmitResult
from app.services.form_service import PublicFormService
from app.services.response_service import ResponseService

router = APIRouter(prefix="/public/forms", tags=["public"])


@router.get("/{slug}")
def get_public_form(slug: str, db: DB) -> PublicForm:
    return PublicForm.from_model(PublicFormService(db).get_published(slug))


@router.post("/{slug}/responses", status_code=status.HTTP_201_CREATED)
def submit_response(
    slug: str,
    body: SubmitRequest,
    db: DB,
    user_agent: str | None = Header(default=None),
) -> SubmitResult:
    form = PublicFormService(db).get_published(slug)
    response = ResponseService(db).submit(form, body, user_agent)
    return SubmitResult(response_id=response.id)
