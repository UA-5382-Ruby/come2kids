# come2kids — Audit summary (Ruby + DevOps)

> Condensed, table-style view of the audit in PR #169. Details, code samples and reproduction notes live in
> [audit/AUDIT_REPORT.md](audit/AUDIT_REPORT.md); the docs review is in [audit/DOCS_REVIEW.md](audit/DOCS_REVIEW.md);
> the checklist is [audit/ACTION_PLAN.md](audit/ACTION_PLAN.md) and ready-to-paste issues are in
> [audit/SUGGESTED_ISSUES.md](audit/SUGGESTED_ISSUES.md). IDs below are the same as in `AUDIT_REPORT.md`.
> Paths are relative to the repository root.

## Facts that differ from the audit brief

The brief described the project from older documentation. Please keep these corrections in mind:

| Brief / docs say | Reality | Evidence |
| --- | --- | --- |
| Ruby 3.3.0, `.ruby-version` pinned to 3.3.0 | Ruby **4.0.10** (Rails 8.1) | `api/.ruby-version`; `docs/SETUP.md` still says 3.3 (DOCS_REVIEW D-1) |
| CI is "Rubocop only" | CI already has **lint, Brakeman, bundler-audit, RSpec** with Postgres 17 + Redis service containers, bundler and RuboCop caches, `concurrency` with cancel-in-progress and `permissions: contents: read` | `.github/workflows/ci.yml:1-110` |
| README says "gem install rails" and "optional MongoDB" | README/SETUP are outdated; MongoDB is a real compose service used for activity logs, and tests run without it | `compose.yaml` (`mongo` service), DOCS_REVIEW |
| rack-attack for rate limiting | Not used; Rails 8 `rate_limit` on login only (production cache store is `solid_cache`) | `api/app/controllers/api/v1/auth_controller.rb:6-10`, `api/config/environments/production.rb:49` |
| Dockerfile / `.dockerignore` / compose are missing | They exist; the Dockerfile was multi-stage and non-root but **did not build** (H-7) | `api/Dockerfile`, `api/.dockerignore`, `compose.yaml` |

## Executive summary

come2kids is a well-structured Rails 8 API: thin controllers, ~70 service objects, deny-by-default Pundit policies, strict
JWT and CORS settings, a constraint-rich schema and **848 green specs at 96 % coverage**. RuboCop, Brakeman and bundler-audit report
nothing. The remaining risks are second-level: a **public endpoint that leaks authors' personal data** (C-1), several
**fail-open production defaults** (Sidekiq dashboard, seeds, `.env.example`), and bugs that no negative test covered (blank question → 500).
On the DevOps side the pipeline is better than the brief assumed, but **the production image did not build** and Swagger is never produced
in CI. This PR fixes the low-risk items (H-4, H-6, H-7, compose/CI/Dependabot/SECURITY.md); everything that changes API behaviour is left as a recommendation.

| Area | Score | Why |
| --- | :-: | --- |
| Code | 7/10 | Clean layering and RuboCop-green; three error formats, duplicated locale/pagination code, dead policy methods (M-5, M-6, M-10) |
| Security | 6/10 | JWT (HS256 pinned, `exp`/`iss` verified), CORS and Pundit are solid; PII leak, open Sidekiq UI, weak `.env.example`, no TLS settings (C-1, H-1, H-3, M-4) |
| Tests | 8/10 | 848 examples, 96.21 % lines, shared authorization examples; ~50 service/policy files without their own specs, no branch coverage (M-11) |
| CI/CD | 7/10 (was 6) | Good base; this PR adds a Docker build, coverage and Swagger artifacts, Docker Dependabot. Still missing: Swagger freshness gate, required checks (M-7, M-8) |
| Docs | 4/10 | Valuable API/requirements docs, but broken index, outdated setup, no ERD source, stub `api/README.md` (DOCS_REVIEW) |

## What changed in this PR (low-risk)

| Commit | Change | Fixes |
| --- | --- | --- |
| `fix(api): return 422 …` | `Questions::CreateService` / `Answers::CreateService` use `Api::ErrorCodes::VALIDATION_FAILED`; `UserBlueprint#avatar_url` reuses `User#avatar_url`; 3 request specs (fail without the fix) | H-4, H-6 |
| `build(docker): …` | Dockerfile: `libffi-dev` (build) + `libffi8` (runtime); `RUBY_VERSION` 4.0.7 → 4.0.10 | H-7, part of M-8 |
| `build(compose): …` | `JWT_SECRET` passed to containers; `/up` healthcheck for `api`; `JWT_SECRET` in `.env.production.example` | part of H-3 |
| `ci: …` | Coverage artifact, Swagger generation + artifact, `docker_build` job; Dependabot for `docker` and `docker-compose` | part of M-7, DevOps |
| `docs: add SECURITY.md` | Private vulnerability reporting policy | M-13 |

