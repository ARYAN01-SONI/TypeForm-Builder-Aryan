from datetime import datetime
from typing import Annotated, Literal

from pydantic import Field, StringConstraints

from app.models import Form, FormStatus
from app.schemas.common import RequestSchema, Schema
from app.schemas.question import DESCRIPTION_MAX, TITLE_MAX, QuestionOut

FORM_TITLE_MAX = 500
BUTTON_TEXT_MAX = 40
URL_MAX = 2000

FormTitle = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=FORM_TITLE_MAX)
]
HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]
Font = Literal["inter", "montserrat", "lora", "nunito", "jetbrains_mono"]
ScreenTitle = Annotated[str, StringConstraints(max_length=TITLE_MAX)]
ScreenDescription = Annotated[str, StringConstraints(max_length=DESCRIPTION_MAX)]
ButtonText = Annotated[str, StringConstraints(max_length=BUTTON_TEXT_MAX)]


class Theme(RequestSchema):
    """`forms.theme`. Every key is optional; a missing key means the default look."""

    background_color: HexColor | None = None
    question_color: HexColor | None = None
    answer_color: HexColor | None = None
    button_color: HexColor | None = None
    button_text_color: HexColor | None = None
    font: Font | None = None


class WelcomeScreen(RequestSchema):
    title: ScreenTitle | None = None
    description: ScreenDescription | None = None
    button_label: ButtonText | None = None


class ThankYouScreen(RequestSchema):
    title: ScreenTitle | None = None
    description: ScreenDescription | None = None
    button_text: ButtonText | None = None
    button_url: (
        Annotated[str, StringConstraints(pattern=r"^https?://\S+$", max_length=URL_MAX)] | None
    ) = None


class FormSettings(RequestSchema):
    """`forms.settings`: the welcome screen (shown when it has a title) and the thank-you screen."""

    welcome_screen: WelcomeScreen | None = None
    thank_you_screen: ThankYouScreen | None = None


class FormCreate(RequestSchema):
    title: FormTitle | None = None


class FormUpdate(RequestSchema):
    """Partial update. `theme` and `settings` merge into the stored JSON; `null` clears a key."""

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

    @classmethod
    def from_model(cls, form: Form, public_url: str) -> "FormDetail":
        return cls(
            id=form.id,
            title=form.title,
            slug=form.slug,
            status=FormStatus(form.status),
            public_url=public_url,
            published_at=form.published_at,
            theme=Theme.model_validate(form.theme),
            settings=FormSettings.model_validate(form.settings),
            created_at=form.created_at,
            updated_at=form.updated_at,
            questions=[QuestionOut.from_model(q) for q in form.active_questions],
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

    @classmethod
    def from_model(cls, form: Form) -> "PublicForm":
        return cls(
            slug=form.slug,
            title=form.title,
            theme=Theme.model_validate(form.theme),
            settings=FormSettings.model_validate(form.settings),
            questions=[QuestionOut.from_model(q) for q in form.active_questions],
        )
