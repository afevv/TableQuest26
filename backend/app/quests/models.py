from typing import Literal

from pydantic import BaseModel

QuestType = Literal["exercise", "social"]


class Unit(BaseModel):
    id: str
    title: str
    order: int
    emoji: str | None = None


class QuestBase(BaseModel):
    slug: str
    type: QuestType
    kind: Literal["exercise", "social", "trophy"]
    title: str
    description: str = ""
    alternative: str | None = None
    guideSteps: list[str] = []
    muscleWiki: str | None = None
    xpReward: int = 0
    unit: Unit
    order: int
    prerequisiteSlug: str | None = None
    requiresDeskLowering: bool = False


class Quest(QuestBase):
    id: str


class PathUnit(Unit):
    quests: list[Quest]


class QuestPath(BaseModel):
    type: QuestType
    units: list[PathUnit]


class LevelInfo(BaseModel):
    totalXp: int
    level: int
    xp: int
    needed: int


class QuestProgress(BaseModel):
    type: QuestType
    completed: list[str]
    current: str | None
    level: LevelInfo


class CompleteRequest(BaseModel):
    moodRating: int | None = None


class CompleteResult(BaseModel):
    slug: str
    xpAwarded: int
    leveledUp: bool
    level: LevelInfo
