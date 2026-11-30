# come2kids — Review of the existing `docs/` folder

> Part of the audit — see [AUDIT_REPORT.md](AUDIT_REPORT.md) (code findings), [ACTION_PLAN.md](ACTION_PLAN.md) and
> [SUGGESTED_ISSUES.md](SUGGESTED_ISSUES.md). **No existing file in `docs/` was changed, moved or deleted.**
> Paths are relative to the repository root; "last change" dates come from `git log`.

## 1. Summary

The documentation has a lot of valuable content — especially `docs/API.md` (moderation, appeals, subscriptions) and the
requirements document — and the team clearly kept `API.md`, `ENV_VARS.md` and `SETUP.md` alive (12, 12 and 3 commits).
The problems are **navigation and drift**: the `docs/README.md` index links to four files that do not exist, the setup guides
still describe Ruby 3.3 and an empty project, the authentication model in the requirements (refresh tokens) no longer
matches the code, and there is no ER diagram source, no roles/permissions page for the *implemented* system, no changelog
and nothing that checks docs against the code. All 9 Markdown files are in English (no Ukrainian/English mixing),
which is consistent.

## 2. Inventory

| File | Lines | Last change | Purpose | Still relevant? |
| --- | ---: | --- | --- | --- |
| `docs/README.md` | 42 | 2026-11-19 | Index of the documentation | **Partly** — 4 of 5 links are broken, placeholder GitHub URL |
| `docs/API.md` | 279 | 2026-11-27 | API conventions, error codes, moderation/appeal/subscription endpoints, rswag how-to, CORS | **Yes, but incomplete** — good for EPIC-6/12, silent on auth, events, orders, tickets, reviews, Q&A |
| `docs/DATABASE.md` | 185 | 2026-11-08 | DB commands, permission model, seeds, Active Storage, ERD link | **Partly** — seed claim false, ERD is an external link, avatar/storage notes OK |
| `docs/ENV_VARS.md` | 122 | 2026-11-19 | Environment variables, `.env` templates, JWT, CORS | **Mostly** — about 40 variables used in code are not listed |
| `docs/SETUP.md` | 141 | 2026-11-09 | Local setup (Ruby, Rails, PostgreSQL, Docker Compose) | **Partly** — wrong Ruby version, generic "install latest Rails" |
| `docs/USER_STORIES.md` | 51 | 2026-10-26 | How to write user stories; one sample | **Template only** — not a list of stories; no updates since week 1 |
| `docs/come2kids-backend-backlog.md` | 964 | 2026-11-04 | Backlog by EPIC / user story / task with acceptance criteria | **Historical** — 215 of 218 checkboxes unchecked although most work is merged |
| `docs/Events & Ticketing Platform - Backend API and Database Technical Requirements.md` | 561 | 2026-10-27 | Original requirements (FR-*), permission matrix, endpoint overview, data model | **Reference** — valuable, but never updated; differs from the implementation (section 3) |
| `docs/event-status-transitions.md` | 14 | 2026-11-19 | Event statuses and allowed transitions | **Partly** — good concise table, mentions HTTP endpoints as "to come" that now exist |

Not present in `docs/`: images, PDFs, diagrams or OpenAPI files (`grep` for `.png|.svg|.pdf|mermaid|plantuml` and `![` finds nothing),
so there are no missing images and no outdated screenshots. Outside `docs/`: `README.md` (202 lines), `api/README.md`
(24 lines, the untouched Rails stub), `web/README.md` (2 lines).

## 3. Accuracy: docs vs. code

Each row cites the document **and** the code that contradicts it.

