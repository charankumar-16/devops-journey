// Relative URLs on purpose: the browser calls the same host that served the page,
// and the server in front (Vite in dev, Nginx in production) routes /api to the backend.
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const getProducts = () => request("/products");
export const getOrders = () => request("/orders");
export const getHealth = () => request("/health");
export const placeOrder = (customer_name, items) =>
  request("/orders", { method: "POST", body: JSON.stringify({ customer_name, items }) });
