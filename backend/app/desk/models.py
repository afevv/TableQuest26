from typing import Literal

from pydantic import BaseModel


class Desk(BaseModel):
    level: int = 0
    lastMovement: Literal["up", "down"] | None = None
    traveled: float = 0


class MoveRequest(BaseModel):
    direction: Literal["up", "down"]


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
