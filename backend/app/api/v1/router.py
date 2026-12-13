import contextlib
import socket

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


@api_router.get("/network-info", tags=["system"])
def get_network_info() -> dict[str, str]:
    """Return this machine's local Wi-Fi/LAN IPv4 address so phone QR links work."""
    lan_ip = "127.0.0.1"
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            lan_ip = s.getsockname()[0]
    except OSError:
        with contextlib.suppress(OSError):
            lan_ip = socket.gethostbyname(socket.gethostname())
    return {"lan_ip": lan_ip}
