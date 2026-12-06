-- Runs once, the first time the Postgres data directory is empty.
-- Hint for later: Postgres runs every .sql file in /docker-entrypoint-initdb.d on first start.

CREATE TABLE IF NOT EXISTS products (
    id          SERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    description TEXT,
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
    id             SERIAL PRIMARY KEY,
    customer_name  TEXT NOT NULL,
    total_cents    INTEGER NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
    id          SERIAL PRIMARY KEY,
    order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id  INTEGER NOT NULL REFERENCES products(id),
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    price_cents INTEGER NOT NULL
);

INSERT INTO products (name, description, price_cents, stock) VALUES
    ('Mechanical Keyboard', 'Tactile switches, USB-C',          7999, 15),
    ('Wireless Mouse',      'Ergonomic, 2.4 GHz + Bluetooth',   2999, 30),
    ('27" Monitor',         '1440p IPS, 75 Hz',                24999,  8),
    ('USB-C Hub',           '7-in-1, HDMI + card reader',       3499, 25),
    ('Laptop Stand',        'Aluminium, adjustable height',     3999, 20),
    ('Noise-cancelling Headphones', 'Over-ear, 30h battery',   14999, 10);
