"""Shared DTOs: the error envelope and pagination."""

from pydantic import BaseModel, ConfigDict, Field


class ErrorDetail(BaseModel):
    """One problem. `question_id` is set for answer errors, `field` for request-shape errors."""

    message: str
    question_id: str | None = None
    field: str | None = None


class ErrorBody(BaseModel):
    code: str = Field(examples=["validation_error"])
    message: str
    details: list[ErrorDetail] = Field(default_factory=list)


class ErrorResponse(BaseModel):
    error: ErrorBody


class Page[T](BaseModel):
    items: list[T]
    total: int
    page: int
    page_size: int


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)
