const { Pool } = require("pg");

// All settings come from environment variables, so the same code
// runs on your laptop, in Docker, or on a server without changes.
const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "store",
  password: process.env.DB_PASSWORD || "store",
  database: process.env.DB_NAME || "store",
  max: 10,
});

module.exports = pool;
