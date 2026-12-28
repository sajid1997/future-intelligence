# Future Intelligence Platform

A work-in-progress AI-assisted forecasting application with a React frontend, Express API, PostgreSQL persistence, and a Gemini-based forecasting service.

## Repository Structure

- `frontend/` — React application built with Vite.
- `backend/` — Express API, PostgreSQL connection, and AI service.

## Technology

- React 19
- Vite
- Node.js and Express 5
- PostgreSQL
- Google Gemini API
- JavaScript

## Local Development

### 1. Start the backend

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`, then configure `DATABASE_URL`, `GEMINI_API_KEY`, and other values.

```bash
npm run dev
```

The API runs on port 5000 by default. Check `http://localhost:5000/api/health`.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env` if you need to change the backend URL.

```bash
npm run dev
```

Vite displays the local frontend URL in the terminal.

## API Overview

- `GET /api/health` — backend and database health.
- `GET /api/queries` — list saved research questions.
- `POST /api/queries` — save a question and generate a forecast.
- `GET /api/predictions/:queryId` — retrieve saved predictions.
- `POST /api/ai/test` — test the AI text-generation service.

See [backend documentation](./backend/README.md) and [frontend documentation](./frontend/README.md) for setup and details.

## Security Notes

- Keep real credentials in local `.env` files; never commit them.
- Configure `FRONTEND_ORIGIN` for the frontend domain when deploying.
- Forecasts are AI-generated estimates and should not be treated as guaranteed outcomes.

## Project Status

Work in progress. Database schema setup and end-to-end testing are still required before deployment.

**Author:** Sajid Karim
