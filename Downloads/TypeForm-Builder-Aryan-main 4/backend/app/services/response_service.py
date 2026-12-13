"""Responses: public submit (validated by the type registry), creator reads and summary."""

import csv
import io
from collections.abc import Iterator
from datetime import datetime
from typing import Any

from sqlalchemy.orm import Session

from app.core.errors import NotFound, ValidationFailed
from app.core.time import utcnow
from app.db.session import transaction
from app.models import Answer, AnswerChoice, Form, Question, Response, ResponseStatus
from app.question_types.base import AnswerColumns, AnswerError, AnswerValue
from app.question_types.registry import get_handler, uses_options
from app.repositories.response_repo import ResponseRepository
from app.schemas.common import ErrorDetail
from app.schemas.response import (
    AnswerOut,
    ResponseOut,
    ResponsePage,
    ResultColumn,
    SelectedOption,
    SubmitRequest,
)
from app.schemas.summary import FormSummary
from app.services.logic_service import compute_path

USER_AGENT_MAX = 500
EXPORT_BATCH = 500
# Spreadsheets run cells starting with these as formulas (CSV injection).
FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def result_questions(form: Form) -> list[Question]:
    """Results columns: active questions plus soft-deleted ones (those always have answers)."""
    return sorted(form.questions, key=lambda q: (q.position, q.is_deleted))


class ResponseService:
    def __init__(self, session: Session) -> None:
        self.session = session
        self.responses = ResponseRepository(session)

    def submit(self, form: Form, data: SubmitRequest, user_agent: str | None = None) -> Response:
        """Validate the answers on the respondent's path, collecting all errors, then store them
        in one transaction. Answers to questions that logic skipped are ignored (ADR-0009)."""
        questions = form.active_questions
        known = {q.id for q in questions}
        details: list[ErrorDetail] = []
        submitted: dict[str, Any] = {}
        for answer in data.answers:
            if answer.question_id not in known:
                message = "This question is not part of the form."
            elif answer.question_id in submitted:
                message = "This question was answered twice."
            else:
                submitted[answer.question_id] = answer.value
                continue
            details.append(ErrorDetail(question_id=answer.question_id, message=message))

        # Validate every answer first: the path follows valid answers only.
        valid: dict[str, AnswerValue] = {}
        invalid: dict[str, str] = {}
        for q in questions:
            handler = get_handler(q.type)
            raw = submitted.get(q.id)
            if handler.is_empty(raw):
                continue
            try:
                valid[q.id] = handler.validate_answer(q, raw)
            except AnswerError as exc:
                invalid[q.id] = exc.message

        rows: list[tuple[Question, AnswerColumns]] = []
        for q in compute_path(questions, form.logic_rules, valid):
            handler = get_handler(q.type)
            if q.id in invalid:
                details.append(ErrorDetail(question_id=q.id, message=invalid[q.id]))
            elif q.id in valid:
                rows.append((q, handler.to_columns(valid[q.id])))
            elif q.required:
                details.append(ErrorDetail(question_id=q.id, message=handler.required_message))
        if details:
            raise ValidationFailed("Some answers are invalid.", details)

        now = utcnow()
        response = Response(
            form_id=form.id,
            status=ResponseStatus.COMPLETED,
            started_at=_clamp_start(data.started_at, now),
            submitted_at=now,
            meta={"user_agent": user_agent[:USER_AGENT_MAX]} if user_agent else {},
            answers=[
                Answer(
                    question_id=q.id,
                    value_text=cols.value_text,
                    value_number=cols.value_number,
                    value_bool=cols.value_bool,
                    choices=[AnswerChoice(option_id=oid) for oid in cols.option_ids],
                )
                for q, cols in rows
            ],
        )
        with transaction(self.session):
            self.session.add(response)
        return response

    def list(self, form: Form, page: int, page_size: int) -> ResponsePage:
        columns = result_questions(form)
        items = self.responses.list_completed(
            form.id, offset=(page - 1) * page_size, limit=page_size
        )
        return ResponsePage(
            items=[_to_out(r, columns) for r in items],
            total=self.responses.count_completed(form.id),
            page=page,
            page_size=page_size,
            questions=[
                ResultColumn(
                    question_id=q.id,
                    type=q.type,
                    title=q.title,
                    deleted=q.is_deleted,
                    properties=q.properties,
                )
                for q in columns
            ],
        )

    def get(self, form: Form, response_id: str) -> ResponseOut:
        return _to_out(self._get(form, response_id), result_questions(form))

    def delete(self, form: Form, response_id: str) -> None:
        response = self._get(form, response_id)
        with transaction(self.session):
            self.session.delete(response)

    def export_csv(self, form: Form) -> Iterator[str]:
        """CSV lines, newest response first, read in keyset-paged batches."""
        columns = result_questions(form)
        buffer = io.StringIO()
        writer = csv.writer(buffer)

        def line(cells: list[str]) -> str:
            writer.writerow([_safe(cell) for cell in cells])
            text = buffer.getvalue()
            buffer.seek(0)
            buffer.truncate()
            return text

        titles = [f"{q.title} (deleted)" if q.is_deleted else q.title for q in columns]
        # The BOM tells Excel the file is UTF-8.
        yield "\ufeff" + line(["Response ID", "Submitted at", *titles])
        last = None
        while batch := self.responses.list_completed_after(form.id, last, EXPORT_BATCH):
            for response in batch:
                answers = {a.question_id: a for a in response.answers}
                submitted = response.submitted_at or response.started_at
                yield line(
                    [
                        response.id,
                        submitted.replace(microsecond=0).isoformat(),
                        *(_cell(q, answers.get(q.id)) for q in columns),
                    ]
                )
            last = batch[-1]

    def summarize(self, form: Form) -> FormSummary:
        """Per-question stats: form-wide grouped SQL, then shaped by each type's handler."""
        stats = self.responses.summary_stats(form.id)
        return FormSummary(
            total_responses=self.responses.count_completed(form.id),
            average_seconds=self.responses.average_seconds(form.id),
            questions=[get_handler(q.type).summarize(q, stats) for q in result_questions(form)],
        )

    def _get(self, form: Form, response_id: str) -> Response:
        response = self.responses.get(form.id, response_id)
        if response is None:
            raise NotFound("Response not found.")
        return response


