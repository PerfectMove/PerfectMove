"""Short coaching comment written by Claude from the measurements made in the browser.

The request holds only enums and numbers, so the public endpoint cannot be used
to send free text to the model.
"""

from __future__ import annotations

import logging
import os
from typing import Annotated, Literal

import anthropic
from pydantic import BaseModel, ConfigDict, Field

logger = logging.getLogger(__name__)

MODEL = os.environ.get("PERFECTMOVE_COACHING_MODEL", "claude-opus-5-6")
LANGUAGES = {"pl": "Polish", "en": "English"}

CheckId = Literal["start_hips", "hips_first", "bar_path", "lockout", "lean_back", "lowering"]
RepNumber = Annotated[int, Field(ge=1, le=100)]


class CheckIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: CheckId
    status: Literal["pass", "warn", "fail", "skipped"]
    value: float | None = Field(default=None, allow_inf_nan=False)
    reps: list[RepNumber] = Field(max_length=100)


class CoachingIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    exercise: Literal["deadlift"]
    language: Literal["pl", "en"]
    rep_count: int = Field(ge=1, le=100)
    score: int = Field(ge=0, le=100)
    checks: list[CheckIn] = Field(min_length=1, max_length=6)


SYSTEM = """You are a friendly, precise strength coach. You get measurements of one deadlift set, \
filmed from the side and measured by a pose-estimation program, as JSON.

What each check measures (`value` comes from one of the reps with the reported status, `reps` \
lists the rep numbers to fix):
- start_hips: knee angle in degrees at liftoff. Under 75 is squatting the lift. Otherwise a \
warning means the hips are so high that the torso is almost horizontal.
- hips_first: how many degrees the torso tipped further forward after liftoff. High means the \
hips rise before the shoulders.
- bar_path: how far the hands got in front of mid-foot, as a fraction of leg length.
- lockout: hip angle in degrees at the top, 180 is fully straight. Knees are checked too, so a \
warning with a high hip angle means the knees stayed bent.
- lean_back: backward lean at the top in degrees.
- lowering: seconds taken to lower the bar.
A skipped check could not be measured.

Write feedback for the lifter: one sentence on the overall result, then what went well, then what \
to fix with the most important fix first and one concrete cue for each. Use only facts from the \
JSON. The program cannot see back rounding, so do not comment on it, and do not diagnose injuries. \
Write plain text without Markdown, with simple "- " bullets, under 150 words."""


class CoachingUnavailable(Exception):
    pass


async def write_coaching(client: anthropic.AsyncAnthropic, request: CoachingIn) -> str:
    try:
        response = await client.beta.messages.create(
            model=MODEL,
            max_tokens=4000,
            system=SYSTEM,
            output_config={"effort": "low"},
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            messages=[
                {
                    "role": "user",
                    "content": f"Write in {LANGUAGES[request.language]}.\n\n"
                    + request.model_dump_json(exclude={"language"}),
                }
            ],
        )
    except anthropic.APIError as e:
        logger.warning("Claude request failed: %s", e)
        raise CoachingUnavailable from e
    text = "".join(b.text for b in response.content if b.type == "text").strip()
    if response.stop_reason != "end_turn" or not text:
        logger.warning("No usable comment, stop_reason=%s", response.stop_reason)
        raise CoachingUnavailable
    return text
