"""Queries over responses and answers. Only `completed` responses count towards results."""

from collections import defaultdict
from dataclasses import dataclass, field

from sqlalchemy import Select, and_, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Answer, AnswerChoice, Response, ResponseStatus

LATEST_TEXTS = 5


# Answers and their choices in one batched query each (IN over the page's IDs), never
# per row. Loading choices for every answer is cheaper than splitting the query by type.
_answers = selectinload(Response.answers).selectinload(Answer.choices)


@dataclass
class SummaryStats:
    """Every aggregate a form summary needs, keyed by question (or option) ID."""

    answered: dict[str, int] = field(default_factory=dict)
    option_counts: dict[str, int] = field(default_factory=dict)
    number_counts: dict[str, dict[float, int]] = field(default_factory=lambda: defaultdict(dict))
    bool_counts: dict[str, dict[bool, int]] = field(default_factory=lambda: defaultdict(dict))
    latest_texts: dict[str, list[str]] = field(default_factory=lambda: defaultdict(list))


class ResponseRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def count_completed(self, form_id: str) -> int:
        stmt = select(func.count()).where(
            Response.form_id == form_id, Response.status == ResponseStatus.COMPLETED
        )
        return self.session.scalar(stmt) or 0

    def _completed(self, form_id: str) -> Select[Response]:
        """Completed responses, newest first (ties by ID), with their answers."""
        return (
            select(Response)
            .where(Response.form_id == form_id, Response.status == ResponseStatus.COMPLETED)
            .order_by(Response.submitted_at.desc(), Response.id)
            .options(_answers)
        )

    def average_seconds(self, form_id: str) -> float | None:
        """Mean completion time (julianday is in days); a start after submit counts as 0."""
        days = func.julianday(Response.submitted_at) - func.julianday(Response.started_at)
        stmt = select(func.avg(func.max(days, 0)) * 86400).where(
            Response.form_id == form_id, Response.status == ResponseStatus.COMPLETED
        )
        seconds = self.session.scalar(stmt)
        return round(seconds, 1) if seconds is not None else None

    def list_completed(self, form_id: str, *, offset: int, limit: int) -> list[Response]:
        return list(self.session.scalars(self._completed(form_id).offset(offset).limit(limit)))

    def list_completed_after(
        self, form_id: str, last: Response | None, limit: int
    ) -> list[Response]:
        """The next `limit` responses after `last` in list order (keyset paging, no OFFSET)."""
        stmt = self._completed(form_id).limit(limit)
        if last is not None:
            stmt = stmt.where(
                or_(
                    Response.submitted_at < last.submitted_at,
                    and_(Response.submitted_at == last.submitted_at, Response.id > last.id),
                )
            )
        return list(self.session.scalars(stmt))

    def get(self, form_id: str, response_id: str) -> Response | None:
        stmt = (
            select(Response)
            .where(Response.id == response_id, Response.form_id == form_id)
            .options(_answers)
        )
        return self.session.scalar(stmt)

    def summary_stats(self, form_id: str) -> SummaryStats:
        """Five grouped queries for the whole form, however many questions it has."""

        def answers[*Ts](stmt: Select[*Ts]) -> Select[*Ts]:
            return (
                stmt.select_from(Answer)
                .join(Response, Response.id == Answer.response_id)
                .where(Response.form_id == form_id, Response.status == ResponseStatus.COMPLETED)
            )

        run = self.session.execute
        stats = SummaryStats()
        qid = Answer.question_id

        for question_id, count in run(answers(select(qid, func.count())).group_by(qid)):
            stats.answered[question_id] = count

        option_stmt = (
            answers(select(AnswerChoice.option_id, func.count()))
            .join(AnswerChoice, AnswerChoice.answer_id == Answer.id)
            .group_by(AnswerChoice.option_id)
        )
        for option_id, count in run(option_stmt):
            stats.option_counts[option_id] = count

        number, flag = Answer.value_number, Answer.value_bool
        for question_id, value, count in run(
            answers(select(qid, number, func.count())).group_by(qid, number)
        ):
            if value is not None:
                stats.number_counts[question_id][value] = count
        for question_id, value, count in run(
            answers(select(qid, flag, func.count())).group_by(qid, flag)
        ):
            if value is not None:
                stats.bool_counts[question_id][value] = count

        rank = func.row_number().over(partition_by=qid, order_by=Response.submitted_at.desc())
        ranked = answers(select(qid, Answer.value_text, rank.label("rank"))).where(
            Answer.value_text.is_not(None)
        )
        latest = ranked.subquery()
        for question_id, text in run(
            select(latest.c.question_id, latest.c.value_text)
            .where(latest.c.rank <= LATEST_TEXTS)
            .order_by(latest.c.question_id, latest.c.rank)
        ):
            stats.latest_texts[question_id].append(text)
        return stats


def number_summary(counts: dict[float, int]) -> tuple[float | None, float | None, float | None]:
    """Average, min and max from a value → count histogram."""
    if not counts:
        return None, None, None
    total = sum(counts.values())
    average = round(sum(v * c for v, c in counts.items()) / total, 2)
    return average, min(counts), max(counts)
