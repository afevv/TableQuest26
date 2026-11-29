"""Data classes for the quest service (quests + questLogs collections)."""
from typing import Literal

from pydantic import BaseModel, Field

QuestType = Literal["exercise", "social"]


class Unit(BaseModel):
    """A stage of the path, e.g. "Stage 1 · Reach"."""
    id: str
    title: str
    order: int
    emoji: str | None = None


class Quest(BaseModel):
    id: str
    slug: str
    type: QuestType
    kind: Literal["exercise", "social", "trophy"]
    title: str
    description: str = ""
    alternative: str | None = None      # easier version, e.g. from the chair
    guideSteps: list[str] = []
    muscleWiki: str | None = None       # exercise guide link
    durationMin: int | None = None
    xpReward: int = 0                   # same for every quest in a stage, 0 for trophies
    unit: Unit
    order: int
    prerequisiteSlug: str | None = None
    requiresDeskLowering: bool = False


class PathUnit(Unit):
    quests: list[Quest]


class QuestPath(BaseModel):
    """The whole path for one page, grouped by stage like the frontend data files."""
    type: QuestType
    units: list[PathUnit]


class LevelInfo(BaseModel):
    totalXp: int
    level: int
    xp: int        # XP inside the current level
    needed: int    # XP needed to leave the current level


class QuestProgress(BaseModel):
    """What the website needs to draw the path: done nodes and the next one."""
    type: QuestType
    completed: list[str]   # slugs, in path order
    current: str | None    # the next node to do (quests are done in order)
    level: LevelInfo


class CompleteRequest(BaseModel):
    moodRating: int | None = Field(default=None, ge=1, le=5)  # FR-11


class CompleteResult(BaseModel):
    slug: str
    xpAwarded: int
    leveledUp: bool
    level: LevelInfo
