from typing import Literal

from pydantic import BaseModel

PathKind = Literal["exercise", "social"]


class Unit(BaseModel):
    id: str
    title: str
    emoji: str | None = None
    order: int


class NodeBase(BaseModel):
    kind: Literal["exercise", "social", "trophy"]
    label: str
    description: str = ""
    alternative: str | None = None
    guideSteps: list[str] = []
    muscleWiki: str | None = None
    duration: str = ""
    xpReward: int = 0


class Node(NodeBase):
    id: str


class QuestIn(NodeBase):
    path: PathKind
    unit: Unit
    order: int
    active: bool = True


class Quest(QuestIn):
    id: str


class PathUnit(BaseModel):
    id: str
    title: str
    emoji: str | None = None
    nodes: list[Node]


class QuestPath(BaseModel):
    kind: PathKind
    title: str
    levels: list[str]
    units: list[PathUnit]


class PathProgress(BaseModel):
    completedIds: list[str]
    totalXp: int
    level: int
    xp: int
    needed: int


class CompleteRequest(BaseModel):
    moodRating: int | None = None
    colleagueId: str | None = None


class Colleague(BaseModel):
    id: str
    name: str


class People(BaseModel):
    people: list[Colleague]
    lastWeekCount: int
