/**
 * server.js
 * Simple Node.js microservice with PostgreSQL connectivity
 * Can be run under systemd
 */
require("dotenv").config();

const express = require("express");
const { Pool } = require("pg");

// --------------------
// App initialization
// --------------------
const app = express();
app.use(express.json());

// --------------------
// Database connection with secrets from env
// --------------------

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  connectionTimeoutMillis: 5000,
});



// Error Logging
pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL error:", err.message);
});

// --------------------
// Routes health, hello, db-check, status
// --------------------
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "Server1-api",
    timestamp: new Date().toISOString(),
  });
});

app.get("/hello", (req, res) => {
  res.json({
    message: "Hello from API microservice on Server1-api",
  });
});

app.get("/db-check", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS now");
    res.json({
      db: "connected",
      time: result.rows[0].now,
    });
  } catch (err) {
    console.error("DB check failed:", err.message);
    res.status(500).json({
      db: "failed",
      error: err.message,
    });
  }
});

app.get("/status", async (req, res) => {
  const start = Date.now();
  try {
    await pool.query("SELECT 1");
    res.json({
      service: "Server1-api",
      status: "UP",
      database: {
        status: "UP",
        latency_ms: Date.now() - start,
      },
      host: require("os").hostname(),
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    res.status(500).json({
      service: "Server1-api",
      status: "DEGRADED",
      database: {
        status: "DOWN",
        error: e.message,
      },
    });
  }
});


// --------------------
// Start server
// --------------------
const PORT = 3000;

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`API running on port ${PORT}`);
});

// --------------------
//  server-level error handle
// --------------------
server.on("error", (err) => {
  console.error("Server failed to start:", err.message);
  process.exit(1); // non-zero so systemd knows this is a failure
});

// --------------------
// Signal handling for systemd
// --------------------
process.on("SIGTERM", () => {
  console.log("Received SIGTERM, shutting down gracefully...");
  server.close(() => {
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("Received SIGINT, shutting down gracefully...");
  server.close(() => {
    process.exit(0);
  });
});

// --------------------
// Keep event loop alive 
// --------------------
setInterval(() => {}, 60 * 1000);

