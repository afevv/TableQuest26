from typing import Literal

from pydantic import BaseModel, Field


class Desk(BaseModel):
    level: int
    lastMovement: Literal["up", "down"] | None
    traveled: float


class MoveRequest(BaseModel):
    direction: Literal["up", "down"]


class DeskAssignment(BaseModel):
    deskId: str


class DeskPositionRequest(BaseModel):
    positionMm: int = Field(ge=0)


class DeskAntiCollisionRequest(BaseModel):
    enabled: bool


class DeskControlModeRequest(BaseModel):
    mode: Literal["manual", "simulated"]


class DepartmentScore(BaseModel):
    name: str
    meters: float


class MemberScore(BaseModel):
    id: str
    name: str
    meters: float


class Race(BaseModel):
    goalMeters: float
    departments: list[DepartmentScore]
    members: list[MemberScore]
