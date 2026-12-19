"""The shape of the desk requests and the department race data."""

from typing import Literal

from pydantic import BaseModel, Field


class Desk(BaseModel):
    traveled: float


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
    members: int
    meters: float
    metersPerMember: float


class MemberScore(BaseModel):
    id: str
    name: str
    meters: float


class Race(BaseModel):
    goalMeters: float | None = None
    departments: list[DepartmentScore]
    members: list[MemberScore]
