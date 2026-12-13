from datetime import datetime

from app.schemas.common import ORMModel


class UserOut(ORMModel):
    id: str
    name: str
    email: str
    created_at: datetime
