from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.quests.models import QuestBase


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


class PathProgress(BaseModel):
    totalXp: int
    level: int
    xp: int
    needed: int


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
    id: str  # Clerk user id
    companyId: str | None = None
    name: str
    avatarUrl: str | None = None
    role: Literal["user", "admin"] = "user"
    department: str | None = None
    settings: UserSettings
    progress: Progress
    device: Device | None = None
    reminders: list[Reminder] = []
    createdAt: datetime | None = None


class LoginRequest(BaseModel):
    name: str | None = None


class DepartmentUpdate(BaseModel):
    department: str | None  # None = not in any department


class RoleUpdate(BaseModel):
    role: Literal["user", "admin"]


class QuestIn(QuestBase):
    active: bool = True


class AdminQuest(QuestIn):
    id: str