def _to_out(response: Response, columns: list[Question]) -> ResponseOut:
    by_answer = {a.question_id: a for a in response.answers}
    answers = []
    for q in columns:
        answer = by_answer.get(q.id)
        if answer is None:
            continue
        selected = None
        if uses_options(q.type):
            options = {o.id: o for o in q.options}
            selected = [
                SelectedOption(id=o.id, label=o.label, deleted=o.deleted_at is not None)
                for o in (options[c.option_id] for c in answer.choices)
            ]
        answers.append(
            AnswerOut(
                question_id=q.id,
                type=q.type,
                value=get_handler(q.type).from_columns(answer),
                selected_options=selected,
            )
        )
    return ResponseOut(
        id=response.id,
        status=response.status,
        started_at=response.started_at,
        submitted_at=response.submitted_at,
        answers=answers,
    )


def _cell(q: Question, answer: Answer | None) -> str:
    handler = get_handler(q.type)
    value = handler.from_columns(answer) if answer else None
    return "" if value is None else handler.format_answer(q, value)


def _safe(cell: str) -> str:
    """Prefix formula-like text with ' so spreadsheets show it as text; numbers stay as is."""
    if not cell.startswith(FORMULA_PREFIXES):
        return cell
    try:
        float(cell)
    except ValueError:
        return f"'{cell}"
    return cell


def _clamp_start(started_at: datetime | None, now: datetime) -> datetime:
    """Trust the client's start time only if it is aware and not in the future."""
    if started_at is None or started_at.tzinfo is None:
        return now
    return min(started_at, now)
