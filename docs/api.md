# API Reference

Base URL (dev): `http://localhost:8000`
Interactive docs: `http://localhost:8000/docs`

## Event

```json
{
  "id": 1,
  "title": "Standup",
  "start": "2026-07-24T09:00:00",
  "end": "2026-07-24T09:15:00",
  "description": null
}
```

## Endpoints

### `GET /health`
Returns `{ "status": "ok" }`.

### `GET /events`
Returns a list of all events.

### `POST /events`
Create an event. Body (without `id`):

```json
{
  "title": "Standup",
  "start": "2026-07-24T09:00:00",
  "end": "2026-07-24T09:15:00",
  "description": "Daily sync"
}
```

Returns `201` with the created event.

### `GET /events/{id}`
Returns a single event, or `404` if not found.

### `DELETE /events/{id}`
Deletes an event. Returns `204`, or `404` if not found.
