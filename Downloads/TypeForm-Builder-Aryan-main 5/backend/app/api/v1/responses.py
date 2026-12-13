from typing import Annotated

from fastapi import APIRouter, Query, status
from fastapi.responses import StreamingResponse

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


# Declared before `/responses/{response_id}`, which would otherwise match "export.csv".
@router.get(
    "/responses/export.csv",
    response_class=StreamingResponse,
    responses={200: {"content": {"text/csv": {}}, "description": "One row per response."}},
)
def export_responses(form: OwnedForm, db: DB) -> StreamingResponse:
    return StreamingResponse(
        ResponseService(db).export_csv(form),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{form.slug}-responses.csv"'},
    )


@router.get("/responses/{response_id}")
def get_response(form: OwnedForm, response_id: str, db: DB) -> ResponseOut:
    return ResponseService(db).get(form, response_id)


@router.delete("/responses/{response_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_response(form: OwnedForm, response_id: str, db: DB) -> None:
    ResponseService(db).delete(form, response_id)


@router.get("/summary")
def get_summary(form: OwnedForm, db: DB) -> FormSummary:
    return ResponseService(db).summarize(form)