| # | Document (claim) | Code / config (reality) | Impact |
| --- | --- | --- | --- |
| D-1 | `docs/README.md:10,13,16,22` link to `EnvironmentSetup.md`, `EnvironmentVariables.md`, `Database.md`, `UserStories.md` | Files are `docs/SETUP.md`, `docs/ENV_VARS.md`, `docs/DATABASE.md`, `docs/USER_STORIES.md` (the root `README.md:180-184` links them correctly) | Index is unusable — 4 broken links |
| D-2 | `README.md:28-30`, `docs/SETUP.md:11-23` — install Ruby **3.3.0** | `api/.ruby-version` = 4.0.10; `api/Dockerfile:17` = 4.0.7; `.github/workflows/ci.yml` uses the `.ruby-version` file | New students install the wrong Ruby; `bundle install` fails |
| D-3 | `docs/SETUP.md:32-37`, `README.md:44-50` — `gem install rails` ("latest stable") | `api/Gemfile.lock` pins Rails 8.1.4.1; a global `rails` install is not needed (`bin/rails`) | Confusing; may install a different major version |
| D-4 | `README.md:56`, `docs/SETUP.md:48` — PostgreSQL **18** path, "any" installer | `compose.yaml:46` and CI use `postgres:17` | Version drift between docs, Compose and CI |
| D-5 | `README.md:98-110` — `rails db:setup` *before* copying `.env.example` | `api/config/database.yml:19-22` reads `DB_HOST`/`DB_USERNAME`/`DB_PASSWORD` from env | Steps in the wrong order on non-default DB passwords |
| D-6 | `docs/DATABASE.md:148` — "`rails db:seed` is idempotent (safe to run multiple times)" | `api/db/seeds.rb:7-16` runs `Event.delete_all`, `Organization.delete_all`, `User.where.not(...).delete_all` | **Data loss** if someone follows the doc on a populated DB (see AUDIT_REPORT H-2) |
| D-7 | `docs/DATABASE.md:150-153` — demo accounts incl. `owner@demo.com / Owner12345` | `api/db/seeds.rb:60,222,254` — correct, but also `Password123` (`:156`) for Faker users is undocumented; passwords in docs invite production misuse | Security hygiene |
| D-8 | `docs/DATABASE.md:35-37` — `email_tokens` "will be introduced with US-2.1"; no `refresh_tokens` | `api/db/schema.rb` has neither (tokens live in Redis: `app/services/tokens/*`) | Sentence is outdated: the table will never be introduced |
| D-9 | `docs/DATABASE.md:166-167` — "use `User.active.with_attached_avatar`" and `user.avatar_url` "to get the relative path" | `api/app/models/user.rb:33` defines `active`; no `with_attached_avatar` scope exists; `UserBlueprint` uses `user.avatar.url` (`api/app/serializers/api/user_blueprint.rb:10-12`), not `avatar_url` | Misleading; the serializer actually fails (AUDIT_REPORT H-6) |
| D-10 | `docs/DATABASE.md:162` — storage "local disk" described as dev-only | `api/config/environments/production.rb:24` also uses `:local`; no storage volume in `compose.yaml` | Uploads lost in production Compose (M-4) |
| D-11 | `docs/DATABASE.md:176-183` — ERD on dbdiagram.io | No ERD source in the repo; the external diagram **needs verification** (cannot be opened from the audit environment) and cannot show 2026-11 changes (`orders`, `tickets`, `questions`, `appeals` …) | ERD cannot be reviewed or versioned |
| D-12 | `docs/API.md:13-15` — "foundational API skeleton … business endpoints will be implemented in subsequent tasks" | `api/config/routes.rb` defines ~83 operations (auth, events, orders, tickets, reviews, Q&A, moderation …) | "Current Status" is two months out of date |
| D-13 | `docs/API.md:97` — "Controllers return serialized resources through the standard `data` envelope" | `api/app/controllers/api/v1/events_controller.rb:31` renders the blueprint without `data`; `public/organizations_controller.rb:17-23` returns `{organizations, meta}` | Contradiction for client developers |
| D-14 | `docs/API.md:19-22` — "same JSON shape for every endpoint" | Exceptions beyond the one documented: `api/app/controllers/api/v1/auth/reset_passwords_controller.rb:17-26`, `orders_controller.rb:45-51` (code `UNPROCESSABLE_ENTITY`) | Doc understates the exceptions |
| D-15 | `docs/API.md:39-62` — "error-code catalog" | `app/` uses 16 more codes not in the table: `ALREADY_MEMBER, ALREADY_OWNER, ATTENDANCE_REQUIRED, CANNOT_ADD_OWNER, CANNOT_REMOVE_OWNER, EVENT_NOT_ENDED, EVENT_SOLD_OUT, IDEMPOTENCY_CONFLICT, NOT_A_MEMBER, PARAMETER_MISSING, REVIEW_ALREADY_EXISTS, TICKET_REQUIRED, TOKEN_USED, UNPROCESSABLE_ENTITY, USER_NOT_FOUND, VALIDATION_ERROR` (the last one is undefined — `app/services/questions/create_service.rb:30`) | Clients cannot rely on the catalog |
| D-16 | `docs/API.md:99` — money is exposed as integer fields with the `Minor` suffix | `api/app/serializers/api/ticket_type_blueprint.rb:7` exposes `price` (integer column, `schema.rb:367`) without the suffix; only `order_blueprint.rb:8` uses `amountMinor` | Naming rule only partly applied |
| D-17 | `docs/API.md:73` — pagination `pageSize`/`totalCount` | `public/organizations_controller.rb:17-23` uses `limit`/`offset`/`meta.total` | Second pagination style |
| D-18 | `docs/API.md:210-219` — Swagger is generated by `rake rswag:specs:swaggerize` and "`api/swagger/` is git-ignored" | Correct, but `README.md:7` says the `api/` folder includes "generated Swagger documentation", CI never generates it (`.github/workflows/ci.yml`), and ~26 of 83 operations have no spec | README and API.md disagree; the contract is incomplete (M-7) |
| D-19 | `docs/API.md:199-204` — blocked/unapproved organizations and their events are hidden everywhere | `questions_controller.rb:54-62` serves Q&A of draft events and blocked orgs (H-5) | Documented rule not enforced for Q&A |
| D-20 | `docs/event-status-transitions.md:9-10` — moderator and cancel transitions are "`Events::Transition` only. HTTP stays in US-6.2 / US-5.5" | `api/config/routes.rb:60-84` has `POST /moderation/events/{id}/approve|reject`; `routes.rb:106` has `DELETE /organizations/{id}/events/{id}` (`Events::DeleteOrCancel`) | Doc says "not yet"; endpoints exist |
| D-21 | `docs/ENV_VARS.md:57-69` — "Key variables (see the templates for the full list)" | Code reads more than 40 variables; **not documented in any doc**: `JWT_APPEAL_TTL`, `FRONTEND_URL`, `APP_HOST`, `APP_PROTOCOL`, `MAILER_DEFAULT_HOST/PORT`, `MAIL_DOMAIN`, `SMTP_ADDRESS/PORT/USER_NAME/PASSWORD/DOMAIN/AUTHENTICATION/ENABLE_STARTTLS_AUTO`, `RAILS_MAX_THREADS`, `WEB_CONCURRENCY`, `SIDEKIQ_CONCURRENCY`, `EVENT_MEDIA_MAX_BYTE_SIZE`, `EVENT_MEDIA_MAX_GALLERY_IMAGES`, `MODERATOR_PASSWORD`, `ACTIVE_RECORD_ENCRYPTION_*`, `CLOUDFLARE_R2_*`, `RAILS_LOG_LEVEL`, `POSTGRES_*`, `API_DATABASE_PASSWORD` (found with `grep ENV api/app api/config api/db/seeds.rb`) | Hidden configuration |
| D-22 | `docs/ENV_VARS.md:67` — `SIDEKIQ_USERNAME/PASSWORD` "optional locally" | `api/config/routes.rb:16-28` — when unset the dashboard is *unprotected in every environment* | Doc normalises an unsafe default (H-1) |
| D-23 | `docs/ENV_VARS.md:87` — `JWT_SECRET` default = `secret_key_base` "Set a long random value in production" | `.env.example:9-11` ships a predictable `SECRET_KEY_BASE`; nothing enforces `JWT_SECRET` (`jwt_service.rb:8-9`) | Combines into a forgeable-token risk (H-3) |
| D-24 | Env templates: used in code but missing from **every** `.env*.example`: `FRONTEND_URL, MODERATOR_PASSWORD, SMTP_USER, CLOUDFLARE_R2_*, PORT` | e.g. `api/config/initializers/frontend_url.rb:3` reads `FRONTEND_URL` (used for the unsubscribe link) (`docs/API.md:193` documents the link, not the variable) | Features silently misconfigured |
| D-25 | Requirements `…Technical Requirements.md:28,84,324-325` — JWT **access + refresh** tokens, `POST /auth/refresh`, `POST /auth/logout`, `RefreshToken` entity (`:436`) | `api/config/routes.rb:34-41` has neither endpoint; migrations `…drop_refresh_tokens` and `docs/DATABASE.md:36-37` confirm refresh tokens were removed; `docs/ENV_VARS.md:85-89` only documents the access token | Biggest conceptual drift; users re-login every 15 minutes |
| D-26 | Requirements `:182-203, :352, :447` — monobank payments, `Payment` entity, webhook | No `payments` table in `api/db/schema.rb`, no payment route, no `monobank` references in `api/app` | Feature not implemented — docs read as if it was |
| D-27 | Requirements `:383-385` (ownership-transfer endpoints), `OwnershipTransfer` entity (`:459`) | No `ownership_transfers` table, no route | Not implemented |
| D-28 | Requirements `:377` — `GET /organizations`, `GET /organizations/{id}` | Public routes are `GET /api/v1/public/organizations` (`routes.rb:42-44`); `resources :organizations` only has `create update` (`routes.rb:103`) | Different path |
| D-29 | Requirements `:418` (`GET /moderation/activity-logs`) | Route is `GET /api/v1/moderation/logs` (`routes.rb:99`) | Different path |
| D-30 | Requirements `:436-459` data model lists `EmailToken`, `RefreshToken`, `OrganizationManager`, `EventImage`, `Payment`, `OwnershipTransfer` | `api/db/schema.rb` has `company_members` + `roles`, `event_media`, Active Storage tables; the other four do not exist | ERD in the requirements ≠ schema |
| D-31 | Requirements `:261-293` (statuses `Pending`, `Failed`, creation-time `Cancelled`) | `api/app/models/event.rb:4` `STATUSES = draft under_review published rejected cancelled cancelled_by_organizer`; `docs/event-status-transitions.md:3` explains the deviation — **good**, but the requirements document does not link to it | Reader of the requirements gets the old picture |
| D-32 | `README.md:143-146` — CI "automatically runs Rubocop" | `.github/workflows/ci.yml` also runs Brakeman, bundler-audit and the RSpec suite | README undersells (and does not tell students that tests must pass) |
| D-33 | `README.md:150-160` — branches must be `issue-<n>/short-description` | Not enforced by tooling; this audit branch is `docs/project-audit` by request | Convention only on paper (see AUDIT_REPORT L-1) |
| D-34 | `README.md:66-73` — Node.js + npm are prerequisites | `web/README.md` — frontend is a placeholder; `api/` has no JS build | Unneeded prerequisite |

