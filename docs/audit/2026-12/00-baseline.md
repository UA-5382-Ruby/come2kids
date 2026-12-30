# Phase 0: Baseline

Audited `main` at `3c82f2404cfe648ea537fb0df3417ee370f47631`. Earlier audit: branch `docs/project-audit` at `457f8bf8cb47658477e61f6d46fdd4af83ad50a1`.

Everything here is **Code reading**, supported by CI logs where stated. No project command was run by the auditor.

## Code findings

| ID | Earlier finding | Status | Evidence on `main` | Tracked as |
| --- | --- | --- | --- | --- |
| C-1 | Q&A embeds the full user profile | Still open | `question_blueprint.rb:9`, `answer_blueprint.rb:9`, `user_blueprint.rb:7-8` | SEC-1 |
| H-1 | Sidekiq Web mounted unconditionally | Still open | `config/routes.rb:16-28`: open when credentials are unset | SEC-3 |
| H-2 | Destructive seeds run by the entrypoint | Still open | `bin/docker-entrypoint:4-6`, `db/seeds.rb:8-22` | SEC-2 |
| H-3 | Env defaults and JWT secret fallback | Still open | `jwt_service.rb:8-9`; Compose does not pass `JWT_SECRET` | SEC-4 |
| H-4 | `VALIDATION_ERROR` constant in Q&A create services | Fixed | `questions/create_service.rb:30`, `answers/create_service.rb:32` use `VALIDATION_FAILED` | - |
| H-5 | Unscoped `Event.find` / `Organization.find` | Still open | `questions_controller.rb:63-71`, review controllers `:10,22` | SEC-7 |
| H-6 | `user.avatar.url` in the blueprint | Fixed | `application_controller.rb:4` sets the URL context; `questions_and_answers_spec.rb:30` covers it and CI passes | - |
| H-7 | Docker image Ruby version and packages | Partially fixed | `libffi-dev` added (`Dockerfile:41`); `Dockerfile:17` still says 4.0.7 | OPS-3 |
| M-1 | Bad parameters give 500 on public organizations | Still open | `public/organizations_controller.rb:60,64,82-88` | RAILS-4 |
| M-2 | Password reset burns token, no session revocation | Still open | `reset_password.rb:16,21,30-32` | SEC-5 |
| M-3 | Rate limit only on login | Still open | `auth_controller.rb:6-10` | SEC-6 |
| M-4 | Production hardening; uploads not persisted | Still open | No `/rails/storage` volume; no `force_ssl` seen | SEC-8, OPS-2 |
| M-5 | Several error formats | Still open | `users_controller.rb:25-26`, `reset_passwords_controller.rb:17-27` | RAILS-1 |
| M-6 | Public organizations `total`, `ILIKE`, locale copy | Still open | `public/organizations_controller.rb:28,58-61,64` | RAILS-4, RAILS-3 |
| M-7 | Swagger not in CI; routes undocumented | Still open | `rails-ci.yml` has no Swagger step | QA-3 |
| M-8 | `bin/ci` runs Minitest | Still open | `config/ci.rb:12-13` | QA-4 |
| M-9 | Irreversible and data-changing migrations | Still open | `api/db/migrate/20261031090232_drop_token_tables.rb:5-6`, `20261101163808_fix_role_ids_to_constants.rb:9-31` | DOM-19 |
| M-10 | Authorization code smells | Still open | `organization_policy.rb:50-55`, `questions_controller.rb:7` | RAILS-8 |
| M-11 | Missing failure-path tests | Partially fixed | Several new specs; gaps remain | QA-1, QA-2 |
| M-12 | Order flow stops before payment | Obsolete | Monobank payments now exist | DOM-1 to DOM-6 |
| M-13 | Stale issues, missing community files | Still open | No `CONTRIBUTING.md` or issue templates; issues not re-checked | OPS-9 |
| L-1 | Commit and PR hygiene | Partially fixed | `.husky/commit-msg` and `web/commitlint.config.js` exist; history not checked | - |
| L-2 | Unused gems | Still open | `Gemfile:53,89,105,107`; usage not searched again | RAILS-7 |
| L-3 | Dead or stray code | Still open | `api/errors/api_error.rb`, `api/docker-compose.yml`, `user_serializer.rb` | RAILS-7 |
| L-4 | Localization inconsistencies | Still open | `company_member.rb:11` | RAILS-13 |
| L-5 | Schema nits | Still open | No FK on `order_items.ticket_type_id` (`schema.rb:491-493`) | DOM-17 |
| L-6 | Small security and API points | Partially fixed | Another user's idempotency key is now rejected (`order_creation_service.rb:47-48`); actions still pinned by tag | DOM-17, OPS-8 |

