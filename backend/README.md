# Criti Care — Backend

Standalone API server (Node + Express + MongoDB), separate from the frontend.

## Setup

```bash
cd backend
npm install
cp .env.example .env   # then fill in MONGODB_URI etc.
```

## Run

```bash
npm run dev     # watch mode, loads .env
# or
npm start       # requires env vars already in the environment
```

Server starts on `http://localhost:5000` (configurable via `PORT`).

## Create a login user

```bash
npm run seed -- admin@criticare.com Admin@123 "Criti Care Admin" admin
```

## Endpoints

| Method | Path          | Body                      | Description              |
| ------ | ------------- | ------------------------- | ------------------------ |
| GET    | `/api/health` | —                         | Health check             |
| POST   | `/api/login`  | `{ email, password }`     | Authenticate a user      |

## Environment

| Var                         | Default              | Notes                                   |
| --------------------------- | -------------------- | --------------------------------------- |
| `PORT`                      | `5000`               | Server port                             |
| `CORS_ORIGIN`               | `http://localhost:3000` | Comma-separated allowed frontend origins |
| `MONGODB_URI`               | —                    | **Required** — MongoDB connection string |
| `MONGODB_DB`                | `criticare_medical`  | Database name                           |
| `MONGODB_USERS_COLLECTION`  | `users`              | Users collection                        |

> The frontend points at this server via `VITE_API_URL` in the root `.env`.
