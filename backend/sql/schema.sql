-- PostgreSQL schema for the Future Intelligence API.
-- Run this file once against the database named in DATABASE_URL.

CREATE TABLE IF NOT EXISTS research_queries
(
    query_id BIGSERIAL PRIMARY KEY,
    question TEXT NOT NULL CHECK (length(trim(question)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS predictions
(
    prediction_id BIGSERIAL PRIMARY KEY,
    query_id BIGINT NOT NULL
        REFERENCES research_queries(query_id)
        ON DELETE CASCADE,
    prediction TEXT NOT NULL CHECK (length(trim(prediction)) > 0),
    probability NUMERIC(5, 2)
        CHECK (probability IS NULL OR (probability >= 0 AND probability <= 100)),
    confidence VARCHAR(10)
        CHECK (confidence IS NULL OR confidence IN ('Low', 'Medium', 'High')),
    time_horizon VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_predictions_query_id
    ON predictions(query_id);

CREATE INDEX IF NOT EXISTS idx_research_queries_created_at
    ON research_queries(created_at DESC);
