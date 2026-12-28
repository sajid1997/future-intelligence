# Future Intelligence API

Express and PostgreSQL backend for the Future Intelligence Platform, with a Gemini-powered forecasting service.

## Requirements

- Node.js 20 or later
- PostgreSQL
- A Gemini API key

## Setup

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and set your local database URL and Gemini API key. Never commit `.env` or real API keys.

Create a PostgreSQL database, then run [sql/schema.sql](./sql/schema.sql) against it to create the required `research_queries` and `predictions` tables.

Required environment variables:
- `DATABASE_URL`
- `GEMINI_API_KEY`

Optional:
- `PORT` (defaults to 5000)
- `FRONTEND_ORIGIN` (defaults to http://localhost:5173; comma-separated origins are supported)
- `GEMINI_MODEL` (defaults to gemini-3.6-flash)

## Run

Development mode with automatic restart:

```bash
npm run dev
```

Production-style start:

```bash
npm start
```

Health check: `GET http://localhost:5000/api/health`

## API Routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | API and database health |
| GET | `/api/queries` | List research questions |
| POST | `/api/queries` | Save a question and generate a forecast |
| POST | `/api/predictions` | Save a prediction |
| GET | `/api/predictions/:queryId` | Retrieve predictions for a question |
| POST | `/api/ai/test` | Test the AI text-generation service |

The database must contain the `research_queries` and `predictions` tables with the columns referenced in `src/server.js`.

**Author:** Sajid Karim
