"""The shape of the quest paths, quest completion and the quest editor data."""

from typing import Literal

from pydantic import BaseModel, Field

PathKind = Literal["exercise", "social"]


class NodeBase(BaseModel):
    kind: Literal["exercise", "social", "trophy"]
    label: str
    description: str = ""
    alternative: str | None = None
    guideSteps: list[str] = []
    muscleWiki: str | None = None
    duration: str = ""
    xpReward: int = 0
    deskPositionDropMm: int | None = Field(default=None, gt=0)


class Node(NodeBase):
    id: str


class PathUnit(BaseModel):
    id: str
    title: str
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
    colleagueId: str | None = None
    deskStartPositionMm: int | None = Field(default=None, ge=0)


class QuestFields(BaseModel):
    label: str = Field(min_length=1)
    description: str = ""
    alternative: str | None = None
    guideSteps: list[str] = []
    muscleWiki: str | None = None
    duration: str = Field(min_length=1)
    xpReward: int = Field(ge=0)
    deskPositionDropMm: int | None = Field(default=None, gt=0)


class NewQuest(QuestFields):
    path: PathKind
    unitId: str


class AdminNode(Node):
    active: bool


class AdminUnit(BaseModel):
    id: str
    title: str
    nodes: list[AdminNode]


class ActiveUpdate(BaseModel):
    active: bool


class MoveRequest(BaseModel):
    direction: Literal["up", "down"]


class LevelsUpdate(BaseModel):
    names: list[str]
    levelXp: list[int]


class Colleague(BaseModel):
    id: str
    name: str
    exerciseQuestId: str | None = None
    socialQuestId: str | None = None


class People(BaseModel):
    people: list[Colleague]
    lastWeekCount: int
