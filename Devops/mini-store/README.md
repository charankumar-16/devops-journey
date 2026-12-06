# Mini Store

A small 3-tier web app used as the base for a DevOps project:

```
Browser ──> React frontend ──/api──> Node/Express API ──> PostgreSQL
```

- **frontend/**: React (Vite). Product list, cart, checkout, recent orders.
- **backend/**: Express REST API on port 5000.
- **db/init.sql**: creates the tables and seeds 6 products.

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | 200 if the API can reach the DB, 503 if not |
| GET | `/api/products` | List products |
| GET | `/api/orders` | Last 20 orders with their items |
| POST | `/api/orders` | Place an order: `{"customer_name":"Charan","items":[{"product_id":1,"quantity":2}]}` |

Orders run in a transaction and lock product rows, so stock can't go negative.

## Configuration

The backend reads everything from environment variables (see `.env.example`):
`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `PORT`.

---

# Your DevOps tasks

The app has **no Dockerfiles and no compose file**. That's your job. Work through these in order and commit after each one.

### Stage 1: Containerize
- [ ] `backend/Dockerfile`: slim Node base image, install only production dependencies, copy `package*.json` before the source (layer caching), run as a non-root user.
- [ ] `frontend/Dockerfile`: **multi-stage**. Stage 1 runs `npm run build` in Node. Stage 2 serves `dist/` with Nginx.
- [ ] `frontend/nginx.conf`: serve the static files and **proxy `/api` to the backend container**. (The frontend uses relative `/api` URLs, so this is required.)
- [ ] `.dockerignore` in both folders (`node_modules`, `dist`, `.env`).
- [ ] Record the image sizes: a naive single-stage build vs your final build. These numbers go on your resume.

### Stage 2: Compose, networking, volumes
- [ ] `docker-compose.yml` with three services: `db` (postgres), `backend`, `frontend`.
- [ ] Put them on a custom network. The backend should reach Postgres with `DB_HOST=db`, the service name.
- [ ] A **named volume** for Postgres data (`/var/lib/postgresql/data`).
- [ ] A **bind mount** of `db/init.sql` into `/docker-entrypoint-initdb.d/` so the tables and seed data are created on first start.
- [ ] Only the frontend publishes a port to your machine. The DB and backend stay internal.
- [ ] Secrets come from a `.env` file, not hard-coded in the compose file.

### Stage 3: Make it production-like
- [ ] Healthchecks: `pg_isready` for the DB, `/api/health` for the backend.
- [ ] `depends_on` with `condition: service_healthy`. Without it, the backend may start before Postgres is ready and crash. Try it without first and see what happens.
- [ ] `restart: unless-stopped` policies.
- [ ] Prove persistence: place an order, run `docker compose down`, then `up` again, and the order is still there. Then run `down -v` and explain why it's gone.
- [ ] Check graceful shutdown: `docker compose stop backend` should log `SIGTERM received` and stop quickly, not after a 10-second wait.

### Stage 4: Document it
- [ ] Architecture diagram (draw.io or Excalidraw) in this README.
- [ ] "Run it in one command" section: `cp .env.example .env && docker compose up -d --build`.
- [ ] A table of image sizes before and after.

### Later stages (same repo)
- CI/CD: GitHub Actions to build, test and push images to Docker Hub / ECR.
- Infrastructure: Terraform for the AWS resources, then deploy.
- Kubernetes manifests and Prometheus/Grafana monitoring.
