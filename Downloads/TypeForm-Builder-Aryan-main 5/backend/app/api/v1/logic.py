from fastapi import APIRouter

from app.api.deps import DB, OwnedForm
from app.schemas.logic import LogicRuleOut, LogicUpdate, logic_out
from app.services.logic_service import LogicService

router = APIRouter(prefix="/forms/{form_id}/logic", tags=["logic"])


@router.get("")
def get_logic(form: OwnedForm) -> list[LogicRuleOut]:
    return logic_out(form)


@router.put("")
def replace_logic(form: OwnedForm, body: LogicUpdate, db: DB) -> list[LogicRuleOut]:
    """Replace the whole rule set in one transaction."""
    LogicService(db).replace(form, body)
    return logic_out(form)
