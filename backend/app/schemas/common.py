"""Shared DTOs: the error envelope and pagination."""

from pydantic import BaseModel, ConfigDict, Field


class Schema(BaseModel):
    # Response fields with defaults are always serialized, so mark them required in OpenAPI.
    model_config = ConfigDict(json_schema_serialization_defaults_required=True)


class RequestSchema(BaseModel):
    """Request bodies: unknown fields are an error, not silently ignored."""

    model_config = ConfigDict(extra="forbid")


class ErrorDetail(Schema):
    """One problem. `question_id` is set for answer errors, `field` for request-shape errors."""

    message: str
    question_id: str | None = None
    field: str | None = None


class ErrorBody(Schema):
    code: str = Field(examples=["validation_error"])
    message: str
    details: list[ErrorDetail] = Field(default_factory=list)


class ErrorResponse(Schema):
    error: ErrorBody


class Page[T](Schema):
    items: list[T]
    total: int
    page: int
    page_size: int


class ORMModel(Schema):
    model_config = ConfigDict(from_attributes=True)