Not verified (**needs verification**): external links (dbdiagram.io ERD, monobank docs, rvm/asdf installers) — the audit environment is not
a place to open them; the `docker compose up` instructions in `docs/SETUP.md:103-139` were compared with `compose.yaml` and
`.env.example` but the full stack was not started.

## 4. Completeness

| Topic | Covered? | Where / comment |
| --- | :-: | --- |
| Architecture overview (layers, services, Redis/Mongo/Sidekiq roles) | ❌ | Only hints in `README.md:75-82` and `docs/API.md` |
| ER diagram | ⚠️ | External dbdiagram.io link only (`docs/DATABASE.md:178`); no source file, outdated |
| API usage guide (auth → request → paginate → errors) | ⚠️ | `docs/API.md` conventions are good; no walkthrough, no curl examples |
| Authentication flow (register → confirm → login → JWT → appeal token → reset) | ❌ | Only the variables in `docs/ENV_VARS.md:83-89`; flow exists only in code/specs |
| Roles and permissions of the *implemented* system | ⚠️ | Requirements matrix (`…Requirements.md:52-75`) and `docs/DATABASE.md:13-37`; no mapping to Pundit policies |
| Deployment (compose production, Kamal, TLS, backups, storage) | ⚠️ | `docs/SETUP.md:130-136` — compose commands only; `api/config/deploy.yml` is the scaffold |
| Local setup | ✅ | `docs/SETUP.md` (needs corrections D-2…D-5) |
| Testing guide (how to run RSpec, coverage, rswag conventions) | ⚠️ | rswag conventions in `docs/API.md:225-262`; **no** instruction for `bundle exec rspec`, DB prep, coverage, factories |
| Contribution workflow (CONTRIBUTING, commit style) | ⚠️ | Branch + PR steps in `README.md:150-172` and `docs/README.md:35-42`; no `CONTRIBUTING.md`, no issue templates |
| Changelog / release notes | ❌ | None |
| ADRs (why Mongo for logs, why no refresh tokens, why Dry::Monads) | ❌ | None — the "no refresh tokens" decision is only visible as migrations |
| Security policy (`SECURITY.md`) | ❌ | None |
| Runbook (Sidekiq, failed e-mails, Mongo logs) | ❌ | `docs/SETUP.md:141` has one paragraph |

