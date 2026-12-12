from fastapi import APIRouter

from app.api.deps import CurrentUser
from app.api.v1 import forms, logic, public, questions, responses
from app.core.errors import ERROR_RESPONSES
from app.schemas.user import UserOut

api_router = APIRouter(prefix="/api/v1", responses=ERROR_RESPONSES)
for module in (forms, questions, logic, responses, public):
    api_router.include_router(module.router)


@api_router.get("/me", tags=["me"])
def get_me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)
