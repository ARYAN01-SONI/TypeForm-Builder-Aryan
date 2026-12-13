"""Demo content: two published forms with realistic responses and one draft.

Each question may carry an `answer` generator that, given the seeded RNG, returns a raw
answer (choice questions return option labels, mapped to IDs when seeding) or None to skip.
"""

from collections.abc import Callable
from dataclasses import dataclass, field
from random import Random
from typing import Any

from app.models import LogicOp
from app.models import QuestionType as T

Gen = Callable[[Random], Any]


@dataclass(frozen=True)
class SeedQuestion:
    type: T
    title: str
    description: str | None = None
    required: bool = False
    properties: dict[str, Any] = field(default_factory=dict)
    options: tuple[str, ...] = ()
    answer: Gen | None = None


@dataclass(frozen=True)
class SeedRule:
    """IF question[source] `op` `value` THEN jump to question[target], or End when None."""

    source: int
    op: LogicOp
    target: int | None
    value: float | None = None


@dataclass(frozen=True)
class SeedForm:
    title: str
    slug: str
    published: bool
    response_count: int
    questions: tuple[SeedQuestion, ...]
    settings: dict[str, Any] = field(default_factory=dict)
    theme: dict[str, Any] = field(default_factory=dict)
    logic: tuple[SeedRule, ...] = ()


FIRST_NAMES = (
    "Priya", "Liam", "Sofia", "Mateo", "Aisha", "Noah", "Hana", "Lucas", "Zara", "Ethan",
    "Meera", "Oliver", "Chloe", "Arjun", "Emma", "Kenji", "Isabel", "Omar", "Grace", "Rohan",
    "Ava", "Diego", "Nora", "Sam", "Leila", "Jonas", "Tara", "Felix", "Ines", "Kabir",
)  # fmt: skip
LAST_NAMES = (
    "Sharma", "Walsh", "Rossi", "Garcia", "Khan", "Becker", "Tanaka", "Silva", "Ahmed",
    "Murphy", "Iyer", "Novak", "Dubois", "Mehta", "Larsen", "Kim", "Costa", "Haddad",
)  # fmt: skip
EMAIL_DOMAINS = (
    "gmail.com",
    "outlook.com",
    "proton.me",
    "acme.io",
    "studio.co",
    "hey.com",
)
COMPANIES = (
    "Acme Labs", "Northwind", "Brightpath", "Lumen Health", "Pixel & Co", "Fieldnote",
    "Orbital Design", "Greenleaf Foods", "Tidewater Bank", None,
)  # fmt: skip

FEEDBACK_COMMENTS = (
    "The builder is so smooth, I made my first survey in five minutes.",
    "Would love more themes and the ability to upload our own font.",
    "Logic jumps would make this perfect for our onboarding quiz.",
    "Response rates went up noticeably after we switched from a plain web form.",
    "Exporting results to CSV would save me a lot of copy-pasting.",
    "Keyboard shortcuts are great. Please add a dark mode!",
    "Sometimes I lose track of which question I'm editing on small screens.",
    "Support answered my question within an hour. Impressed.",
    "The one-question-at-a-time flow feels friendly, our customers noticed.",
    "A Slack integration for new responses would be amazing.",
    "Pricing is fair for what we get.",
    "Please let us reorder choices with drag and drop too.",
)  # fmt: skip


IMPROVEMENTS = (
    "The builder felt slow with more than twenty questions.",
    "I couldn't find how to change the colours of my form.",
    "Our respondents on mobile kept losing their answers.",
    "Pricing for small teams is too steep.",
)  # fmt: skip


def _person(rng: Random) -> tuple[str, str]:
    return rng.choice(FIRST_NAMES), rng.choice(LAST_NAMES)


def _email(rng: Random) -> str:
    first, last = _person(rng)
    return f"{first}.{last}{rng.randint(1, 99)}@{rng.choice(EMAIL_DOMAINS)}".lower()


def _maybe(probability: float, gen: Gen) -> Gen:
    return lambda rng: gen(rng) if rng.random() < probability else None


def _weighted(choices: dict[Any, int]) -> Gen:
    return lambda rng: rng.choices(list(choices), weights=list(choices.values()))[0]


def _pick(labels: tuple[str, ...], weights: tuple[int, ...]) -> Gen:
    return lambda rng: rng.choices(labels, weights=weights)


def _some(labels: tuple[str, ...], low: int, high: int) -> Gen:
    return lambda rng: rng.sample(labels, rng.randint(low, high))


FEATURES = (
    "Form builder",
    "Templates",
    "Logic jumps",
    "Integrations",
    "Analytics",
    "Mobile app",
)
CHANNELS = (
    "Google search", "A friend or colleague", "Social media", "Blog or article",
    "Podcast", "Conference or event", "Other",
)  # fmt: skip
DAYS = ("Day 1 · Workshops", "Day 2 · Talks", "Day 3 · Community day")
ROLES = (
    "Designer",
    "Engineer",
    "Product manager",
    "Researcher",
    "Founder",
    "Student",
    "Other",
)

