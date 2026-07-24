# Calendar App

A monorepo for a calendar application.

## Structure

```
calendar-app/
├── frontend/    # React (Vite + TypeScript) web client
├── backend/     # FastAPI service
└── docs/        # Project documentation
```

## Quick start

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate   |   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API runs at http://localhost:8000 (docs at `/docs`).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at http://localhost:5173.

See [docs/](./docs) for more.