## 5. Duplication and conflicts

| Information | Where it is repeated | Problem |
| --- | --- | --- |
| Environment setup | `README.md:13-120` and `docs/SETUP.md` (same text, same errors) | Two copies, both outdated (Ruby 3.3.0) — fix one, link the other |
| Env vars / `.env` templates | `docs/ENV_VARS.md`, `docs/SETUP.md:105-112`, three `.env*.example` files | Template files are the source of truth; docs partly copy them |
| CORS | `docs/API.md:266-270` and `docs/ENV_VARS.md:100-108` | Duplicated text, currently identical |
| Endpoints | `docs/API.md`, requirements §5.2, Swagger (rswag specs), `routes.rb` | Four sources, none authoritative; only Swagger can be generated |
| Event statuses | requirements §4, `docs/event-status-transitions.md`, `Event::STATUSES` | Intentional deviation documented only in one place (D-31) |
| Data model | requirements §6, `docs/DATABASE.md`, dbdiagram, `schema.rb` | Four sources; only `schema.rb` is real |
| Backlog | `docs/come2kids-backend-backlog.md` and GitHub Issues (31 open) | Both stale in different ways |
| Contradictions | Seeds "idempotent" vs `delete_all` (D-6); `data` envelope vs `events#show` (D-13); refresh tokens (D-25) | See section 3 |
| Stray stub | `api/README.md` is the Rails template text | Dead file; link to the root README or `docs/` |

