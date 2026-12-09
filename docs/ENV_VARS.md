# Environment Variables Configuration

This document outlines how environment variables are managed in the **Come2Kids** project to ensure secure and consistent configuration across different environments.

---

## Development Environment

For local development, database credentials come from environment variables (see `api/config/database.yml`) with local fallbacks. Typical values:

```bash
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=YOUR_PASSWORD_HERE
```

> **Note:** Replace `YOUR_PASSWORD_HERE` with the password you set during PostgreSQL installation.

---

## Production Environment

In production, sensitive configuration must never be hardcoded. Use environment variables or Rails encrypted credentials.

```bash
DATABASE_URL=postgresql://username:password@host:port/come2kids_production
RAILS_MASTER_KEY=your_master_key_here
```

---

## Managing Environment Variables Locally

There are two templates:

| File | Used for |
|------|----------|
| `api/.env.example` → `api/.env` | Rails on the host (no Docker): `localhost` DB/Redis/Mongo/Mailpit |
| `.env.example` → `.env` (repo root) | Docker Compose local stack (`db` / `mongo` / `mailpit` hostnames) |
| `.env.production.example` → `.env.production` | Compose production (`docker compose -f compose.yaml --env-file …`) |

For local Rails without Docker:

```bash
cd api
cp .env.example .env
```

For Docker Compose (from repo root):

```bash
cp .env.example .env
docker compose up -d --build
```

Key variables (see the templates for the full list):

| Variable | Purpose | Example |
|----------|---------|---------|
| `DB_HOST` / `DB_USERNAME` / `DB_PASSWORD` | PostgreSQL connection | `127.0.0.1` / `postgres` |
| `REDIS_URL` | Sidekiq / job queues (Redis DB `/0`) | `redis://localhost:6379/0` |
| `REDIS_CACHE_URL` | `Rails.cache` (`redis_cache_store` in development/production, DB `/1`) | `redis://localhost:6379/1` |
| `MONGODB_URI` | Activity / failure logs (Mongoid) | `mongodb://localhost:27017/come2kids_development` |
| `MAIL_HOST` / `MAIL_PORT` | Dev SMTP → Mailpit | `localhost` / `1025` |
| `MAIL_FROM` | Default From: address | `noreply@come2kids.local` |
| `SMTP_*` | Production SMTP settings | see `.env.example` |
| `SIDEKIQ_USERNAME` / `SIDEKIQ_PASSWORD` | HTTP Basic for `/sidekiq` | optional locally |
| `FRONTEND_ORIGINS` | CORS allowlist | localhost, 127.0.0.1 and 0.0.0.0 on ports 3000 and 5173 (non-production) |
| `SECRET_KEY_BASE` | Required in production / Compose | long random hex |

```bash
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD_HERE@localhost:5432/come2kids_dev
RAILS_ENV=development
REDIS_URL=redis://localhost:6379/0
REDIS_CACHE_URL=redis://localhost:6379/1
MONGODB_URI=mongodb://localhost:27017/come2kids_development
FRONTEND_ORIGINS=http://localhost:3000
```

> **Important:** Ensure that `.env` is listed in `.gitignore` to prevent accidental commits of sensitive data.

---

## Authentication

| Variable | Default | Description |
|---|---|---|
| `JWT_SECRET` | `secret_key_base` | Secret used to sign access tokens (HS256). Set a long random value in production. |
| `JWT_ISSUER` | `come2kids` | Value of the `iss` claim written to and required on access tokens. |
| `JWT_ACCESS_TTL` | `900` | Access token lifetime in seconds (15 minutes). |

---

## monobank Acquiring (EPIC-8)

Internship uses the **test environment** only, with one shared token for the whole team. Store the token in env / a secret store — never in git.

| Variable | Default | Description |
|---|---|---|
| `MONOBANK_TOKEN` | _(required)_ | `X-Token` for [api.monobank.ua](https://api.monobank.ua/) |
| `MONOBANK_API_BASE_URL` | `https://api.monobank.ua` | Acquiring API base URL |
| `MONOBANK_REDIRECT_URL` | — | Where monobank sends the buyer after payment |
| `MONOBANK_WEBHOOK_URL` | — | Public URL of `POST /api/v1/payments/monobank/webhook` |
| `MONOBANK_PUBLIC_KEY` | _(optional)_ | Raw PEM for webhook `X-Sign` verification; when unset, the key is loaded from `/api/merchant/pubkey` and cached |

### Test cards and local webhooks

In the test environment any card number, expiry and CVV are accepted if the card number passes the **Luhn** check; no money is charged. Apple Pay / Google Pay are not shown with a test token. See the [monobank testing guide](https://monobank.ua/api-docs/acquiring/dev/test/docs--testing).

The webhook must be reachable from the internet. For local development expose the API with a tunnel, for example:

```bash
# ngrok
ngrok http 3000

# cloudflared
cloudflared tunnel --url http://localhost:3000
```

Then set `MONOBANK_WEBHOOK_URL` to `https://<tunnel-host>/api/v1/payments/monobank/webhook`. Specs always stub monobank (FakeClient / WebMock); CI never calls the real API.

---

## Security Best Practices

* Never commit sensitive information (passwords, API keys, secret tokens) to the Git repository.
* Use `.env` files for local environment variables and ensure `.env` is listed in `.gitignore`.
* For production secrets, rely on secure secret management systems or Rails encrypted credentials (`config/credentials.yml.enc`).
* Rotate passwords and keys regularly, especially if they are accidentally exposed.

## CORS

`FRONTEND_ORIGINS` is a comma-separated allowlist of browser origins. Include the scheme and port when needed, for example:

```bash
FRONTEND_ORIGINS=https://app.example.com,https://admin.example.com
```

In development and test, when the variable is omitted, the default allows `localhost`, `127.0.0.1` and `0.0.0.0` on port `PORT` (default 3000: the API and Swagger UI) and on 5173 (the frontend). Production requires `FRONTEND_ORIGINS`; wildcard origins are not supported.

---

## Rails Encrypted Credentials

Rails provides a built-in mechanism for managing secrets:

```bash
# Edit credentials (opens in your default editor)
rails credentials:edit

# Set the master key for production
export RAILS_MASTER_KEY=your_master_key_here
```
