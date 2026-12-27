# Environment Setup Guide

This document provides a comprehensive, step-by-step guide to setting up the local development environment for the **Come2Kids** project.

---

### 1. Install Ruby

We highly recommend using a Ruby version manager such as **RVM** or **ASDF** to ensure consistency across the team.

* **Option A: Using RVM**
```bash
\curl -sSL https://get.rvm.io | bash -s stable
rvm install 3.3.0
rvm use 3.3.0 --default
```


* **Option B: Using ASDF**
```bash
asdf plugin add ruby
asdf install ruby 3.3.0
asdf global ruby 3.3.0
```



---

### 2. Install Rails

Install the latest stable version of Rails required for this project.

```bash
gem install rails
rails --version
```
---

### 3. Install PostgreSQL

PostgreSQL is the primary database for this project.

1. Download the installer from the official website: [postgresql.org/download](https://www.postgresql.org/download/)
2. Run the installer and keep the default settings.
3. **Remember the password** you set for the default `postgres` user.
4. Add the PostgreSQL binary directory to your system `PATH`:
* **Windows:** `C:\Program Files\PostgreSQL\18\bin`
* **macOS/Linux:** Usually added automatically by the installer.
---

### 4. Create the Development Database

Open your terminal and connect to PostgreSQL:

```bash
psql -U postgres
```

Inside the `psql` interactive prompt, execute the following commands to create the development database:

```sql
CREATE DATABASE come2kids_dev;
\q
```

---

### 5. Clone and Setup the Project

Once all prerequisites are met, clone the repository and initialize the application.

```bash
git clone https://github.com/YOUR_USERNAME/come2kids.git
cd come2kids/api
cp .env.example .env
bundle install
bin/rails db:setup
```

Start Redis (required for Sidekiq) and MongoDB locally, or use Docker Compose (section 6).

In one terminal start Sidekiq:

```bash
cd api
bundle exec sidekiq -C config/sidekiq.yml
# or: bin/jobs
```

In another terminal start the API:

```bash
cd api
bin/rails server
```

> **Note:** The application should now be running and accessible at [http://localhost:3000](http://localhost:3000).
> Sidekiq Web UI: [http://localhost:3000/sidekiq](http://localhost:3000/sidekiq) (set `SIDEKIQ_USERNAME` / `SIDEKIQ_PASSWORD` to protect it).

---

### 6. Docker Compose (recommended full stack)

Compose files + env templates (repo root):

- [`compose.yaml`](../compose.yaml) — production base (service topology only; values from env file)
- [`compose.override.yaml`](../compose.override.yaml) — local ports + Mailpit
- [`.env.example`](../.env.example) — local Compose defaults → copy to `.env`
- [`.env.production.example`](../.env.production.example) — production template → copy to `.env.production`

`api/.env.example` is for running Rails **without** Docker (localhost hosts). Root `.env*` is for Compose (service hostnames like `db`, `mongo`, `mailpit`).

From the repository root, **local development**:

```bash
cp .env.example .env
docker compose up -d --build
```

| Service | URL / port |
|---------|------------|
| Web (frontend) | http://localhost:8080 |
| API | http://localhost:3000 |
| Sidekiq Web | http://localhost:3000/sidekiq |
| Mailpit UI | http://localhost:8025 |
| Postgres | localhost:5432 |
| Redis | localhost:6379 |
| MongoDB | localhost:27017 |

**Production** (skip the override; use a real secrets file):

```bash
cp .env.production.example .env.production
# edit .env.production — replace every placeholder
docker compose -f compose.yaml --env-file .env.production up -d --build
```

`FRONTEND_ORIGINS` (CORS allowlist) is required: both templates set `RAILS_ENV=production`, and the API does not
start without it. The local value follows `WEB_PORT`. If your `.env` predates this variable, copy the line from
`.env.example`.

Solid Cache / Solid Cable reuse the primary Postgres database in Compose
(`POSTGRES_CACHE_DB` / `POSTGRES_CABLE_DB` point at `POSTGRES_DB`).

Emails in development are caught by Mailpit (SMTP `localhost:1025`). Failed jobs and failed emails are retried by Sidekiq and logged to MongoDB (`activity_logs`).

#### Frontend у Docker

Сервіс `web` ([`web/Dockerfile`](../web/Dockerfile)) збирає React/Vite-застосунок і віддає його через nginx (`nginxinc/nginx-unprivileged`: процес працює не від root і слухає `8080` всередині контейнера). Зовнішній порт задає `WEB_PORT` (за замовчуванням `8080`), інтерфейс — `WEB_BIND` (за замовчуванням `127.0.0.1`, тобто порт доступний лише з цієї машини; `compose.yaml`). `HEALTHCHECK` перевіряє `/`, тож `docker compose ps` показує реальний стан.

```bash
docker compose up -d --build web api
curl -I http://localhost:8080/            # 200, text/html
curl -I http://localhost:8080/org/events  # 200 (SPA-fallback, не 404)
curl http://localhost:8080/up             # відповідь api (health check)
```

[`web/nginx.conf`](../web/nginx.conf):

- `try_files $uri $uri/ /index.html` — SPA-fallback для глибоких посилань;
- `/assets/` — `Cache-Control: public, max-age=31536000, immutable`; `index.html` — `no-cache`;
- `/api/`, `/up` і `/rails/active_storage/` проксуються на `http://api:80`. Для `/rails/active_storage/` дозволені лише `GET`/`HEAD` (медіа віддаються відносними шляхами; direct uploads, disk PUT та решта `/rails/*` назовні не проксуються);
- `client_max_body_size 20m` для завантаження зображень, gzip увімкнено;
- `server_tokens off`; статичні відповіді мають `X-Content-Type-Options: nosniff` і `Referrer-Policy: strict-origin-when-cross-origin` ([`web/security-headers.conf`](../web/security-headers.conf)). `Content-Security-Policy` додамо, коли будуть відомі дозволені origins.

`VITE_API_BASE_URL` — build-аргумент (`ARG`), за замовчуванням порожній: застосунок викликає відносний `/api`, який проксує nginx. У dev-режимі (`npm run dev`) ті самі шляхи `/api`, `/up`, `/rails` проксуються Vite на `VITE_BACKEND_URL`.

##### Production

- Контейнер `web` говорить звичайним HTTP, тому HTTPS термінується перед ним (reverse proxy або load balancer).
- Сирий порт `WEB_PORT` не має бути доступний ззовні: лишайте `WEB_BIND=127.0.0.1`, якщо термінатор працює на тому ж хості. `WEB_BIND=0.0.0.0` — лише коли доступ до порту обмежено інакше (firewall, приватна мережа).
- nginx передає в API `X-Forwarded-Proto`, отриманий від термінатора (без нього — власну схему `http`). Цьому заголовку можна вірити, лише поки термінатор — єдиний шлях до сервісу; інакше клієнт може його підробити.

Ручна перевірка з живим API (не покрита CI):

- [ ] логін і логаут через `http(s)://<host>/`;
- [ ] завантаження зображення події;
- [ ] зображення з `/rails/active_storage/...` відкривається через проксі, редирект веде на правильні схему й хост.
