# Backend — Calendar API

FastAPI service exposing a minimal events API.

## Run

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate   |   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

- API: http://localhost:8000
- Interactive docs: http://localhost:8000/docs

## Endpoints

| Method | Path            | Description        |
|--------|-----------------|--------------------|
| GET    | `/health`       | Health check       |
| GET    | `/events`       | List events        |
| POST   | `/events`       | Create an event    |
| GET    | `/events/{id}`  | Get one event      |
| DELETE | `/events/{id}`  | Delete an event    |

> Events are stored in memory and reset on restart. Swap in a real database for persistence.
