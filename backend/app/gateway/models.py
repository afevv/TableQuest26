from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.desk.models import Desk
from app.quests.models import PathKind, PathProgress


class WaterSettings(BaseModel):
    goalMl: int
    perAlertMl: int
    glassSizeMl: int


class UserSettings(BaseModel):
    alertMode: Literal["sound", "light", "both"]
    steadyLight: bool
    alertIntervalMin: int
    workStart: str
    shiftHours: int
    water: WaterSettings


class Progress(BaseModel):
    exercise: PathProgress
    social: PathProgress


class Device(BaseModel):
    picoId: str
    deskId: str


class ReminderIn(BaseModel):
    time: str
    text: str
    enabled: bool = True


class Reminder(ReminderIn):
    id: str


class User(BaseModel):
    id: str
    companyId: str | None = None
    name: str
    avatarUrl: str | None = None
    role: Literal["user", "admin"] = "user"
    department: str | None = None
    settings: UserSettings
    progress: Progress
    desk: Desk = Desk()
    device: Device | None = None
    reminders: list[Reminder] = []
    createdAt: datetime | None = None


class LoginRequest(BaseModel):
    name: str | None = None
    avatarUrl: str | None = None


class DepartmentUpdate(BaseModel):
    department: str | None


class XpRequest(BaseModel):
    path: PathKind
    amount: int
