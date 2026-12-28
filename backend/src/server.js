require("dotenv").config();

const pool = require("./db");
const express = require("express");
const cors = require("cors");

const { askAI, generateForecast } = require("./services/ai");

const app = express();

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Allow non-browser clients (for example curl/Postman) without an Origin header.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin is not allowed by CORS"));
  }
}));
app.use(express.json({ limit: "20kb" }));


// =========================
// HEALTH CHECK
// =========================

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      status: "OK",
      database: "connected",
      message: "Future Intelligence Backend is running"
    });
  } catch (error) {
    console.error("Health check failed:", error.message);
    res.status(503).json({
      status: "DEGRADED",
      database: "unavailable",
      message: "Backend is running but the database is unavailable"
    });
  }
});


// =========================
// CREATE RESEARCH QUERY
// =========================

app.post("/api/queries", async (req, res) => {
  try {
    const question = typeof req.body?.question === "string"
      ? req.body.question.trim()
      : "";

    if (!question) {
      return res.status(400).json({
        error: "Question is required"
      });
    }

    if (question.length > 2000) {
      return res.status(400).json({
        error: "Question must be 2,000 characters or fewer"
      });
    }

    // Generate the forecast before writing anything to the database.
    const forecast = await generateForecast(question);
    const client = await pool.connect();

    let query;
    let prediction;

    try {
      await client.query("BEGIN");

      const queryResult = await client.query(
        `
        INSERT INTO research_queries (question)
        VALUES ($1)
        RETURNING *
        `,
        [question]
      );
      query = queryResult.rows[0];

      const predictionResult = await client.query(
        `
        INSERT INTO predictions
        (
          query_id,
          prediction,
          probability,
          confidence,
          time_horizon
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
        `,
        [
          query.query_id,
          forecast.prediction,
          forecast.probability,
          forecast.confidence,
          forecast.time_horizon
        ]
      );
      prediction = predictionResult.rows[0];

      await client.query("COMMIT");
    } catch (databaseError) {
      await client.query("ROLLBACK");
      throw databaseError;
    } finally {
      client.release();
    }

    res.json({ query, prediction });

  } catch (error) {
    console.error(
      "Error creating forecast:",
      error.message
    );

    res.status(500).json({
      error: "Unable to complete the request. Check the server logs."
    });
  }
});


// =========================
// GET ALL RESEARCH QUERIES
// =========================

app.get("/api/queries", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT *
      FROM research_queries
      ORDER BY query_id DESC
      `
    );

    res.json(result.rows);

  } catch (error) {
    console.error(
      "Error fetching queries:",
      error.message
    );

    res.status(500).json({
      error: "Unable to complete the request. Check the server logs."
    });
  }
});


// =========================
// CREATE PREDICTION
// =========================

app.post("/api/predictions", async (req, res) => {
  try {
    const {
      query_id,
      prediction,
      probability,
      confidence,
      time_horizon
    } = req.body || {};

    if (!Number.isInteger(Number(query_id)) || Number(query_id) <= 0 ||
        typeof prediction !== "string" || !prediction.trim()) {
      return res.status(400).json({
        error: "query_id and prediction are required"
      });
    }

    if (probability !== undefined && probability !== null &&
        (!Number.isFinite(Number(probability)) || Number(probability) < 0 || Number(probability) > 100)) {
      return res.status(400).json({ error: "probability must be between 0 and 100" });
    }

    if (confidence !== undefined && confidence !== null &&
        !["Low", "Medium", "High"].includes(confidence)) {
      return res.status(400).json({ error: "confidence must be Low, Medium, or High" });
    }

    if (time_horizon !== undefined && time_horizon !== null &&
        (typeof time_horizon !== "string" || time_horizon.length > 100)) {
      return res.status(400).json({ error: "time_horizon must be a string of 100 characters or fewer" });
    }

    const result = await pool.query(
      `
      INSERT INTO predictions
      (
        query_id,
        prediction,
        probability,
        confidence,
        time_horizon
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
      `,
      [
        query_id,
        prediction,
        probability,
        confidence,
        time_horizon
      ]
    );

    res.json(result.rows[0]);

  } catch (error) {
    console.error(
      "Error saving prediction:",
      error.message
    );

    res.status(500).json({
      error: "Unable to complete the request. Check the server logs."
    });
  }
});


// =========================
// GET PREDICTIONS
// =========================

app.get("/api/predictions/:queryId", async (req, res) => {
  try {
    const { queryId } = req.params;
    if (!/^\d+$/.test(queryId) || Number(queryId) <= 0) {
      return res.status(400).json({ error: "queryId must be a positive integer" });
    }

    const result = await pool.query(
      `
      SELECT *
      FROM predictions
      WHERE query_id = $1
      ORDER BY prediction_id DESC
      `,
      [queryId]
    );

    res.json(result.rows);

  } catch (error) {
    console.error(
      "Error fetching predictions:",
      error.message
    );

    res.status(500).json({
      error: "Unable to complete the request. Check the server logs."
    });
  }
});


// =========================
// AI TEST
// =========================

app.post("/api/ai/test", async (req, res) => {
  try {
    const prompt = typeof req.body?.prompt === "string"
      ? req.body.prompt.trim()
      : "";

    if (!prompt) {
      return res.status(400).json({
        error: "Prompt is required"
      });
    }

    if (prompt.length > 4000) {
      return res.status(400).json({ error: "Prompt must be 4,000 characters or fewer" });
    }

    const answer = await askAI(prompt);

    res.json({
      answer: answer
    });

  } catch (error) {
    console.error(
      "AI Error:",
      error.message
    );

    res.status(500).json({
      error: "Unable to complete the request. Check the server logs."
    });
  }
});


// =========================
// DATABASE CONNECTION
// =========================

pool.query("SELECT NOW()", (err) => {
  if (err) {
    console.error(
      "Database connection failed:",
      err.message
    );
  } else {
    console.log(
      "Database connected successfully!"
    );
  }
});


// Keep unexpected errors from exposing stack traces or internal details to clients.
app.use((error, req, res, next) => {
  console.error("Unhandled API error:", error.message);
  const status = error.message === "Origin is not allowed by CORS" ? 403 : 500;
  res.status(status).json({
    error: status === 403 ? "Origin is not allowed" : "Internal server error"
  });
});

// =========================
// START SERVER
// =========================

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});