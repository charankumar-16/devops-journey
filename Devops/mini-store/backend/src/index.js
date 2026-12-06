const express = require("express");
const pool = require("./db");

const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT || 5000);

// Health check: returns 200 only if the API can reach the database.
// Useful later for Docker HEALTHCHECK, load balancers and Kubernetes probes.
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", db: "up" });
  } catch (err) {
    res.status(503).json({ status: "error", db: "down", message: err.message });
  }
});

app.get("/api/products", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, description, price_cents, stock FROM products ORDER BY id"
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.get("/api/orders", async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT o.id, o.customer_name, o.total_cents, o.created_at,
             COALESCE(json_agg(json_build_object(
               'product', p.name, 'quantity', oi.quantity, 'price_cents', oi.price_cents
             )) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN products p ON p.id = oi.product_id
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT 20
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Body: { "customer_name": "Charan", "items": [{ "product_id": 1, "quantity": 2 }] }
app.post("/api/orders", async (req, res, next) => {
  const { customer_name, items } = req.body || {};
  if (!customer_name || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "customer_name and a non-empty items array are required" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let total = 0;
    const lines = [];

    for (const { product_id, quantity } of items) {
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        throw Object.assign(new Error("quantity must be a positive integer"), { status: 400 });
      }
      // Lock the row so two orders can't oversell the same stock.
      const { rows } = await client.query(
        "SELECT id, name, price_cents, stock FROM products WHERE id = $1 FOR UPDATE",
        [product_id]
      );
      const product = rows[0];
      if (!product) throw Object.assign(new Error(`product ${product_id} not found`), { status: 404 });
      if (product.stock < qty) {
        throw Object.assign(new Error(`not enough stock for ${product.name}`), { status: 409 });
      }
      await client.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [qty, product.id]);
      total += product.price_cents * qty;
      lines.push({ product_id: product.id, quantity: qty, price_cents: product.price_cents });
    }

    const { rows: [order] } = await client.query(
      "INSERT INTO orders (customer_name, total_cents) VALUES ($1, $2) RETURNING id, created_at",
      [customer_name, total]
    );
    for (const line of lines) {
      await client.query(
        "INSERT INTO order_items (order_id, product_id, quantity, price_cents) VALUES ($1, $2, $3, $4)",
        [order.id, line.product_id, line.quantity, line.price_cents]
      );
    }
    await client.query("COMMIT");
    res.status(201).json({ id: order.id, total_cents: total, created_at: order.created_at });
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally {
    client.release();
  }
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: err.message });
});

const server = app.listen(PORT, () => {
  console.log(`API listening on port ${PORT}`);
});

// Graceful shutdown: `docker stop` sends SIGTERM to the main process.
// If nothing handles it, Docker waits 10 seconds and then kills the container.
function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(() => pool.end().then(() => process.exit(0)));
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