**Verification:** `bundle exec rspec` → 848 examples, 0 failures (96.21 %); `bin/rubocop` → 0 offenses; `docker build api` → success (image 936 MB);
`bundle exec rake rswag:specs:swaggerize` → generates `swagger.yaml`. The three new specs were confirmed to fail on the old code.
The GitHub Actions workflow itself has **not** been executed (needs verification on the first CI run of this PR).

## Findings

| ID | Severity | Area | File:line | Problem | Why it matters | Recommended fix | Effort |
| --- | --- | --- | --- | --- | --- | --- | :-: |
| C-1 | Critical | Ruby | `api/app/serializers/api/question_blueprint.rb:9`, `answer_blueprint.rb:9`, `user_blueprint.rb:7-24` | Public Q&A embeds the full `UserBlueprint` (email, phone, birth date…) | Any anonymous visitor can harvest personal data of children's parents | Use a small `AuthorBlueprint` (`id`, `first_name`, initial) — **API change, team decision** | S |
| H-1 | High | Ruby/DevOps | `api/config/routes.rb:16-28` | `/sidekiq` is mounted even when Basic-Auth credentials are unset | Open job dashboard (retry/delete jobs, see payloads) | Mount only when credentials are present, or raise in production | S |
| H-2 | High | Ruby/DevOps | `api/db/seeds.rb:7-16,50,156,222,254`; `api/bin/docker-entrypoint:5` | Destructive seeds with known passwords; `db:prepare` seeds a fresh DB; dev/test gems (faker, rubocop, rspec, brakeman) ship in the production image (verified) | Data loss; guessable moderator password; larger attack surface | Split `seeds/reference.rb` / `seeds/demo.rb`, guard by `Rails.env`; then `BUNDLE_WITHOUT="development:test"` | S–M |
| H-3 | High | DevOps | `.env.example:9-11`; `api/app/services/jwt_service.rb:8-9` | Predictable `SECRET_KEY_BASE`, `RAILS_ENV=production` in the local template; JWT key silently falls back to `secret_key_base` | Copied template ⇒ forgeable JWTs. *Compose part fixed in this PR* | `raise` when `JWT_SECRET` is blank in production; fix the template | S |
| H-4 | High | Ruby | `api/app/services/questions/create_service.rb:30`, `answers/create_service.rb:32` | Undefined `ErrorCodes::VALIDATION_ERROR` | Client mistake becomes HTTP 500. **Fixed in this PR** | `VALIDATION_FAILED` + negative specs | S |
| H-5 | High | Ruby | `api/app/controllers/api/v1/questions_controller.rb:54-62`; `event_reviews_controller.rb:10,22`; `organization_reviews_controller.rb:10,22` | Unscoped `Event.find` / `Organization.find` | Draft events and blocked organizations are visible/answerable | Use `publicly_visible` scopes → 404 | S |
| H-6 | High | Ruby | `api/app/serializers/api/user_blueprint.rb:10-12` | `avatar.url` raises with the Disk service | One avatar breaks public `GET /questions` for everyone. **Fixed in this PR** | Reuse `User#avatar_url` | S |
| H-7 | High | DevOps | `api/Dockerfile:41`, `api/Gemfile:85` | `docker build` failed: `fiddle` needs libffi headers | The documented compose/production path did not work. **Fixed in this PR** | `libffi-dev` / `libffi8`; build the image in CI | S |
| M-1 | Medium | Ruby | `api/app/controllers/api/v1/public/organizations_controller.rb:67-73` | Negative/array/hash params reach the DB → 500 | Bad input should be 400, noisy error tracking | Validate with `Integer(…, exception: false)` / `params.permit` and `render_error 400` | S |
| M-2 | Medium | Ruby | `api/app/services/accounts/reset_password.rb:23,30-32` | Weak password burns the reset token; `revoke_refresh_tokens` is a log-only mock | Sessions survive a password reset | Validate before consuming the token; add a `token_version`/`jti` denylist | M |
| M-3 | Medium | Ruby | `api/app/controllers/api/v1/auth_controller.rb:6-10` | Rate limit only on login; register/manager lookup allow user enumeration | Account discovery, spam | `rate_limit` on register/forgot-password; generic responses | S |
| M-4 | Medium | DevOps | `api/config/environments/production.rb:24,27,30,84,90`; `compose.yaml` volumes | `force_ssl`/`hosts` commented out; Active Storage on local disk without a volume | No HTTPS redirect; uploads lost on redeploy | Enable behind the proxy; mount `/rails/storage` or use S3 | M |
| M-5 | Medium | Ruby | `api/app/controllers/concerns/error_handling.rb`; `users_controller.rb:18`; `auth/reset_passwords_controller.rb:17-26` | Three JSON error shapes | Front-end needs special cases | One `render_error` path | M |
| M-6 | Medium | Ruby | `api/app/controllers/api/v1/public/organizations_controller.rb:23,43,49` | Wrong `total` with `search`; unescaped `LIKE`; duplicated locale code | Incorrect pagination; wildcard injection (not SQLi) | `sanitize_sql_like`, count the filtered relation, share `LocaleHandling` | S |
| M-7 | Medium | DevOps | `.gitignore:133`; `.github/workflows/ci.yml:132` | Swagger git-ignored; 26 of 83 operations undocumented | No stable contract for ordering/Q&A. *CI artifact added in this PR* | Document missing operations; add a freshness check (see below) | M |
| M-8 | Medium | DevOps | `api/config/ci.rb:12-13`; `api/spec/spec_helper.rb:60-104`; `.gitignore:59` | `bin/ci` runs Minitest; random order commented out; `.rspec` ignored | `bin/ci` runs 0 tests. *Dockerfile ARG fixed here* | Point `ci.rb` at RSpec; commit `.rspec` | S |
| M-9 | Medium | Ruby | `api/db/migrate/20261101163808_fix_role_ids_to_constants.rb:9-32`; `20261031090232_drop_token_tables.rb:5-6` | Data changes in a schema migration; irreversible `down`/`drop_table` | Cannot roll back safely | Move data to a rake task; give `drop_table` its column block | S |
| M-10 | Medium | Ruby | `api/app/policies/organization_policy.rb:26-40`; `ticket_policy.rb:12-18` | N+1 `Role.find_by` per check; dead methods; nil-user assumptions | Hidden queries, latent `NoMethodError` | Reuse `ApplicationPolicy` helpers; delete dead code | S |
| M-11 | Medium | Ruby | `api/spec/services/` (missing files listed in the report) | ~50 service/policy files lack own specs | The failure branches are where H-4/H-6 hid | Start with `Questions::CreateService`, `Accounts::ResetPassword`, `Moderation::*` | M |
| M-12 | Medium | Ruby | `api/config/routes.rb` | No payment route though requirements describe monobank | **Needs verification** against the project scope | Confirm scope, open an epic | L |
| M-13 | Medium | DevOps | `.github/`; GitHub issues | No CONTRIBUTING/ISSUE_TEMPLATE/CODEOWNERS; 31 stale issues. *SECURITY.md added here* | Rules are tribal knowledge | Add the files; close finished issues | S |
| L-1…L-6 | Low | Both | see report | Commit hygiene, unused gems (`mailtrap`, `fiddle`, `active_storage_validations`…), dead code, UK/EN strings, schema nits (missing FK on `order_items.ticket_type_id`, CHECKs) | Maintainability | See `AUDIT_REPORT.md` L-1…L-6 | S |
| I-1 | Info | DevOps | `.github/workflows/ci.yml:3-5` | CI has no `paths:` filter, so docs-only PRs run the full suite | Wasted CI minutes | Optional. **Caveat:** if the jobs become *required* checks, a path filter blocks merging — use a gate job | S |
| M-14 | Medium | DevOps | `SECURITY.md:8` | GitHub *private vulnerability reporting* is **disabled** for the repository (`GET /repos/UA-5382-Ruby/come2kids/private-vulnerability-reporting` → `{"enabled":false}`) | `SECURITY.md` asks reporters to use a button that does not exist yet (a fallback is documented) | Maintainer: Settings → Code security → enable *Private vulnerability reporting*. Also enable secret scanning/push protection if available | S |
| I-2 | Info | DevOps | `.github/workflows/ci.yml` | Actions pinned by major tag (`@v7`, `@v6`, `@v1`) | Acceptable with Dependabot; SHA pinning is stricter | Pin third-party actions by SHA if the team wants | S |

