# Development

## Prerequisites

- Python 3.10+
- Node.js 18+

## Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate   |   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

## Running both

Start the backend first (port 8000), then the frontend (port 5173). The Vite
dev server proxies `/api/*` requests to the backend automatically.

## Next steps

- Replace the in-memory event store with a real database.
- Add authentication.
- Add a proper calendar grid view on the frontend.
- Add tests (`pytest` for backend, `vitest` for frontend).
