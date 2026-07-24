# Architecture

```
┌─────────────┐        /api/*        ┌──────────────┐
│  frontend   │  ───────────────────▶│   backend    │
│  React/Vite │   (Vite dev proxy)   │   FastAPI    │
│  :5173      │◀─────────────────────│   :8000      │
└─────────────┘        JSON          └──────────────┘
```

## Components

- **frontend/** — React single-page app built with Vite and TypeScript.
  Talks to the backend over HTTP under the `/api` prefix. In development,
  Vite proxies `/api/*` to the backend so there are no CORS issues.

- **backend/** — FastAPI service exposing a REST API for calendar events.
  Currently uses an in-memory store; swap in a database (e.g. PostgreSQL via
  SQLAlchemy) for persistence.

- **docs/** — Project documentation.

## Data model

An `Event` has: `id`, `title`, `start`, `end`, and optional `description`.
See `backend/app/models.py`.
