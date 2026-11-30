# come2kids — Technical Audit Report

> Audit of the Rails API in `api/` plus root-level CI/config files. The existing `docs/` folder is reviewed in
> [DOCS_REVIEW.md](DOCS_REVIEW.md). Prioritised to-do list: [ACTION_PLAN.md](ACTION_PLAN.md).
> Ready-to-paste issues: [SUGGESTED_ISSUES.md](SUGGESTED_ISSUES.md).
>
> **Update:** this PR also contains a few low-risk fixes (H-4, H-6, H-7, the compose part of H-3, the Dockerfile part of M-8,
> CI artifacts). Findings fixed here carry a **Status: fixed in this PR** line. The condensed, table-style summary is in
> [../AUDIT.md](../AUDIT.md).
>
> Snapshot: `main` at the time of the audit (386 commits, Rails 8.1.4.1, Ruby 4.0.10 per `api/.ruby-version`).
> Paths are relative to the repository root. Everything marked **verified** was reproduced by running the code;
> things I could only infer from reading are marked **needs verification**.

## How the audit was done

| Activity | Result |
| --- | --- |
| `bin/rubocop` (397 files) | 0 offenses |
| `bin/brakeman` (8.1.1, 34 controllers / 27 models) | 0 warnings |
| `bin/bundler-audit` | No vulnerable gems (advisory DB of the audit day) |
| `bundle exec rspec` (PostgreSQL 17 + Redis, no MongoDB — same as CI) | 845 examples, 0 failures, ~35 s; passes under `--order random`. After the fixes in this PR: 848 examples, 0 failures, 96.21 % |
| SimpleCov (`api/spec/spec_helper.rb`) | **96.03 %** line coverage (3655 / 3806); no branch coverage; no minimum threshold |
| `rake rswag:specs:swaggerize` | Works (467–470 examples) — but the output is git-ignored |
| `docker build api` (Docker 29, Ruby 4.0.10 image) | **Failed on `main`** (fiddle needs libffi, see H-7); passes after the fix in this PR; image 936 MB |
| Throwaway request specs (kept outside the repo) | Used to reproduce the bugs marked **verified** below |
| Secret scan of the full git history (386 commits) | No real secrets found; only template values (see H-3) |

## Executive summary

come2kids is a remarkably well-engineered student project: it is thin-controller / service-object based, uses Pundit
with a deny-by-default setup, has a strict CORS and JWT configuration, a database schema with real constraints, and
845 green tests at 96 % coverage. The linters and security scanners find nothing, which is rare. The weaknesses are
therefore not "basic hygiene" but the next level: **a public endpoint that leaks personal data** (anonymous users can
read the e-mail, phone and birth date of anybody who asked a question), several **fail-open production defaults**
(Sidekiq dashboard, destructive seeds, predictable secrets in `.env.example`), and a handful of **real bugs hidden by
missing negative tests** (an undefined constant turns an empty question into a 500). The API contract is the weakest
area: `swagger.yaml` is not committed or generated in CI, roughly a third of the routes are undocumented, and the
`docs/` folder describes an older version of the system (refresh tokens, Ruby 3.3, broken index links). None of this is
hard to fix: most Critical/High items are one-file changes with an obvious test to go with them.

## Scores

| # | Category | Score (1–10) | One-line justification |
| --- | --- | :-: | --- |
| 1 | Architecture and structure | 7 | Clean layering, thin controllers, ~70 service objects; but three error formats, duplicated locale/pagination code, stray files |
| 2 | Security | 6 | Excellent JWT/CORS/Pundit basics; PII leak, fail-open Sidekiq UI, weak `.env.example`, no TLS settings, gaps in rate limiting |
| 3 | Database | 8 | Check constraints, partial unique indexes, FKs, citext, trigram index; a few missing FKs/CHECKs, irreversible data migration |
| 4 | Testing | 8 | 845 tests, 96 %, shared authz examples, only 14 `rubocop:disable`; failure branches of ~50 files without own specs |
| 5 | API documentation (Swagger) | 4 | Generator works, but output is git-ignored, not built in CI, and 26 route operations are missing |
| 6 | Code quality | 7 | Rubocop-clean, readable; inconsistent error handling, dead code, mixed UK/EN strings |
| 7 | CI/CD and DevOps | 6 | Good CI (lint, brakeman, audit, tests, cache, concurrency); `bin/ci` stale, no swagger step, Docker/compose gaps |
| 8 | Project documentation and teamwork | 5 | PR template + Dependabot + CodeRabbit; no CONTRIBUTING/issue templates, stale issues, empty US bodies, `api/README.md` is the Rails stub |
| 9 | Existing `docs/` folder | 4 | Rich content (API.md, requirements), but broken index, outdated setup, no ERD source — see [DOCS_REVIEW.md](DOCS_REVIEW.md) |
| 10 | Dependencies | 8 | Current Rails/Ruby, no advisories; several unused gems |

**Overall: 6.3 / 10 — a strong foundation with a short list of high-leverage fixes.**

## Strengths

1. **Zero findings from Rubocop, Brakeman and bundler-audit**, and all three run in CI (`.github/workflows/ci.yml`).
2. **845 passing, order-independent tests, 96 % line coverage**, with reusable authorization examples
   (`api/spec/support/shared_examples/authorization.rb:17-50`) that assert both status *and* the error `code`.
