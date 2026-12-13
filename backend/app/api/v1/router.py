from fastapi import APIRouter
from sqlalchemy import func, select

from app.api.deps import DB, AppSettings, CurrentUser
from app.api.v1 import forms, logic, public, questions, responses
from app.core.errors import ERROR_RESPONSES
from app.models import Form, Response, User
from app.schemas.user import UserOut

api_router = APIRouter(prefix="/api/v1", responses=ERROR_RESPONSES)
for module in (forms, questions, logic, responses, public):
    api_router.include_router(module.router)


@api_router.get("/me", tags=["me"])
def get_me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@api_router.get("/admin/accounts", tags=["admin"])
def list_all_accounts(db: DB, settings: AppSettings) -> list[dict[str, object]]:
    """Return every account in the database along with its forms and response counts."""
    users = db.scalars(select(User).order_by(User.created_at.desc())).all()
    all_forms = db.scalars(select(Form).order_by(Form.updated_at.desc())).all()
    resp_counts = dict(
        db.execute(select(Response.form_id, func.count(Response.id)).group_by(Response.form_id)).all()
    )

    forms_by_owner: dict[str, list[dict[str, object]]] = {}
    for f in all_forms:
        forms_by_owner.setdefault(f.owner_id, []).append(
            {
                "id": f.id,
                "title": f.title,
                "status": f.status,
                "slug": f.slug,
                "public_url": settings.public_url_for(f.slug),
                "response_count": int(resp_counts.get(f.id, 0)),
            }
        )

    result: list[dict[str, object]] = []
    for u in users:
        user_forms = forms_by_owner.get(u.id, [])
        result.append(
            {
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "created_at": u.created_at.isoformat(),
                "form_count": len(user_forms),
                "response_count": sum(int(item["response_count"]) for item in user_forms),  # type: ignore[arg-type]
                "forms": user_forms,
            }
        )
    return result


@api_router.get("/network-info", tags=["system"])
def get_network_info() -> dict[str, str]:
    """Return this machine's local Wi-Fi/LAN IPv4 address so phone QR links work."""
    import socket

    lan_ip = "127.0.0.1"
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            lan_ip = s.getsockname()[0]
    except OSError:
        try:
            lan_ip = socket.gethostbyname(socket.gethostname())
        except OSError:
            pass
    return {"lan_ip": lan_ip}