## 6. Structure and navigation

- **No consistent naming:** `API.md`, `DATABASE.md` (UPPER), `event-status-transitions.md`, `come2kids-backend-backlog.md` (kebab), and
  `Events & Ticketing Platform - Backend API and Database Technical Requirements.md` (spaces and `&`, 87 characters) — the last one
  needs URL-encoding in links and breaks some shells/scripts.
- **Index:** `docs/README.md` exists but is broken (D-1) and does not list `event-status-transitions.md`, the backlog or the requirements.
- **Root `README.md`** lists only 5 docs (`README.md:180-184`), also missing the three newest.
- **Broken internal links:** 4 (all in `docs/README.md`). A script check of every relative link in `docs/*.md`, `README.md` and `web/README.md`
  found no others. **Placeholders:** `https://github.com/YOUR_USERNAME/come2kids/issues` (`docs/README.md:31`) and
  `git clone https://github.com/YOUR_USERNAME/come2kids.git` (`docs/SETUP.md:74`, `README.md:90`) — replace with `UA-5382-Ruby/come2kids`.
- **Images:** none; therefore no missing images (also no diagrams at all).

## 7. Quality

- **Language:** English everywhere in docs (good, consistent). The code mixes Ukrainian strings and comments (AUDIT_REPORT L-4); decide that
  user-visible text lives in locale files and everything else is English.
- **Clarity/formatting:** generally good; `docs/API.md` is clear but long — the Moderation table cells are paragraphs (e.g. `docs/API.md:134-135`),
  better as sub-sections. README mixes indented code blocks and fenced blocks; `docs/SETUP.md` has uneven spacing (lines 17-27, 38). No trailing
  newline at the end of `docs/API.md` (the last line is `rails server`).
