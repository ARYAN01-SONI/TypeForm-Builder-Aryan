from fastapi import APIRouter, status

from app.api.deps import DB, OwnedForm
from app.schemas.question import (
    QuestionCreate,
    QuestionOut,
    QuestionReorder,
    QuestionUpdate,
)
from app.services.question_service import QuestionService

router = APIRouter(prefix="/forms/{form_id}/questions", tags=["questions"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_question(form: OwnedForm, body: QuestionCreate, db: DB) -> QuestionOut:
    return QuestionOut.from_model(QuestionService(db).create(form, body))


@router.put("/order")
def reorder_questions(form: OwnedForm, body: QuestionReorder, db: DB) -> list[QuestionOut]:
    questions = QuestionService(db).reorder(form, body.question_ids)
    return [QuestionOut.from_model(q) for q in questions]


@router.patch("/{question_id}")
def update_question(form: OwnedForm, question_id: str, body: QuestionUpdate, db: DB) -> QuestionOut:
    return QuestionOut.from_model(QuestionService(db).update(form, question_id, body))


@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(form: OwnedForm, question_id: str, db: DB) -> None:
    QuestionService(db).delete(form, question_id)
