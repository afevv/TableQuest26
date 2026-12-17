from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.desk.models import Desk
from app.quests.models import PathKind, PathProgress

TIME = r"^([01]\d|2[0-3]):[0-5]\d$"


class WaterSettings(BaseModel):
    goalMl: int = Field(gt=0)
    perAlertMl: int = Field(gt=0)
    glassSizeMl: int = Field(gt=0)


class UserSettings(BaseModel):
    alertMode: Literal["sound", "light", "both"]
    steadyLight: bool
    alertIntervalMin: int
    workStart: str = Field(pattern=TIME)
    shiftHours: int
    water: WaterSettings


class Progress(BaseModel):
    exercise: PathProgress
    social: PathProgress


class Device(BaseModel):
    picoId: str
    deskId: str


class ReminderIn(BaseModel):
    time: str = Field(pattern=TIME)
    text: str
    enabled: bool = True


class Reminder(ReminderIn):
    id: str


class User(BaseModel):
    id: str
    name: str
    avatarUrl: str | None
    role: Literal["user", "admin"]
    adminMode: bool = False
    department: str | None
    settings: UserSettings
    progress: Progress
    desk: Desk
    deskId: str | None = None
    reminders: list[Reminder]
    createdAt: datetime


class LoginRequest(BaseModel):
    name: str | None = None
    avatarUrl: str | None = None


class AdminLogin(BaseModel):
    password: str


class AdminModeUpdate(BaseModel):
    adminMode: bool


class DepartmentUpdate(BaseModel):
    department: str | None


class DepartmentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class XpRequest(BaseModel):
    path: PathKind
    amount: int


class Milestone(BaseModel):
    id: str
    name: str
    distance: float
    fact: str = ""
