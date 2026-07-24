from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .models import Event, EventCreate

app = FastAPI(title="Calendar API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store; replace with a real database.
_events: dict[int, Event] = {}
_next_id = 1


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/events", response_model=list[Event])
def list_events() -> list[Event]:
    return list(_events.values())


@app.post("/events", response_model=Event, status_code=201)
def create_event(payload: EventCreate) -> Event:
    global _next_id
    event = Event(id=_next_id, **payload.model_dump())
    _events[_next_id] = event
    _next_id += 1
    return event


@app.get("/events/{event_id}", response_model=Event)
def get_event(event_id: int) -> Event:
    event = _events.get(event_id)
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@app.delete("/events/{event_id}", status_code=204)
def delete_event(event_id: int) -> None:
    if _events.pop(event_id, None) is None:
        raise HTTPException(status_code=404, detail="Event not found")
