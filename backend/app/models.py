from datetime import datetime

from pydantic import BaseModel


class EventBase(BaseModel):
    title: str
    start: datetime
    end: datetime
    description: str | None = None


class EventCreate(EventBase):
    pass


class Event(EventBase):
    id: int
