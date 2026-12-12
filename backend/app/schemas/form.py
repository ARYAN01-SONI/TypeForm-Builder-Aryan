from copy import deepcopy
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, Field, StringConstraints, ValidationError

from app.models import Form, FormStatus
from app.schemas.common import RequestSchema, Schema
from app.schemas.logic import LogicRuleOut, logic_out
from app.schemas.question import DESCRIPTION_MAX, TITLE_MAX, QuestionOut

FORM_TITLE_MAX = 500
BUTTON_TEXT_MAX = 40
URL_MAX = 2000

FormTitle = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=FORM_TITLE_MAX)
]
HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]
Font = Literal["inter", "montserrat", "lora", "nunito", "jetbrains_mono"]
ScreenTitle = Annotated[str, StringConstraints(strip_whitespace=True, max_length=TITLE_MAX)]
ScreenDescription = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=DESCRIPTION_MAX)
]
ButtonText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=BUTTON_TEXT_MAX)]


class Theme(RequestSchema):
    """`forms.theme`. Every key is optional; a missing key means the default look."""

    background_color: HexColor | None = None
    question_color: HexColor | None = None
    answer_color: HexColor | None = None
    button_color: HexColor | None = None
    button_text_color: HexColor | None = None
    font: Font | None = None


def lenient[M: BaseModel](model: type[M], stored: Any) -> M:
    """Stored JSON as `model`, dropping unknown keys and invalid values instead of failing."""
    data = deepcopy(stored) if isinstance(stored, dict) else {}
    while True:
        try:
            return model.model_validate(data)
        except ValidationError as exc:
            for error in exc.errors():
                *parents, last = error["loc"]
                target: Any = data
                for key in parents:
                    target = target.get(key) if isinstance(target, dict) else None
                if not isinstance(target, dict) or last not in target:
                    return model()  # nothing left to drop
                del target[last]


class WelcomeScreen(RequestSchema):
    title: ScreenTitle | None = None
    description: ScreenDescription | None = None
    button_label: ButtonText | None = None


class ThankYouScreen(RequestSchema):
    title: ScreenTitle | None = None
    description: ScreenDescription | None = None
    button_text: ButtonText | None = None
    button_url: (
        Annotated[str, StringConstraints(pattern=r"^(?i:https?)://\S+$", max_length=URL_MAX)] | None
    ) = None


class FormSettings(RequestSchema):
    """`forms.settings`: the welcome screen (shown when it has a title) and the thank-you screen."""

    welcome_screen: WelcomeScreen | None = None
    thank_you_screen: ThankYouScreen | None = None


class FormCreate(RequestSchema):
    title: FormTitle | None = None


class FormUpdate(RequestSchema):
    """Partial update. `theme` and `settings` merge into the stored JSON; `null` clears a key,
    and `"theme": null` / `"settings": null` clears all of it."""

    title: FormTitle | None = None
    theme: Theme | None = None
    settings: FormSettings | None = None


class FormListItem(Schema):
    id: str
    title: str
    status: FormStatus
    response_count: int
    updated_at: datetime
    public_url: str
    accent_color: str | None = Field(description="The theme's button colour, if set.")


class FormDetail(Schema):
    id: str
    title: str
    slug: str
    status: FormStatus
    public_url: str
    published_at: datetime | None
    theme: Theme
    settings: FormSettings
    created_at: datetime
    updated_at: datetime
    questions: list[QuestionOut] = Field(description="Active questions, in order.")
    logic: list[LogicRuleOut] = Field(description="Logic rules, each question's in order.")

    @classmethod
    def from_model(cls, form: Form, public_url: str) -> "FormDetail":
        return cls(
            id=form.id,
            title=form.title,
            slug=form.slug,
            status=FormStatus(form.status),
            public_url=public_url,
            published_at=form.published_at,
            theme=lenient(Theme, form.theme),
            settings=lenient(FormSettings, form.settings),
            created_at=form.created_at,
            updated_at=form.updated_at,
            questions=[QuestionOut.from_model(q) for q in form.active_questions],
            logic=logic_out(form),
        )


class PublishResult(Schema):
    status: FormStatus
    public_url: str


class PublicForm(Schema):
    """A published form for respondents. The internal form ID is not exposed."""

    slug: str
    title: str
    theme: Theme
    settings: FormSettings
    questions: list[QuestionOut]
    logic: list[LogicRuleOut]

    @classmethod
    def from_model(cls, form: Form) -> "PublicForm":
        return cls(
            slug=form.slug,
            title=form.title,
            theme=lenient(Theme, form.theme),
            settings=lenient(FormSettings, form.settings),
            questions=[QuestionOut.from_model(q) for q in form.active_questions],
            logic=logic_out(form),
        )
