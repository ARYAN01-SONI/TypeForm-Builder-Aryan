"""Application settings, read from environment variables (and an optional `.env`)."""

from functools import lru_cache
from typing import Annotated

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Formflow API"
    database_url: str = "sqlite:///./app.db"
    # Comma-separated in the environment: "http://localhost:3000,https://x.vercel.app"
    cors_origins: Annotated[list[str], NoDecode] = ["http://localhost:3000"]
    public_base_url: str = "http://localhost:3000"
    seed_on_startup: bool = False

    default_creator_name: str = "Alex Morgan"
    default_creator_email: str = "creator@formflow.dev"

    # Basic abuse protection for public endpoints (see docs/architecture/02).
    max_request_bytes: int = 1_000_000

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @field_validator("public_base_url")
    @classmethod
    def _strip_trailing_slash(cls, value: str) -> str:
        return value.rstrip("/")

    def public_url_for(self, slug: str) -> str:
        return f"{self.public_base_url}/to/{slug}"


@lru_cache
def get_settings() -> Settings:
    return Settings()