3. **Pundit deny-by-default** with `after_action :verify_authorized` (`api/app/controllers/concerns/authorizable.rb:3-14`),
   so a forgotten `authorize` call fails loudly. IDOR is handled for orders, tickets, subscriptions and reviews
   (`record.user_id == user.id` in the policies).
4. **JWT done carefully** (`api/app/services/jwt_service.rb`): algorithm pinned to HS256, `iss` and `exp` verified,
   short 15-minute lifetime, and scoped *appeal tokens* for blocked users.
5. **Strict CORS** (`api/config/initializers/cors.rb:13` fails the boot in production when `FRONTEND_ORIGINS` is missing —
   verified) and **login throttling** per IP+e-mail and per IP (`auth_controller.rb:6-10`) with generic error messages.
6. **A schema that defends itself**: CHECK constraints, partial unique indexes (one owner per organization),
   `on_delete` foreign keys, `citext` e-mail, trigram search index (`api/db/schema.rb`).
7. **Good concurrency design for orders**: advisory lock + row lock + idempotency key
   (`api/app/services/order_creation_service.rb:34-37`).
8. **Clean layering**: thin controllers, Dry::Monads services, Blueprinter serializers, a pagination/sort concern with a
   whitelist and a max page size of 100 (`api/app/controllers/concerns/api/query_parameters.rb`). Review blueprints
   expose only id and name of the author — a model for the rest of the serializers.
9. **Safe account flows**: hashed one-time Redis tokens, resend cooldowns, generic responses on forgot/resend.
10. **Process tooling**: Dependabot, CodeRabbit, a conflict labeler, a PR template, `concurrency` + `timeout-minutes` in CI,
    `.env*` files ignored with examples committed, Dockerfile runs as a non-root user, 83 PRs (all with a body).

---

## Findings

Format: **Severity · Where · Why · How to fix · Effort** (S ≤ half a day, M ≈ 1–2 days, L > 2 days).

### Critical

#### C-1. Public Q&A endpoints expose personal data of every author *(verified)*
- **Severity:** Critical
- **Where:** `api/app/serializers/api/question_blueprint.rb:9` and `api/app/serializers/api/answer_blueprint.rb:9` embed
  `Api::UserBlueprint`, which renders `email, first_name, last_name, phone, birth_date, city, preferred_locale,
  platform_role, is_active, email_confirmed_at` (`api/app/serializers/api/user_blueprint.rb:7-24`). The list endpoints
  are public (`api/app/controllers/api/v1/questions_controller.rb:6-7`, guests allowed).
