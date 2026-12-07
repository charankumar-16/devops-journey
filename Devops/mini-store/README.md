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

### Stage 2: Run it with plain `docker` commands (networking + volumes)
- [ ] Create a custom network: `docker network create store-net`.
- [ ] Create a **named volume** for the database: `docker volume create store-db-data`.
- [ ] Run Postgres (`--name db`) on `store-net`, with the named volume at `/var/lib/postgresql/data` and a **bind mount** of `db/init.sql` into `/docker-entrypoint-initdb.d/` so the tables and seed data are created on first start.
- [ ] Run the backend (`--name backend`) on `store-net` with `DB_HOST=db`. Containers on the same custom network find each other by container name.
- [ ] Run the frontend (`--name frontend`) on `store-net` and publish it with `-p 8080:80`. Only the frontend gets a `-p`. The DB and backend stay internal.
- [ ] Pass secrets with `--env-file .env`, not typed into the command.
- [ ] Open http://localhost:8080 and place an order.

### Stage 3: Make it production-like
- [ ] Start order: start the backend **before** Postgres is ready and watch it fail (`docker logs backend`). Then start them in the right order and explain why.
- [ ] Healthchecks with `docker run` flags: `--health-cmd "pg_isready -U store"` for the DB. Check the status with `docker ps` and `docker inspect`.
- [ ] Restart policy: `--restart unless-stopped`.
- [ ] Prove persistence: place an order, `docker rm -f db`, run a new `db` container with the same volume, and the order is still there. Then `docker volume rm store-db-data` and explain why it's gone.
- [ ] Check graceful shutdown: `docker stop backend` should log `SIGTERM received` and stop quickly, not after a 10-second wait.
- [ ] Put all your `docker network`, `docker volume` and `docker run` commands into one script, `run.sh`, plus a `stop.sh` that removes the containers.

### Stage 4: Document it
- [ ] Architecture diagram (draw.io or Excalidraw) in this README.
- [ ] "How to run" section: `cp .env.example .env && ./run.sh`.
- [ ] A table of image sizes before and after.

### Later stages (same repo)
- Docker Compose: replace `run.sh` with one `docker-compose.yml`. Once you've done Stage 2 by hand, Compose is the same settings written in a file.
- CI/CD: GitHub Actions to build, test and push images to Docker Hub / ECR.
- Infrastructure: Terraform for the AWS resources, then deploy.
- Kubernetes manifests and Prometheus/Grafana monitoring.
