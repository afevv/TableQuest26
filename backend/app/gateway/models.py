"""Data classes for the API gateway (users collection). Field names and limits
match claude/tablequest-data-model.md (v4) and the frontend Settings page."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, computed_field

from app.common import TIME_PATTERN
from app.quests.progression import level_from_xp


class WaterSettings(BaseModel):
    goalMl: int = Field(default=2500, ge=100, le=10000)
    perAlertMl: int = Field(default=350, ge=50, le=1000)
    glassSizeMl: int = Field(default=300, ge=50, le=1000)


class UserSettings(BaseModel):
    alertMode: Literal["sound", "light", "both"] = "both"
    steadyLight: bool = True          # light mode: LED stays on instead of blinking
    alertIntervalMin: int = Field(default=45, ge=5, le=120)
    workStart: str = Field(default="08:00", pattern=TIME_PATTERN)
    shiftHours: int = Field(default=8, ge=1, le=16)
    water: WaterSettings = WaterSettings()


class PathProgress(BaseModel):
    """Only total XP is stored; level, xp and needed are worked out from it."""
    totalXp: int = Field(default=0, ge=0)

    @computed_field
    @property
    def level(self) -> int:
        return level_from_xp(self.totalXp)["level"]

    @computed_field
    @property
    def xp(self) -> int:
        return level_from_xp(self.totalXp)["xp"]

    @computed_field
    @property
    def needed(self) -> int:
        return level_from_xp(self.totalXp)["needed"]


class Progress(BaseModel):
    exercise: PathProgress = PathProgress()
    social: PathProgress = PathProgress()


class Device(BaseModel):
    picoId: str
    deskId: str


class ReminderIn(BaseModel):
    time: str = Field(pattern=TIME_PATTERN)
    text: str = Field(min_length=1, max_length=100)
    enabled: bool = True


class Reminder(ReminderIn):
    id: str


class User(BaseModel):
    id: str
    companyId: str
    authId: str | None = None
    name: str
    avatarUrl: str | None = None
    role: Literal["user", "admin"] = "user"
    department: str | None = None
    settings: UserSettings = UserSettings()
    progress: Progress = Progress()
    device: Device | None = None
    reminders: list[Reminder] = []
    createdAt: datetime | None = None


class LoginRequest(BaseModel):
    companyId: str = Field(min_length=1, max_length=40, examples=["Linak-067"])
