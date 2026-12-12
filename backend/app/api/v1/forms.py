from fastapi import APIRouter, status

from app.api.deps import Forms
from app.schemas.form import (
    FormCreate,
    FormDetail,
    FormListItem,
    FormUpdate,
    PublishResult,
)

router = APIRouter(prefix="/forms", tags=["forms"])


@router.get("")
def list_forms(forms: Forms) -> list[FormListItem]:
    return forms.list()


@router.post("", status_code=status.HTTP_201_CREATED)
def create_form(forms: Forms, body: FormCreate | None = None) -> FormDetail:
    form = forms.create(body or FormCreate())
    return FormDetail.from_model(form, forms.public_url(form))


@router.get("/{form_id}")
def get_form(form_id: str, forms: Forms) -> FormDetail:
    form = forms.get(form_id)
    return FormDetail.from_model(form, forms.public_url(form))


@router.patch("/{form_id}")
def update_form(form_id: str, body: FormUpdate, forms: Forms) -> FormDetail:
    form = forms.update(form_id, body)
    return FormDetail.from_model(form, forms.public_url(form))


@router.delete("/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_form(form_id: str, forms: Forms) -> None:
    forms.delete(form_id)


@router.post("/{form_id}/duplicate", status_code=status.HTTP_201_CREATED)
def duplicate_form(form_id: str, forms: Forms) -> FormDetail:
    form = forms.duplicate(form_id)
    return FormDetail.from_model(form, forms.public_url(form))


@router.post("/{form_id}/publish")
def publish_form(form_id: str, forms: Forms) -> PublishResult:
    return forms.publish(form_id)


@router.post("/{form_id}/unpublish")
def unpublish_form(form_id: str, forms: Forms) -> PublishResult:
    return forms.unpublish(form_id)