- **Typos/wording:** `docs/SETUP.md:32` "latest stable version of Rails required for this project" — which version is not stated; ticket references such as
  `T-1.5.4`, `US-2.5`, `EPIC-6` appear without a link to where they are defined (`docs/DATABASE.md:15,158`, `docs/API.md:103,115,171`).
- **Diagrams:** the only diagram is an external ERD without an editable source in the repository (D-11).
- **Screenshots:** none.

## 8. Maintainability

- Nothing keeps the docs in sync with the code: no docs CI, no link checker, no generated reference, no "last updated" lines, no owners.
- `docs/API.md` hand-maintains endpoint tables that duplicate the rswag specs and `routes.rb` — the main source of drift (D-12…D-17).
- Suggestions (cheap first):
  1. Commit `api/swagger/v1/swagger.yaml` and fail CI when it is stale (AUDIT_REPORT M-7); make `docs/api/` link to it.
  2. Add a link checker (e.g. `lychee`) and `markdownlint` as a small GitHub Actions job triggered on `docs/**`.
  3. Add a PR-template checkbox: "Docs updated (API.md / ENV_VARS.md) if behaviour or env vars changed".
  4. Generate the ERD from `schema.rb` (e.g. `rails-erd` or `mermerd`) or write it in Mermaid inside Markdown so it is reviewable in PRs.
  5. Add `CODEOWNERS` for `docs/` and a "Last reviewed: YYYY-MM-DD" line to each guide.
  6. Move the backlog to GitHub Projects/Issues (single source of truth) or tick the boxes (the file has 3 checked of 218).

## 9. Missing documents (recommended)

`docs/architecture.md`, `docs/data-model.md` (+ ERD source), `docs/authentication.md`, `docs/roles-and-permissions.md`, `docs/deployment.md`,
`docs/testing.md`, `docs/contributing.md` (or root `CONTRIBUTING.md`), `CHANGELOG.md`, `docs/adr/*.md`, `SECURITY.md`, `docs/runbook.md`.

## 10. Proposed target structure

Nothing is moved by this PR; this is a proposal for the team. Existing files keep their content, only their location/name changes.

```text
docs/
├── README.md                      # index, one line per document, "last reviewed" date   (fix broken links first)
├── getting-started/
│   ├── local-setup.md             # ← SETUP.md (+ Ruby from .ruby-version, Docker option)
│   ├── environment-variables.md   # ← ENV_VARS.md (complete table generated/checked against .env.example)
│   └── testing.md                 # NEW: rspec, factories, coverage, rswag conventions (from API.md §"Writing request specs")
├── architecture/
│   ├── overview.md                # NEW: layers, services, Redis/Sidekiq/Mongo, request lifecycle
│   ├── data-model.md              # ← DATABASE.md (+ ERD)
│   ├── erd.mmd                    # NEW: editable Mermaid/rails-erd source
│   ├── authentication.md          # NEW: JWT, appeal tokens, password reset, rate limits
│   ├── roles-and-permissions.md   # NEW: matrix ↔ Pundit policies
│   ├── event-status-transitions.md# ← event-status-transitions.md
│   └── adr/
│       └── 0001-no-refresh-tokens.md
├── api/
│   ├── conventions.md             # ← API.md (errors, pagination, envelope, CORS)
│   ├── guides.md                  # ← API.md (moderation, appeals, subscriptions sections)
│   └── swagger.yaml               # generated by rswag, checked in CI
├── operations/
│   ├── deployment.md              # compose production, TLS, storage, backups
│   └── runbook.md                 # Sidekiq, failed mails, Mongo logs
├── product/
│   ├── requirements.md            # ← "Events & Ticketing Platform - … Requirements.md" (shorter, URL-safe name)
│   ├── user-stories.md            # ← USER_STORIES.md
│   └── backlog.md                 # ← come2kids-backend-backlog.md (or retire in favour of GitHub Projects)
├── audit/                         # this audit (can be archived after the action plan is done)
└── CHANGELOG.md                   # or at the repository root
```

Root-level companions: `CONTRIBUTING.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`, `.github/CODEOWNERS`, and a trimmed root `README.md`
that links to `docs/getting-started/local-setup.md` instead of duplicating it.