### Items from the brief that I checked and did **not** change

- **Swagger freshness check:** `swagger/` is git-ignored by design, so a "fail when stale" diff check is not possible until the file is committed. Command: `cd api && bundle exec rake rswag:specs:swaggerize` (needs PostgreSQL; ~1 min). Recommended CI gate after un-ignoring the file: run the command, then `git diff --exit-code api/swagger/v1/swagger.yaml`.
- **Missing DB indexes:** every `*_id` foreign-key column has a leading index, and the polymorphic `target_id` columns are covered by composite `(target_type, target_id, …)` indexes (`api/db/schema.rb:73,338,358,244`); the open points are one missing FK and CHECK constraints (L-5). I did **not** add migrations: a new FK/CHECK can fail on existing data and needs a data check first. Composite indexes need `EXPLAIN` on real data (needs verification).
- **CODEOWNERS / branch protection:** I do not know the team's GitHub handles; a wrong CODEOWNERS file silently requests nobody. Suggested follow-up: issue #27 in `SUGGESTED_ISSUES.md` covers CONTRIBUTING and issue templates; add CODEOWNERS with the real handles (a file like `* @UA-5382-Ruby/<team>`). Branch protection is a repository setting and cannot be committed.
- **Structured JSON logs / error tracking (Sentry):** not present (`api/config/environments/production.rb` uses the default logger); `filter_parameters` already masks passwords, e-mail, tokens and secrets (`api/config/initializers/filter_parameter_logging.rb`), and production logs go to STDOUT as plain tagged text (`production.rb:37`). Adding a gem is a team decision.
- **rack-attack, matrix builds:** not needed; Rails 8 `rate_limit` is in use and there is a single Ruby/Postgres version.

