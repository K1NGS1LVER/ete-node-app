# Cats vs Dogs (Node.js + MongoDB) - ETE Part 3

A small Node.js Express app that stores Cats vs Dogs votes in MongoDB. It is containerised,
shipped by GitHub Actions, published to Docker Hub, and run with Docker Compose.

## Run with Docker Compose

```sh
docker compose up -d --build
docker compose ps
open http://localhost:3000
```

The app reaches MongoDB at `mongodb://mongo:27017` over the `ete-net` network. Votes live in
the `mongo-data` named volume, so they survive `docker compose down`.

## Test and build

```sh
npm ci
npm test
docker build -t k1ngs1lver/cats-dogs-node:1.0.0 .
docker push k1ngs1lver/cats-dogs-node:1.0.0
```

Endpoints: `/` (UI), `/healthz`, `/api/votes`, `POST /api/vote/:option`.