- **Why it is a problem:** `GET /api/v1/events/:id/questions`, `/organizations/:id/questions` and `/questions` return the
  author's e-mail, phone and birth date to anonymous visitors. On a platform for parents and children this is a GDPR /
  privacy incident and a scraping goldmine. Reproduced with a request spec: a guest request returned the author's e-mail.
  (`UserBlueprint` is meant for the user's own profile.)
- **How to fix:** create a public author blueprint — the review blueprints already do this — and use it in Q&A.
  ```ruby
  # app/serializers/api/public_user_blueprint.rb
  module Api
    class PublicUserBlueprint < Blueprinter::Base
      identifier :id
      fields :first_name, :last_name
    end
  end
  # question_blueprint.rb / answer_blueprint.rb
  association :author, blueprint: Api::PublicUserBlueprint
  ```
  Add a request spec that asserts `expect(json.to_s).not_to include(user.email)` for a guest, and consider the same
  check for any other place that embeds `UserBlueprint` (`grep -rn "UserBlueprint" api/app`).
- **Effort:** S

### High

#### H-1. Sidekiq dashboard is open when the credentials are not configured *(verified)*
- **Severity:** High
- **Where:** `api/config/routes.rb:16-28` — the Basic-Auth middleware is added only `if ENV['SIDEKIQ_USERNAME'].present? && ENV['SIDEKIQ_PASSWORD'].present?`, but `mount Sidekiq::Web => '/sidekiq'` (line 28) is unconditional.
- **Why:** The code *fails open*. Forget two env vars in production and anyone can see, retry and delete jobs (which carry
  e-mail addresses and tokens). In the test environment `GET /sidekiq` returned the 200 HTML dashboard without credentials.
  `docs/ENV_VARS.md:67` even calls the variables "optional locally".
- **How to fix:** mount only with credentials in production (fail closed):
  ```ruby
  if ENV['SIDEKIQ_USERNAME'].present? && ENV['SIDEKIQ_PASSWORD'].present?
    Sidekiq::Web.use Rack::Auth::Basic do |u, p| ... end
    mount Sidekiq::Web => '/sidekiq'
  elsif !Rails.env.production?
    mount Sidekiq::Web => '/sidekiq'
  end
  ```
  Also change the `sidekiq`/`sidekiq` sample credentials in `.env.example` to a placeholder.
- **Effort:** S

#### H-2. Seeds are destructive, unguarded, and create known-password accounts
- **Severity:** High
- **Where:** `api/db/seeds.rb:7-16` (`Event.delete_all`, `Organization.delete_all`, `User.where.not(platform_role: "moderator").delete_all`
  …, no `Rails.env` check); passwords at `seeds.rb:50` (`Moderator123` default), `:60`, `:254` (`Owner12345`), `:156`
  (`Password123`), `:222` (`User12345`). `api/bin/docker-entrypoint:5` runs `./bin/rails db:prepare`.
- **Why:** Running `db:seed` against a populated database wipes real data. `db:prepare` seeds a *freshly created*
  database (Rails behaviour for newly created DBs — **needs verification** by booting the production compose on an empty
  volume), so the first production boot could create a moderator with a guessable password. Faker is not an obstacle: `Gemfile:65-97` puts it in `group :development, :test`, but `api/Dockerfile:33` sets only `BUNDLE_WITHOUT="development"`, so Bundler still installs gems that also belong to `:test` (also true for `rubocop`, `pdf-reader` …). **Verified** with `docker build` + `bundle list` in the built image: `rubocop`, `rspec-core`, `factory_bot`, `faker`, `brakeman`, `pdf-reader`, `fiddle` are all present in the production image (936 MB). Moving them out is a behaviour change (the seeds use Faker, so the first-boot `db:prepare` would then fail), which is why it is a recommendation and not part of this PR.
  `docs/DATABASE.md:148` also describes the seeds as "idempotent (safe to run multiple times)", which is false because of the `delete_all` calls.
- **How to fix:** split reference data from demo data and refuse to run demo data in production:
  ```ruby
  # db/seeds.rb
  load Rails.root.join('db/seeds/reference.rb')            # roles, categories — idempotent, safe everywhere
  if Rails.env.development? || Rails.env.test?
    load Rails.root.join('db/seeds/demo.rb')               # destructive demo data
  end
  ```
  Make the moderator password mandatory (`ENV.fetch('MODERATOR_PASSWORD')`) wherever it is used outside development.
- **Effort:** S–M

#### H-3. `.env.example` ships predictable secrets and production defaults; JWT falls back to `secret_key_base`
- **Severity:** High
- **Status:** 🟡 partly fixed in this PR: `compose.yaml` now passes `JWT_SECRET` (empty value still falls back, because `JwtService` uses `.presence`) and `.env.production.example` documents it. Still open: `.env.example` values and failing fast in production.
- **Where:** `.env.example:9-11` (`RAILS_ENV=production`, `RAILS_LOG_LEVEL=debug`,
  `SECRET_KEY_BASE=0123456789abcdef…`); `api/app/services/jwt_service.rb:8-9` (`SECRET_KEY = env_secret || Rails.application.secret_key_base`);
  `compose.yaml:13-16` (the shared `x-api-env` block) passes `SECRET_KEY_BASE` but not `JWT_SECRET`, so in Docker the JWT signing key *is* `SECRET_KEY_BASE`.
- **Why:** A student who copies `.env.example` to a server gets a publicly known signing secret → anybody can forge a JWT
  for any user id (including a moderator). The "local" template also runs Rails in production mode with debug logs. The
  full-history scan found no real secret, so this is a *template* problem, but the template is exactly what gets copied.
- **How to fix:** use `RAILS_ENV=development` and an obviously invalid placeholder in the local example, and make the
  secret mandatory in production:
  ```ruby
  # jwt_service.rb
  SECRET_KEY = ENV['JWT_SECRET'].presence ||
               (Rails.env.production? ? raise('JWT_SECRET must be set') : Rails.application.secret_key_base)
  ```
  Add `JWT_SECRET=change-me` to `.env.production.example` and `JWT_SECRET: ${JWT_SECRET}` to the `x-api-env` block in `compose.yaml`.
- **Effort:** S

#### H-4. An empty question or answer crashes with HTTP 500 — `ErrorCodes::VALIDATION_ERROR` does not exist *(verified)*
- **Severity:** High
- **Status:** ✅ fixed in this PR (`create_service.rb` ×2 now use `VALIDATION_FAILED`; two request specs added, they fail without the fix).
- **Where:** `api/app/services/questions/create_service.rb:30` and `api/app/services/answers/create_service.rb:32` use
  `Api::ErrorCodes::VALIDATION_ERROR`; `api/app/errors/api/error_codes.rb:10` only defines `VALIDATION_FAILED`.
- **Why:** The first invalid input raises `NameError` → `INTERNAL_SERVER_ERROR`. A client-side mistake is reported as a server
  bug and the failure branch was never exercised by a test (there is no `create_service_spec.rb` for questions, see T-1).
  Verified by posting a blank `text`.
- **How to fix:** use the existing constant and add the missing test:
  ```ruby
  code: Api::ErrorCodes::VALIDATION_FAILED,
  # spec
  it 'returns 422 for a blank text' do
    post api_v1_event_questions_path(event), params: { text: '' }, headers: auth_headers(user), as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(response.parsed_body['code']).to eq('VALIDATION_FAILED')
  end
  ```
- **Effort:** S

#### H-5. Questions can be listed and created for draft events and blocked organizations *(verified)*
- **Severity:** High
- **Where:** `api/app/controllers/api/v1/questions_controller.rb:54-62` resolves the target with
  `Event.find` / `Organization.find` instead of the `publicly_visible` scopes used by `EventsController` (`events_controller.rb:28,36`).
- **Why:** `GET /events/:id` of a draft returns 404, but `GET /events/:id/questions` of the same draft returns 200, and a
  logged-in user can post a question to it (201) — the same for a blocked organization. This leaks the existence of
  unpublished events/orgs and bypasses the "blocked organization is hidden" rule (FR-MOD-5, documented in `docs/API.md:199-200`).
  The review controllers have the same pattern — `api/app/controllers/api/v1/event_reviews_controller.rb:10,22` and `organization_reviews_controller.rb:10,22` use `Event.find` / `Organization.find` (confirmed by reading; the impact is smaller because creating a review requires attending the event, but `index` still answers 200 instead of 404 for hidden targets).
- **How to fix:**
  ```ruby
  ['Event', Event.publicly_visible.find(params[:event_id]).id]
  ['Organization', Organization.publicly_visible.find(params[:organization_id]).id]
  ```
  plus request specs "returns 404 for a draft event" / "for a blocked organization".
- **Effort:** S

#### H-6. Guest `GET /questions` returns 500 once any author has an avatar *(verified in the test environment)*
- **Severity:** High
- **Status:** ✅ fixed in this PR (`UserBlueprint` reuses `User#avatar_url`; request spec added). C-1 (do not embed this blueprint publicly) is still open.
- **Where:** `api/app/serializers/api/user_blueprint.rb:10-12` calls `user.avatar.url`; `api/app/models/user.rb:40-43` has a
  working `avatar_url` that uses `rails_blob_path(only_path: true)`.
- **Why:** With the Disk storage service (`api/config/environments/production.rb:24` also uses `:local`) Rails raises
  `ArgumentError: Cannot generate URL … please set ActiveStorage::Current.url_options`. One user with an avatar breaks
  the public Q&A list for everybody. Production behaviour **needs verification**, but the code path is the same.
- **How to fix:** reuse the model method and, better, stop embedding this blueprint in public payloads (C-1):
  ```ruby
  # api/app/serializers/api/user_blueprint.rb
  field(:avatar_url) { |user| user.avatar_url } # uses rails_blob_path(only_path: true), no host needed
  ```
- **Effort:** S

#### H-7. The production Docker image cannot be built — `fiddle` needs libffi *(verified)*
- **Severity:** High
- **Status:** ✅ fixed in this PR.
- **Where:** `api/Dockerfile:41` (build-stage packages; `libffi-dev` was missing from this line before the fix) and `:33` (`BUNDLE_WITHOUT="development"`); `api/Gemfile:85` (`gem 'fiddle'` in `group :development, :test`).
- **Why:** `docker build api` stops at `bundle install` with *"An error occurred while installing fiddle (1.1.8)… checking for ffi.h... no"*.
  Because only the `development` group is excluded, test-group gems are still compiled for production. The failure is the
  same with the previously pinned `RUBY_VERSION=4.0.7`, so it is not caused by the Ruby bump. Since CI never built the image, nobody noticed;
  `compose.yaml` (which builds `./api`) was therefore broken too.
- **How to fix:** install the headers in the build stage (and the shared library at runtime), and let CI build the image:
  ```dockerfile
  apt-get install --no-install-recommends -y build-essential git libffi-dev libpq-dev libvips libyaml-dev pkg-config   # build stage
  apt-get install --no-install-recommends -y curl libffi8 libjemalloc2 libvips postgresql-client                       # base stage
  ```
  ```yaml
  # .github/workflows/ci.yml
  docker_build:
    steps:
      - uses: actions/checkout@v7
      - run: docker build --tag come2kids-api:ci api
  ```
  Longer term: `BUNDLE_WITHOUT="development:test"` (see H-2 for the Faker/seeds caveat).
- **Effort:** S

### Medium

#### M-1. Malformed query parameters cause 500s *(verified)*
- **Where:** `api/app/controllers/api/v1/public/organizations_controller.rb:67-73` (`limit=-1` / `offset=-5` reach PostgreSQL
  and raise); `:49` (`search[]=a` → `.strip` on an Array); `api/app/controllers/concerns/locale_handling.rb:14`
  (`locale[a]=1` → `.to_sym` on a Hash, same in `events_controller.rb:44`); `api/app/controllers/api/v1/users_controller.rb`
  (`PUT /users/me` with `user=str`). `GET /events?page=0` correctly returns 400 — the pattern to copy.
- **Why:** Anyone can generate server errors (noise in logs/alerts), and clients get `INTERNAL_SERVER_ERROR` instead of a helpful 400.
- **How to fix:**
  ```ruby
  raw = params[:locale]
  raw = raw.is_a?(String) ? raw : nil
  limit  = params[:limit].to_i.clamp(1, 100)
  offset = [params[:offset].to_i, 0].max
  ```
  Better: reuse `paginate_collection` from `concerns/api/query_parameters.rb` for public organizations.
- **Effort:** S

#### M-2. Password reset burns the token on a weak password and does not revoke sessions *(verified)*
- **Where:** `api/app/services/accounts/reset_password.rb:23,30-32` (`revoke_refresh_tokens` only logs — a leftover mock);
  the Redis token is consumed (GETDEL) before `update!`, so a validation failure gives `TOKEN_USED` on the retry.
- **Why:** (a) After a reset the old JWT still works until it expires (probe: still 200) — the point of a reset is usually "kick out the attacker".
  (b) A user who chooses a short password must request another e-mail. `docs/come2kids-backend-backlog.md:162` promises revocation.
- **How to fix:** validate the password first and consume the token only on success; store `users.token_version`
  (or `password_changed_at`) and put it in the JWT claim (`jti` is generated at `jwt_service.rb:25` but never checked).
  ```ruby
  # JWT payload: ver: user.token_version ; on auth: reject if payload['ver'] != user.token_version
  user.increment!(:token_version)   # on password reset, block, logout-all
  ```
- **Effort:** M

#### M-3. Rate limiting only covers login; user enumeration via registration and manager lookup
- **Where:** `api/app/controllers/api/v1/auth_controller.rb:6-10` is the only `rate_limit`. Register returns 422 `email taken`
  (verified); `Organizations::ManagersController` returns `USER_NOT_FOUND` / `ALREADY_MEMBER` for arbitrary e-mails.
  No throttling on register, confirm/reset, question and order creation. `cache_store` is `:memory_store` in dev/test
  (`config/environments/development.rb:29`); production uses `:solid_cache_store` (`config/environments/production.rb:49`), which is shared between processes, so `rate_limit` works there as designed (the Solid Cache database must exist in Compose — see `docs/SETUP.md:138-139`).
- **Why:** Account/e-mail discovery, signup spam and e-mail flooding.
- **How to fix:** add `rate_limit to: 10, within: 1.hour, only: :register` (and for question/order creation), return 202 with a generic message on registration for existing e-mails, and keep the shared Solid Cache store in production.
- **Effort:** M

#### M-4. Production hardening is commented out; uploads are not persisted
- **Where:** `api/config/environments/production.rb:27,30` (`assume_ssl`, `force_ssl` commented out), `:84,90` (`config.hosts` commented out), `:24` (`active_storage.service = :local`); `compose.yaml` mounts volumes only for databases (lines 52, 64, 76) — nothing for `/rails/storage`. `api/config/deploy.yml` is the unedited Kamal scaffold (image `api`, host `192.168.0.1`).
- **Why:** Without `force_ssl`/HSTS a misconfigured proxy lets bearer tokens travel in clear text; without `config.hosts`, Host-header attacks are possible; avatars/event images are lost whenever the container is recreated.
- **How to fix:** enable `force_ssl` behind the proxy (`assume_ssl`), set `config.hosts` from an env var, add a `storage:/rails/storage` volume or switch to an S3/R2 service (the unused `aws-sdk-s3` gem and `CLOUDFLARE_R2_*` vars suggest this was planned).
- **Effort:** M

#### M-5. Three different error/response formats
- **Where:** standard: `api/app/controllers/concerns/error_handling.rb`. Exceptions: `users_controller.rb:18` (`{errors: [...]}` — acknowledged at `docs/API.md:21-22`); `auth/reset_passwords_controller.rb:17-26` (custom rescues, `{code}` only); `organizations_controller.rb:72` and `organizations/managers_controller.rb:80` (`handle_failure`); `organizations/events_controller.rb:121-136` (`render_record_errors` duplicates `render_validation_error`); `orders_controller.rb:45-51` (rescues + `UNPROCESSABLE_ENTITY`, an undocumented code). Success bodies: `events_controller.rb:31` returns an unwrapped blueprint, other endpoints use `{data: …}`. Pagination uses `{pagination:{pageSize,totalCount}}` in most places but `limit/offset` + `meta.total` in `public/organizations_controller.rb:17-23`. `error_handling.rb:61-67` echoes `Couldn't find Event with 'id'=999999` to clients (and `error.message || default` makes the default dead code).
- **Why:** Front-end developers need special cases per endpoint; ActiveRecord messages leak internals; contradicts `docs/API.md:19-22,97`.
- **How to fix:** one `render_error` + `render_validation_error` for every controller; services return failures with a code and the concern maps them. Always wrap success in `data`. Replace `error.message` with a fixed message.
  ```ruby
  def render_not_found(_error)
    render_error(code: Api::ErrorCodes::NOT_FOUND, message: I18n.t('api_errors.not_found'), status: :not_found)
  end
  ```
- **Effort:** M

#### M-6. Public organizations list: wrong `total`, unescaped `LIKE`, duplicated locale logic
- **Where:** `api/app/controllers/api/v1/public/organizations_controller.rb:23` (`total: Organization.publicly_visible.count` ignores `search` — verified: no match → `organizations: []`, `total: 2`); `:49` (`"%#{params[:search].strip}%"` without `sanitize_sql_like`, so `%`/`_` act as wildcards); `:43` (`set_locale` copy of `LocaleHandling`; a third copy is `events_controller.rb:44`).
- **Why:** Wrong pagination data breaks the UI; the endpoint is the only list that does not follow the project's own convention.
- **How to fix:** `"%#{Organization.sanitize_sql_like(term)}%"`, count the filtered relation, and rebuild the action on `paginate_collection` + `render_collection`.
- **Effort:** S–M

#### M-7. Swagger is not part of the workflow, and a third of the API is undocumented
- **Status:** 🟡 in this PR CI now runs `rake rswag:specs:swaggerize` and uploads `swagger.yaml` as an artifact (`.github/workflows/ci.yml:132`). The file is still git-ignored and the 26 missing operations are still undocumented.
- **Where:** `.gitignore:133` ignores `/api/swagger/`; `.github/workflows/ci.yml` has no swagger step (open issue #109 asks for it); `api/config/routes.rb:7-10` mounts Swagger UI only in dev/test. Comparing `rails routes` with the generated YAML: 83 route operations vs 57 documented. Missing: event and organization **reviews**, **questions/answers/hide**, **orders** (create/show/my), **ticket** `show`/`my`, and the PATCH aliases. Only 1 response has an `example`; 38 of 57 operations declare `security`; the `422` of `PUT /users/me` has a non-standard shape (`docs/API.md:21`).
- **Why:** The front-end team has no stable contract for ordering and Q&A — the most important flows.
- **How to fix:** add the specs below in the existing rswag style, then commit the generated file and check it in CI:
  ```yaml
  # .github/workflows/ci.yml (test job, after rspec)
  - run: bundle exec rake rswag:specs:swaggerize
  - run: git diff --exit-code swagger/v1/swagger.yaml   # remove /api/swagger/ from .gitignore first
  ```
- **Effort:** L

#### M-8. `bin/ci` runs Minitest, which the project does not use; local setup is not reproducible
- **Where:** `api/config/ci.rb:12-13` (`bin/rails test`, `db:seed:replant`); `api/Dockerfile:17` (`ARG RUBY_VERSION=4.0.7` vs `api/.ruby-version` 4.0.10 — the Dockerfile comment on line 16 says they must match); `api/spec/spec_helper.rb:60-104` wraps the recommended RSpec options (`config.order = :random`, …) in `=begin/=end`; `.gitignore:59` ignores `.rspec`, so `--require spec_helper` is not shared.
- **Why:** `bin/ci` silently runs zero tests and seeds the test DB with destructive seeds; the Docker image can drift from CI.
- **Status:** 🟡 the Dockerfile `ARG RUBY_VERSION` is fixed in this PR (4.0.10).
- **How to fix:** point `ci.rb` at `bundle exec rspec`, (done: bump the ARG), enable random order and commit `.rspec` (remove from `.gitignore`).
- **Effort:** S

#### M-9. Migrations: irreversible and data-changing
- **Where:** `api/db/migrate/20261101163808_fix_role_ids_to_constants.rb:9-31` (`Role.delete_all` + `Role.create!` inside a schema migration, `def down` at line 32 is empty); `api/db/migrate/20261031090232_drop_token_tables.rb:5-6` (`drop_table` without a block cannot be rolled back); mixed `Migration[7.0]` (1), `[8.0]` (15), `[8.1]` (22).
- **Why:** `db:rollback` fails or silently does nothing; `db:schema:load` produces a database **without** the role rows that the partial indexes (`schema.rb:99,101`, `role_id = 1`) depend on.
- **How to fix:** keep reference data in an idempotent seed (see H-2) and `raise ActiveRecord::IrreversibleMigration` explicitly in `down`, or pass the table definition to `drop_table`. Don't edit already-deployed migrations; apply it to new ones.
- **Effort:** S

#### M-10. Authorization code smells
- **Where:** `api/app/policies/organization_policy.rb:26-31` queries `Role.find_by` on every check (duplicates `ApplicationPolicy` helpers); `:34-40` `pending_approval?` / `approved?` call an undefined `status` (dead code); `api/app/policies/ticket_policy.rb:12-18` `qr?`/`pdf?` assume `user` is present; `api/app/controllers/api/v1/questions_controller.rb:7` skips `verify_authorized` and authorizes inside services (the only controller that does).
- **Why:** Extra queries, a hidden `NoMethodError`, and a safety net (`verify_authorized`) that is switched off for exactly the endpoint with the most problems (H-4, H-5).
- **How to fix:** use `Role::OWNER_ID` constants (`role.rb`), delete the dead methods, add `user.present? &&` guards and authorize in the controller (`authorize @question, :create?`).
- **Effort:** S

#### M-11. Tests miss the failure paths that actually broke (see H-4, H-6)
- **Where:** no spec file for e.g. `app/services/questions/create_service.rb`, `accounts/register|reset_password|forgot_password|confirm_email`, `events/create_draft|submit|update_draft|delete_or_cancel`, `moderation/*` (6 files), `organizations/create|add_manager|remove_manager`, `tokens/*`, `subscriptions/create|enqueue`; policies without spec: `organization_policy`, `appeal_policy`, `subscription_policy`, review policies; models without spec: `organization`, `company_member`, `role`, `category`, `appeal`. Many are covered *indirectly* by request specs (96 %), but low-coverage files are `question_mailer.rb` 22 %, `subscriptions/notify_job.rb` 40 %, `user_mailer.rb` 47 %, `activity_log_job.rb` 57 %, `accounts/register.rb` 80 %, `organizations_controller.rb` 81 %. SimpleCov has no `minimum_coverage` and no branch coverage.
- **Why:** Line coverage says the code *ran*, not that the error branch was asserted. 153 `have_http_status` expectations exist, but only ~269 body assertions across 271 `run_test!` blocks; many documentation specs check status + schema only.
- **How to fix:** add a negative test for every service `Failure` branch and a policy spec per policy; enable `enable_coverage :branch` and `minimum_coverage 90` in `.simplecov`/`rails_helper`.
- **Effort:** M

#### M-12. Order flow stops before payment *(needs verification against the requirements)*
- **Where:** `docs/Events & Ticketing Platform - Backend API and Database Technical Requirements.md:182-203` (monobank payments, `/payments/monobank/webhook` at line 352); `api/config/routes.rb` has no payment route and `grep -ri monobank api/app` finds nothing.
- **Why:** Priced orders stay `pending` until the reservation expires; only free orders issue tickets. This is a feature gap, not a bug, but the docs read as if it exists.
- **How to fix:** either implement EPIC-8 or state in README/`docs/` that payments are not implemented yet.
- **Effort:** L

#### M-13. Repository process: stale issues and missing community files
- **Where:** GitHub: 85 issues, 31 still open — many for finished work (e.g. #37–45, #52–62, #71) and several user-story issues with empty bodies (#77, #144–153); `git ls-files .github` shows no `CONTRIBUTING.md` and no `ISSUE_TEMPLATE/`; `.github/pull_request_template.md` has four generic checkboxes; `docs/come2kids-backend-backlog.md` has 215 unchecked vs 3 checked tasks although most are done.
- **Why:** The real status of the project cannot be read from the tracker or backlog; new contributors cannot learn the rules.
- **How to fix:** close finished issues, use issue forms (`.github/ISSUE_TEMPLATE/bug.yml`, `feature.yml`), add `CONTRIBUTING.md` (branching, commit style, how to run tests), expand the PR template (see [SUGGESTED_ISSUES.md](SUGGESTED_ISSUES.md)).
- **Effort:** S–M

### Low

#### L-1. Commit and PR hygiene
- **Where:** 386 commits, 125 of them merge commits; messages like `1.3.5`, `used autofix`, `remove duplicate`; median 8 files / 226 added lines per PR, largest PR changed 5 782 lines; the README branch convention `issue-<n>/…` (`README.md:150-160`) is not enforced.
- **Why / fix:** large PRs are hard to review; adopt Conventional Commits (`feat:`, `fix:`, `docs:`) and a 400-line soft limit. **Effort:** S (habit).

#### L-2. Unused or questionable gems
- **Where:** `api/Gemfile:53` `mailtrap`; `:85` `fiddle`; `:99` `active_storage_validations` (the model validates manually in `User#acceptable_avatar`); `:101` `aws-sdk-s3` (no `cloudflare` service is active); `:63` `chunky_png` (only needed transitively by `rqrcode`); `:45-49` `kamal`/`thruster` (deploy file is the scaffold, M-4). No references were found in `app/`, `lib/`, `config/` or `spec/`.
- **Fix:** remove what you do not use (`bundle remove mailtrap`), re-run specs. **Effort:** S
- `bundle outdated --only-explicit` (run during the audit) shows only minor updates: `jwt` 3.3.1 → 3.3.2, `aws-sdk-s3` 1.245.2 → 1.246.0, `rubocop-rspec` 3.10.2 → 3.11.0 — nothing urgent, Dependabot will propose them.

#### L-3. Dead or stray code and config
- `api/errors/api_error.rb` (outside `app/`, identical to `api/app/errors/api_error.rb`); `api/docker-compose.yml` (Redis only, collides with the root `compose.yaml`); `api/app/serializers/user_serializer.rb:3` (plain class next to Blueprinter); `api/config/routes.rb:157-161` dev route without a controller (returns 404); `api/config/application.rb:40-42` Active Record encryption keys while `encrypts` is never used; `api/config/bundler-audit.yml:5` still has the placeholder `CVE-THAT-DOES-NOT-APPLY`; `User#is_email_confirmed` *and* `email_confirmed?` (`auth_controller.rb:23`).
- **Fix:** delete the duplicates, remove the dead route/keys, empty the ignore list. **Effort:** S

#### L-4. Localization inconsistencies
- `api/config/application.rb:33` sets the default locale to `:en`, `api/config/initializers/i18n.rb:4` overrides it to `:uk`, and `locale_handling.rb:15` falls back to `:uk`; hard-coded Ukrainian validation message at `api/app/models/company_member.rb:10-11`; `api/app/mailers/question_mailer.rb:14` hard-codes both languages (instead of I18n); Ukrainian comments in `role.rb:4-5` and `organization.rb:19-25`; API messages mix literals and I18n keys.
- **Fix:** one default locale, move strings into `config/locales/{uk,en}.yml`, write code comments in English. **Effort:** S–M

#### L-5. Schema nits
- `order_items.ticket_type_id` is indexed but has no foreign key (`db/schema.rb:250-258`, FK list near line 454); no CHECK on `orders.status`, `order_items.quantity/unit_price`, `orders.total_amount`; currency default `"980"` (`schema.rb:265`) vs `"UAH"` (`:368`); partial unique indexes hard-code `role_id = 1` (`:99,101`); redundant single-column indexes covered by composite ones (e.g. `schema.rb:55,129,150,195,284,297,360`); legacy string columns (`events.banner_url`, `organizations.logo_url`) next to Active Storage. Composite indexes for hot list queries (e.g. `events(status, start_at)`) **need verification with `EXPLAIN`**.
- **Fix:** `add_foreign_key :order_items, :ticket_types`, `add_check_constraint :orders, "status IN (...)"`, pick one currency representation. **Effort:** S–M

#### L-6. Smaller security and API-design points
- `GET /subscriptions/unsubscribe` changes state on GET with a non-expiring signed token (`routes.rb:141`, `subscriptions/unsubscribe_token.rb`) — mail scanners may trigger it; offer a confirm page/POST.
- Idempotency keys are global, not per user (`order_creation_service.rb:34-37`) and the same key with different params returns the old order — scope by `user_id` and compare parameters.
- `PUT /users/me` has no `PATCH` alias; `:unprocessable_entity` is deprecated in Rack (11 usages in `app/`, visible as warnings in the spec output) — use `:unprocessable_content`.
- Cookie/session middleware is enabled in an API-only app (`config/application.rb`), only needed for Sidekiq Web.
- `.github/workflows/ci.yml:24,50,100` pin actions by tag instead of commit SHA (supply-chain best practice).
- Spec factories define `trait :moderator` twice (`spec/factories/users.rb:27,35`) and `trait :published` twice (`spec/factories/events.rb:18,37`) — the last definition silently wins.
- `api/README.md` is the untouched Rails stub (see DOCS_REVIEW).
- `.rubocop.yml` excludes `bin/*`, `db/schema.rb`, `config/routes.rb` and relaxes `MultipleExpectations` (6) and `ExampleLength` (25) — reasonable; 14 `rubocop:disable` comments in 9 spec files is a healthy number.

---

## Category notes

### 1. Architecture
Layering is consistent: `Api::V1` namespace, nested resources for organization-owned things, action routes for state changes
(`post :approve`). Controllers are thin and use services (Dry::Monads) and Blueprinter. Weak spots are duplicated helpers
(locale, pagination, error rendering — M-5, M-6) and a few stray files (L-3). REST is mostly followed;
`PUT /users/me` without `PATCH` and `GET` for unsubscribe are the exceptions.

### 2. Security
Verified good: HS256 pinned, `iss`/`exp` checked, appeal scope, CORS fail-fast, login rate limit, strong params used
throughout (Brakeman clean), no raw SQL interpolation found (the only `LIKE` is parameterised — M-6 is about wildcards, not injection), `password_digest` is never serialized, `.env` ignored. No refresh-token/revocation design exists any more
(`db/migrate/…drop_refresh_tokens`), so a stolen 15-minute token cannot be revoked and users must log in every 15 minutes
(Medium design decision; `docs/API.md` and the requirements still describe refresh tokens). JWT storage is a
front-end concern — recommend an in-memory token, not `localStorage` (**needs verification** in the future `web/` app).

### 3. Database
See L-5, M-9. Pagination exists on all list endpoints via `paginate_collection` except public organizations (M-1, M-6).
N+1: controllers use `includes` for orders, tickets, catalog, questions (21 usages); no `strict_loading` or Bullet in
dev/test — adding the `bullet` gem in test would catch regressions. Seeds exist and are rich (Faker, uk locale) but see H-2.

### 4. Testing
142 spec files (~10.7 k lines vs ~7.9 k lines of app code), 21 factories, 7 shared-example uses, no `before(:all)`,
no sleeps. Request specs assert bodies and error codes in most places. Gaps: M-11, duplicate factory traits (L-6),
no coverage gate, Rack deprecation warnings drown the output.

### 5. API documentation
M-7. Positive: schemas are reusable (`error`, `pagination`, `user_profile`, `appeal`), 126 `schema` references,
bearer scheme defined once, and `docs/API.md` explains how to write rswag specs.

### 6. Code quality
Rubocop is configured sensibly (`.rubocop.yml`, 63 lines, rubocop-rails + rubocop-rspec). One method-complexity hot spot to
review: `OrderCreationService` (mixed indentation at line 62). `grep TODO|FIXME` finds nothing. Logging: Mongo
failure logs and `ActivityLogJob`; the `Rails.logger` call in `ResetPassword` is a mock (M-2).

### 7. CI/CD and DevOps
`ci.yml` has three jobs: `scan_ruby` (brakeman + bundler-audit), `lint` (rubocop, cached), `test` (Postgres 17 + Redis, no
MongoDB). Permissions are read-only, concurrency and timeouts are set. Missing: swagger generation/check, coverage upload
or threshold, Docker build check, Mongo service for the Mongo-dependent paths (see "not performed"). Compose: dev
override publishes DB/Redis/Mongo ports with default credentials (`compose.override.yaml`) — fine locally, never on a server (M-4).

### 8. Teamwork
Contributors: 8+ people (top authors 108, 70, 60, 52, 35 commits) — healthy distribution. All 83 PRs have bodies; 0 open PRs.
See M-13 and L-1.

### 10. Dependencies
Rails 8.1.4.1 and Ruby 4.0.10 are current; bundler-audit is clean. Dependabot is enabled (23 Dependabot PRs so far). Remove the unused gems (L-2).
`bundle outdated --only-explicit` shows only three minor updates (see L-2).

---

## Checks I could not perform (and why)

| Check | Reason |
| --- | --- |
| Production runtime behaviour (TLS, proxy, Host header, storage on a real disk, Solid Cache database in Compose) | No production environment/deploy target; marked **needs verification** above |
| `db:prepare` seeding a fresh production DB (H-2) | Reasoned from Rails source; not run against the production compose |
| MongoDB-dependent paths (activity/failure logs) | Mongo is not started in CI either; the relevant code is only partly covered (`logs_failures_to_mongo.rb` 64 %); how the specs cope without Mongo was not investigated |
| Full `docker compose up` stack, Mailpit, real SMTP | Out of scope for a read-only audit environment |
| Load/EXPLAIN analysis of list queries and index usefulness | Needs realistic data volume |
| Swagger UI "Try it out" and Sidekiq Web CSRF/session behaviour in a browser | No browser session |
| Front-end JWT storage | `web/` is a placeholder (`web/README.md`) |
| External links (e.g. the dbdiagram.io ERD referenced in `docs/DATABASE.md:178`) | Cannot be verified from the audit environment |
| Licence review of gems | Not run; bundler-audit and Dependabot cover advisories |
| Ruby version | Audit ran on Ruby 4.0.9 locally vs `.ruby-version` 4.0.10 (no effect on the results expected) |
