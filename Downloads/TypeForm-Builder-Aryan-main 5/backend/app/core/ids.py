"""Identifier generators: UUIDs for rows, short random slugs for public links."""

import secrets
import string
import uuid

SLUG_ALPHABET = string.ascii_letters + string.digits
SLUG_LENGTH = 8


def new_id() -> str:
    return str(uuid.uuid4())


def new_slug(length: int = SLUG_LENGTH) -> str:
    """An unguessable, URL-safe public identifier (62^8 ≈ 2·10^14 possibilities)."""
    return "".join(secrets.choice(SLUG_ALPHABET) for _ in range(length))