**Result for C, H, M and L (27):** 2 Fixed, 20 Still open, 4 Partially fixed, 1 Obsolete.

## Ideas

| ID | Earlier finding | Status | Evidence |
| --- | --- | --- | --- |
| I-1 | CI had no `paths:` filter | Fixed | `.github/workflows/rails-ci.yml:3-9` |
| I-2 | Actions pinned by major tag | Still open | `rails-ci.yml:28` (OPS-8) |

## Documentation findings

| ID | Earlier finding | Status | Evidence |
| --- | --- | --- | --- |
| D-1 | Broken links in docs index | Still open | `docs/README.md:10-22` |
| D-2 | Ruby 3.3.0 in guides | Still open | `README.md:28-42`, `docs/SETUP.md:14-23` |
| D-3 | `gem install rails` | Still open | `README.md:46`, `docs/SETUP.md:35` |
| D-4 | PostgreSQL 18 path | Still open | `README.md:56`, `docs/SETUP.md:48` |
| D-5 | `db:setup` before copying env file | Still open | `README.md:107,113` |
| D-6 | Seeds described as safe to repeat | Still open | `docs/DATABASE.md:148` |
| D-7 | Demo passwords in docs | Still open | `docs/DATABASE.md:150-153` |
| D-8 | `email_tokens` "will be introduced" | Still open | `docs/DATABASE.md:35` |
| D-9 | Wrong avatar helper and scope | Still open | `docs/DATABASE.md:166-167` |
| D-10 | Local storage described as development only | Still open | `docs/DATABASE.md:162` (OPS-2) |
| D-11 | ERD is only an external link | Still open | `docs/DATABASE.md:178` |
| D-12 | API described as a skeleton | Still open | `docs/API.md:15` |
| D-13 | `data` envelope not used everywhere | Still open | `docs/API.md:97`; `events_controller.rb:42` |
| D-14 | "Same error shape" claim | Still open | `docs/API.md:21` (RAILS-1) |
| D-15 | Incomplete error code list | Still open | `docs/API.md` error table (RAILS-1) |
| D-16 | `Minor` money suffix not applied | Still open | `docs/API.md:99`; `ticket_type_blueprint.rb` uses `price` |
| D-17 | Two pagination styles | Still open | `public/organizations_controller.rb` (RAILS-4) |
| D-18 | Swagger wording and missing CI step | Still open | `README.md:7` (QA-3) |
| D-19 | Hidden organizations still expose Q&A | Still open | SEC-7 |
| D-20 | Transitions doc says endpoints are not there | Still open | `docs/event-status-transitions.md:9-10` |
| D-21 | Many variables undocumented | Partially fixed | Monobank and JWT added; `JWT_APPEAL_TTL`, `FRONTEND_URL` and others not found |
| D-22 | Sidekiq credentials "optional" | Still open | `docs/ENV_VARS.md:68` (SEC-3) |
| D-23 | `JWT_SECRET` fallback documented as default | Still open | `docs/ENV_VARS.md:89` (SEC-4) |
| D-24 | Variables missing from env templates | Still open | No `FRONTEND_URL` or `MODERATOR_PASSWORD` in `.env.example` or `api/.env.example` |
| D-25 | Requirements describe refresh tokens | Still open | Requirements `:28,84,323-324` |
| D-26 | Payments described but missing | Fixed | Payments are implemented |
| D-27 | Ownership transfer described but missing | Fixed | Implemented in `routes.rb` |
| D-28 | Organization paths differ | Partially fixed | `organizations/:id` exists; the list is `public/organizations` |
| D-29 | Activity log path differs | Fixed | `moderation/activity-logs` exists |
| D-30 | Data model differs | Partially fixed | Payment and transfer tables now exist |
| D-31 | Requirements do not link the status document | Still open | No link found |
| D-32 | README mentions only RuboCop in CI | Still open | `README.md:150` |
| D-33 | Branch naming not enforced | Still open | OPS-10 |
| D-34 | Node.js listed for a placeholder frontend | Obsolete | `web/` is now a real application |

## Totals for all 63 earlier findings

6 Fixed, 48 Still open, 7 Partially fixed, 2 Obsolete.

## Code added since the earlier audit

Payments, ownership transfers and the `web/` application (only a placeholder before) are the main new areas. See [phase 2](02-domain.md) and [phase 5](05-frontend.md).

