# Phase 6: Infrastructure and documentation

All findings are **Code reading** unless stated. **The Compose stack was not started** and no image was built (cloning was not permitted), so there is no list of failing setup steps.

## Findings

| ID | Severity | Evidence | Location | Risk | Recommended fix | Effort |
| --- | --- | --- | --- | --- | --- | --- |
| OPS-1 | Major | Code reading | `compose.yaml:13-44`; `api/app/services/order_creation_service.rb:13`; `api/app/services/payments/monobank/client.rb:17` | Payment variables are not passed. The client is built when the order service is created, so a missing `MONOBANK_TOKEN` can make **every order, even free ones,** fail | Pass all required variables, document them, and create the client only when an invoice is needed | S |
| OPS-2 | Major | Code reading | `compose.yaml:128-131` | No volume for `/rails/storage`: uploads are lost when containers are recreated | Add a volume shared by API and Sidekiq, or use object storage | S |
| OPS-3 | Major | Code reading | `api/Dockerfile:17`; `README.md:28,40-42`; `docs/SETUP.md:22-23` | Three Ruby versions: `.ruby-version` 4.0.10, Dockerfile 4.0.7, documents 3.3.0 | Use 4.0.10 everywhere and check it in CI | S |
| OPS-4 | Minor | Code reading | `compose.yaml:87-126`; `api/Dockerfile:1` | No healthcheck for API or Sidekiq | Add healthchecks using the health endpoint and a process check | S |
| OPS-5 | Minor | Code reading | `api/docker-compose.yml:1` | A second Compose file can confuse setup | Remove it | S |
| OPS-6 | Minor | Code reading | `.github/workflows/rails-ci.yml:101-104`; `react-ci.yml:12-17` | No Docker build in CI; the MongoDB service has no healthcheck; web CI has no `permissions` or timeouts | Add a build job and these settings | S |
| OPS-7 | Minor | Code reading | `api/Dockerfile:33` | Test gems stay in the production image | Exclude `development:test` | S |
| OPS-8 | Minor | Code reading | `.github/workflows/rails-ci.yml:28` | Actions are pinned by tag, not commit | Pin by SHA; Dependabot can update them | S |
| OPS-9 | Minor | Code reading | `.github/pull_request_template.md:1` | No contributing guide or issue templates | Add them | S |
| OPS-10 | Minor | GitHub API query | `README.md:150-172` | Of the last 60 merged pull requests, 28 have no approving review, 18 add more than 1000 lines, and only 5 follow the `issue-<n>/` branch rule | Protect `main`, require one approval and keep pull requests small | S |
| OPS-11 | Minor | Code reading | `docs/README.md:10-22`; `docs/SETUP.md:14-23`; `docs/API.md:15`; `docs/DATABASE.md:148` | Documents have broken links and outdated or wrong statements, including a seed command described as safe to repeat ([baseline D items](00-baseline.md)) | Fix the links and the dangerous seed statement first | M |
| OPS-12 | Minor | GitHub API query | `docs/USER_STORIES.md:15` | The document asks for a `user-story` label that does not exist and holds only one example. Implemented work is still open as issues (for example #175 to #179, #59, #60), as is a task for the removed refresh tokens (#58), so the backlog does not show the real state | Close or update finished issues and describe the labels really used | S |
| OPS-13 | Minor | Code reading | `api/config/application.rb:41`; `api/config/environments/production.rb:73`; `api/app/models/event_media.rb:8-9` | `docs/ENV_VARS.md` omits variables the code reads (table below), so a deployment can miss settings | Document each variable and whether it is required | S |

Commit messages are good: 59 of the last 100 commits follow Conventional Commits, and 42 of those 100 are merge commits.

## Environment variables

Names read by Ruby files in `api/app`, `config`, `lib` and `db`, compared with `compose.yaml` and `docs/ENV_VARS.md`. Settings read by YAML files were not included.

| Variables | In Compose | In `ENV_VARS.md` |
| --- | --- | --- |
| `JWT_SECRET`, `JWT_ISSUER`, `JWT_ACCESS_TTL` | No | Yes |
| `MONOBANK_TOKEN`, `_PUBLIC_KEY`, `_API_BASE_URL`, `_REDIRECT_URL`, `_WEBHOOK_URL` | No | Yes |
| `JWT_APPEAL_TTL`, `FRONTEND_URL`, `MODERATOR_PASSWORD`, `EVENT_MEDIA_*`, `JSON_LOGS` | No | No |
| `ACTIVE_RECORD_ENCRYPTION_*` (3), `APP_HOST`, `APP_PROTOCOL`, `SMTP_*`, `RAILS_LOG_LEVEL` | Yes (except `SMTP_USER`) | No |

`FRONTEND_URL` defaults to `http://localhost:5173` (`api/config/initializers/frontend_url.rb:3`), so links in e-mails sent from Compose point to the reader's own computer. The root `.env.example` has no `MONOBANK_*` entries.

## Not assessed

- Setup by following `docs/SETUP.md`.
- Acceptance criteria of each user story issue against the code.
- `deploy.yml` and `database.yml` (reading them was not permitted).

## Good solutions

- The web image is multi-stage, runs unprivileged and has a healthcheck; nginx sets security headers.
- CI runs linting, security scans and tests.
- `.coderabbit.yaml` gives detailed review instructions for the API, specs, web and documents.
- Dependabot, Husky hooks, a pull request template and a Copilot setup workflow are present.

