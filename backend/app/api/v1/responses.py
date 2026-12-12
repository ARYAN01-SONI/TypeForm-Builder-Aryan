from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.deps import DB, OwnedForm
from app.schemas.response import ResponseOut, ResponsePage
from app.schemas.summary import FormSummary
from app.services.response_service import ResponseService

router = APIRouter(prefix="/forms/{form_id}", tags=["results"])


@router.get("/responses")
def list_responses(
    form: OwnedForm,
    db: DB,
    page: Annotated[int, Query(ge=1, le=10_000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 25,
) -> ResponsePage:
    return ResponseService(db).list(form, page, page_size)


@router.get("/responses/{response_id}")
def get_response(form: OwnedForm, response_id: str, db: DB) -> ResponseOut:
    return ResponseService(db).get(form, response_id)


@router.delete("/responses/{response_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_response(form: OwnedForm, response_id: str, db: DB) -> None:
    ResponseService(db).delete(form, response_id)


@router.get("/summary")
def get_summary(form: OwnedForm, db: DB) -> FormSummary:
    return ResponseService(db).summarize(form)