CUSTOMER_FEEDBACK = SeedForm(
    title="Customer Feedback Survey",
    slug="feedback",
    published=True,
    response_count=25,
    settings={
        "welcome_screen": {
            "title": "Help us build a better Formflow",
            "description": "A few quick questions, about two minutes.",
            "button_label": "Start",
        },
        "thank_you_screen": {
            "title": "Thanks for your feedback!",
            "description": "We read every response.",
        },
    },
    questions=(
        SeedQuestion(
            T.SHORT_TEXT,
            "Hi there! What's your first name?",
            required=True,
            properties={"max_length": 60},
            answer=lambda rng: _person(rng)[0],
        ),
        SeedQuestion(
            T.EMAIL,
            "What's the best email to reach you at?",
            description="Only used if we need to follow up on your feedback.",
            answer=_maybe(0.8, _email),
        ),
        SeedQuestion(
            T.RATING,
            "Overall, how satisfied are you with Formflow?",
            required=True,
            properties={"steps": 5, "shape": "star"},
            answer=_weighted({5: 9, 4: 8, 3: 4, 2: 2, 1: 1}),
        ),
        SeedQuestion(
            T.MULTIPLE_CHOICE,
            "Which features do you use the most?",
            description="Choose as many as you like.",
            required=True,
            properties={"allow_multiple": True},
            options=FEATURES,
            answer=_some(FEATURES, 1, 3),
        ),
        SeedQuestion(
            T.DROPDOWN,
            "How did you first hear about us?",
            options=CHANNELS,
            answer=_maybe(0.9, _pick(CHANNELS, (8, 6, 5, 3, 2, 2, 1))),
        ),
        SeedQuestion(
            T.NUMBER,
            "How many people on your team use Formflow?",
            properties={"min": 1, "max": 1000},
            answer=_maybe(0.85, _weighted({1: 5, 2: 4, 3: 3, 5: 4, 8: 2, 12: 2, 25: 1, 60: 1})),
        ),
        SeedQuestion(
            T.YES_NO,
            "Would you recommend Formflow to a friend or colleague?",
            required=True,
            answer=_weighted({True: 4, False: 1}),
        ),
        SeedQuestion(
            T.LONG_TEXT,
            "Anything else you'd like to tell us?",
            description="Ideas, bugs, praise: we read every answer.",
            answer=_maybe(0.6, lambda rng: rng.choice(FEEDBACK_COMMENTS)),
        ),
        # Only reached by logic: a rating of 1 or 2 jumps here, everyone else ends before it.
        SeedQuestion(
            T.LONG_TEXT,
            "Sorry to hear that. What's the one thing we should fix first?",
            required=True,
            answer=lambda rng: rng.choice(IMPROVEMENTS),
        ),
    ),
    logic=(
        SeedRule(source=2, op=LogicOp.LTE, value=2, target=8),
        SeedRule(source=7, op=LogicOp.ALWAYS, target=None),
    ),
)

EVENT_REGISTRATION = SeedForm(
    title="Event Registration",
    slug="devsummt",
    published=True,
    response_count=15,
    settings={
        "welcome_screen": {
            "title": "Design & Dev Summit 2027",
            "description": "Three days of workshops, talks and community in Lisbon.",
            "button_label": "Register",
        },
        "thank_you_screen": {
            "title": "You're on the list. See you in Lisbon!",
            "description": "We'll email your ticket within 24 hours.",
            "button_text": "Plan your own event form",
        },
    },
    # The builder's "Lavender" preset.
    theme={
        "background_color": "#efeaff",
        "question_color": "#2d1b69",
        "answer_color": "#5b3cc4",
        "button_color": "#5b3cc4",
        "button_text_color": "#ffffff",
        "font": "montserrat",
    },
    questions=(
        SeedQuestion(
            T.SHORT_TEXT,
            "What's your full name?",
            required=True,
            answer=lambda rng: " ".join(_person(rng)),
        ),
        SeedQuestion(T.EMAIL, "And your work email?", required=True, answer=_email),
        SeedQuestion(
            T.SHORT_TEXT,
            "Which company or organisation are you with?",
            answer=lambda rng: rng.choice(COMPANIES),
        ),
        SeedQuestion(
            T.DROPDOWN,
            "What best describes your role?",
            required=True,
            options=ROLES,
            answer=_pick(ROLES, (5, 6, 3, 2, 2, 2, 1)),
        ),
        SeedQuestion(
            T.MULTIPLE_CHOICE,
            "Which days will you attend?",
            required=True,
            properties={"allow_multiple": True},
            options=DAYS,
            answer=_some(DAYS, 1, 3),
        ),
        SeedQuestion(
            T.NUMBER,
            "How many years have you worked in tech?",
            properties={"min": 0, "max": 60},
            answer=lambda rng: rng.randint(0, 20),
        ),
        SeedQuestion(
            T.YES_NO,
            "Do you have any dietary requirements?",
            description="We'll follow up by email if you say yes.",
            required=True,
            answer=_weighted({True: 1, False: 3}),
        ),
    ),
)

PRODUCT_IDEAS = SeedForm(
    title="Product Ideas",
    slug="ideasbox",
    published=False,
    response_count=0,
    questions=(
        SeedQuestion(T.SHORT_TEXT, "What's your idea, in one sentence?", required=True),
        SeedQuestion(
            T.LONG_TEXT,
            "What problem would it solve for you?",
            description="The more specific, the better.",
        ),
        SeedQuestion(
            T.MULTIPLE_CHOICE,
            "Which part of the product does it touch?",
            options=("Builder", "Sharing", "Results", "Integrations"),
        ),
        SeedQuestion(
            T.RATING,
            "How much would this improve your work?",
            properties={"steps": 10, "shape": "lightning"},
        ),
        SeedQuestion(T.EMAIL, "Can we contact you about it?"),
    ),
)

SEED_FORMS = (CUSTOMER_FEEDBACK, EVENT_REGISTRATION, PRODUCT_IDEAS)
