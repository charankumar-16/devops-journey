import { useEffect, useState } from "react";
import { getHealth, getOrders, getProducts, placeOrder } from "./api.js";

const money = (cents) => `$${(cents / 100).toFixed(2)}`;

export default function App() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState({}); // { productId: quantity }
  const [name, setName] = useState("");
  const [health, setHealth] = useState("checking...");
  const [message, setMessage] = useState(null);

  async function load() {
    try {
      const [p, o] = await Promise.all([getProducts(), getOrders()]);
      setProducts(p);
      setOrders(o);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  useEffect(() => {
    load();
    getHealth()
      .then((h) => setHealth(`API ${h.status}, DB ${h.db}`))
      .catch(() => setHealth("API unreachable"));
  }, []);

  const addToCart = (id) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const removeFromCart = (id) =>
    setCart((c) => {
      const next = { ...c };
      if (next[id] > 1) next[id] -= 1;
      else delete next[id];
      return next;
    });

  const cartLines = Object.entries(cart).map(([id, quantity]) => {
    const product = products.find((p) => p.id === Number(id));
    return { product, quantity };
  }).filter((l) => l.product);
  const cartTotal = cartLines.reduce((sum, l) => sum + l.product.price_cents * l.quantity, 0);

  async function checkout(e) {
    e.preventDefault();
    try {
      const items = cartLines.map((l) => ({ product_id: l.product.id, quantity: l.quantity }));
      const order = await placeOrder(name.trim(), items);
      setMessage({ type: "ok", text: `Order #${order.id} placed: ${money(order.total_cents)}` });
      setCart({});
      load();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div className="page">
      <header>
        <h1>Mini Store</h1>
        <span className="health">{health}</span>
      </header>

      {message && (
        <p className={`msg ${message.type}`} onClick={() => setMessage(null)}>{message.text}</p>
      )}

      <main>
        <section>
          <h2>Products</h2>
          <div className="grid">
            {products.map((p) => (
              <div key={p.id} className="card">
                <h3>{p.name}</h3>
                <p className="desc">{p.description}</p>
                <p className="price">{money(p.price_cents)}</p>
                <p className="stock">{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</p>
                <button disabled={p.stock <= (cart[p.id] || 0)} onClick={() => addToCart(p.id)}>
                  Add to cart
                </button>
              </div>
            ))}
          </div>
        </section>

        <aside>
          <h2>Cart</h2>
          {cartLines.length === 0 ? (
            <p className="muted">Your cart is empty.</p>
          ) : (
            <form onSubmit={checkout}>
              <ul className="lines">
                {cartLines.map((l) => (
                  <li key={l.product.id}>
                    <span>{l.product.name} × {l.quantity}</span>
                    <span>
                      {money(l.product.price_cents * l.quantity)}
                      <button type="button" className="link" onClick={() => removeFromCart(l.product.id)}>−</button>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="total">Total: {money(cartTotal)}</p>
              <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
              <button type="submit">Place order</button>
            </form>
          )}

          <h2>Recent orders</h2>
          {orders.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <ul className="orders">
              {orders.map((o) => (
                <li key={o.id}>
                  <strong>#{o.id}</strong> {o.customer_name} · {money(o.total_cents)}
                  <div className="muted small">
                    {o.items.map((i) => `${i.product} × ${i.quantity}`).join(", ")}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>
    </div>
  );
}