## Top 10 action plan (quick wins first)

1. ✅ H-4 / H-6 / H-7 — done in this PR.
2. **C-1** — replace the author payload in Q&A with a minimal blueprint (S, needs a team decision because the JSON shape changes).
3. **H-1** — fail-closed Sidekiq mount (S).
4. **H-3** — `.env.example` (`RAILS_ENV=development`, placeholder secret) and `raise` on a blank `JWT_SECRET` in production (S).
5. **H-5** — `publicly_visible` scopes in Q&A and review controllers (S).
6. **H-2** — split seeds; then exclude the test group from the production image (S–M).
7. **M-1 / M-6** — parameter validation and the `total` bug on the public organizations list (S).
8. **M-7** — document orders/Q&A/reviews in rswag, un-ignore `swagger.yaml`, add the freshness gate (M).
9. **M-4** — HTTPS and persistent storage settings in production (M).
10. **Docs quick wins** — fix the 4 broken links in `docs/README.md` and the Ruby version in `docs/SETUP.md` (S).

## Suggested follow-up issues

The full, ready-to-paste list (30 issues with labels and bodies) is in [audit/SUGGESTED_ISSUES.md](audit/SUGGESTED_ISSUES.md). The ones that are **not**
covered by this PR's commits:

| Title | Labels |
| --- | --- |
| Stop exposing author contact data in public Q&A responses | `security`, `bug` |
| Fail closed when Sidekiq Web credentials are missing | `security`, `devops` |
| Split seeds into reference and demo data; guard destructive seeds | `bug`, `tech-debt` |
| Make `JWT_SECRET` mandatory in production and fix `.env.example` | `security`, `devops` |
| Scope Q&A and review endpoints to publicly visible targets | `bug`, `security` |
| Exclude test-group gems from the production image | `devops`, `tech-debt` |
| Add CODEOWNERS, CONTRIBUTING.md and issue templates | `docs`, `good first issue` |
| Commit `swagger.yaml` and fail CI when it is stale | `devops`, `docs` |
| Fix the 4 broken links and the Ruby version in `docs/` | `docs`, `good first issue` |
| Point `bin/ci` at RSpec and commit `.rspec` | `tech-debt`, `good first issue` |

## What the students did well

1. **Security basics done right:** JWT algorithm pinned on decode with `exp`/`iss` verification (`api/app/services/jwt_service.rb:3-30`), strict CORS that requires `FRONTEND_ORIGINS` at production boot (`api/config/initializers/cors.rb:13`), brute-force `rate_limit` on login.
2. **Authorization by design:** Pundit policies with shared "requires authentication" / "forbids access" examples (`api/spec/support/shared_examples/authorization.rb:17-50`) that assert both status and error `code`.
3. **Real database constraints:** check constraints, partial unique indexes, foreign keys, `citext` and a trigram index in `api/db/schema.rb`.
4. **Test culture:** 848 examples in ~35 s, 96 % coverage, random order passes, only 14 `rubocop:disable` comments.
5. **Quality gates in CI:** RuboCop with cache, Brakeman, bundler-audit, Postgres/Redis services, concurrency cancellation and `permissions: contents: read` (`.github/workflows/ci.yml`).
6. **Clean architecture:** thin controllers with ~70 service objects (`dry-monads` results, `api/config/initializers/dry_monads.rb`) and Blueprinter serializers under `api/app/services` and `api/app/serializers`.
7. **Container hygiene from day one:** multi-stage Dockerfile with a non-root `rails` user, jemalloc, `.dockerignore` for secrets and logs (`api/Dockerfile:72-74`, `api/.dockerignore`); compose with health-checked `db`/`redis`/`mongo`.
8. **Process:** Dependabot, a PR template, CodeRabbit config, 83 PRs with descriptions and a healthy spread of contributors.
9. **Documentation effort:** `docs/API.md` covers moderation, appeals and subscriptions in detail, and `docs/ENV_VARS.md` lists variables with defaults.
10. **Clean history:** a full-history secret scan found no real credentials.
