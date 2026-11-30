# come2kids — Suggested GitHub Issues

Ready to paste. Each block has a **Title**, **Labels** and a **Body**. Labels used: `bug`, `security`, `tech-debt`, `docs`,
`testing`, `good first issue`, `enhancement`, `devops` (create any that do not exist yet). Details and code samples live in
[AUDIT_REPORT.md](AUDIT_REPORT.md) / [DOCS_REVIEW.md](DOCS_REVIEW.md); recommended order is in [ACTION_PLAN.md](ACTION_PLAN.md).

> **Already fixed in PR #169:** the issues for H-4 (blank question/answer → 500), H-6 (avatar → 500) and the Docker build (H-7) — skip them
> or close them with the PR. The compose half of H-3 is also done.

---

## Security and bugs (do first)

### 1. Public Q&A endpoints leak authors' e-mail, phone and birth date
**Labels:** `security`, `bug`  · **Severity:** Critical · **Effort:** S
**Body:**
`Api::QuestionBlueprint` and `Api::AnswerBlueprint` embed `Api::UserBlueprint` (`api/app/serializers/api/question_blueprint.rb:9`,
`answer_blueprint.rb:9`), which renders e-mail, phone, birth date, city, role and more (`user_blueprint.rb:7-24`). The list endpoints
are public (`questions_controller.rb:6-7`).

**Steps to reproduce:** create a user and a question, then `GET /api/v1/events/:id/questions` without a token → the author's
`email` is in the response.

**Expected:** only `id`, `first_name`, `last_name` (like the review blueprints).
**Acceptance criteria**
- [ ] New `Api::PublicUserBlueprint` used by question and answer blueprints
- [ ] Request spec for a guest asserting the e-mail/phone/birth date are absent
- [ ] `grep -rn UserBlueprint api/app` reviewed for other public places

### 2. `GET /questions` returns 500 when an author has an avatar
**Labels:** `bug`  · **Severity:** High · **Effort:** S
**Body:** `user_blueprint.rb:10-12` calls `user.avatar.url`; with the Disk service Rails raises
`Cannot generate URL … please set ActiveStorage::Current.url_options`. `User#avatar_url` (`user.rb:40-43`) already works.
Reproduced in the test environment.
**Acceptance criteria**
- [ ] Serializer uses a URL that works without `url_options` (or sets `ActiveStorage::Current.url_options` in a `before_action`)
- [ ] Spec: guest lists questions whose author has an attached avatar → 200

### 3. Blank question or answer returns 500 (`ErrorCodes::VALIDATION_ERROR` is undefined)
**Labels:** `bug`, `good first issue`  · **Severity:** High · **Effort:** S
**Body:** `app/services/questions/create_service.rb:30` and `answers/create_service.rb:32` use `Api::ErrorCodes::VALIDATION_ERROR`;
only `VALIDATION_FAILED` exists (`error_codes.rb:10`). Posting `text: ""` raises `NameError` → 500.
**Acceptance criteria**
- [ ] Use `VALIDATION_FAILED` and return 422
- [ ] Request specs for blank text on questions and answers
- [ ] Optional: add a spec that every `Api::ErrorCodes::X` referenced in `app/` exists (`grep -rhoE "ErrorCodes::[A-Z_]+"`)

### 4. Sidekiq dashboard is unauthenticated when `SIDEKIQ_USERNAME/PASSWORD` are unset
**Labels:** `security`  · **Severity:** High · **Effort:** S
**Body:** `config/routes.rb:16-28` adds Basic auth conditionally but mounts `/sidekiq` unconditionally. In the test env
`GET /sidekiq` → 200 without credentials. `docs/ENV_VARS.md:67` calls the variables optional.
**Acceptance criteria**
- [ ] In production the dashboard is mounted only when credentials are set
- [ ] Request spec: production-like config without credentials → 404
- [ ] Replace `sidekiq`/`sidekiq` in `.env.example` with a placeholder; update `docs/ENV_VARS.md`

### 5. `.env.example` and JWT secret defaults are unsafe
**Labels:** `security`, `devops`  · **Severity:** High · **Effort:** S
**Body:** `.env.example:9-11` sets `RAILS_ENV=production`, `RAILS_LOG_LEVEL=debug` and a predictable `SECRET_KEY_BASE`;
`jwt_service.rb:8-9` falls back to `secret_key_base` when `JWT_SECRET` is missing, so tokens could be forged if the template is
copied to a server.
**Acceptance criteria**
- [ ] Local template uses `RAILS_ENV=development`, placeholder secrets
- [ ] `JwtService` raises in production when `JWT_SECRET` is blank
- [ ] `JWT_SECRET` added to `.env.production.example` and the `x-api-env` block of `compose.yaml`

### 6. Seeds delete data and create known-password accounts
**Labels:** `security`, `bug`  · **Severity:** High · **Effort:** S–M
**Body:** `db/seeds.rb:7-16` calls `delete_all` on events, organizations and users without an environment check; fixed passwords
(`Owner12345`, `Password123`, `Moderator123` default) at lines 50, 60, 156, 222, 254. `bin/docker-entrypoint:5` runs `db:prepare`,
which may seed a freshly created production DB (needs verification). `docs/DATABASE.md:148` calls the seeds "idempotent".
**Acceptance criteria**
- [ ] Split `db/seeds/reference.rb` (roles, categories; idempotent) and `db/seeds/demo.rb` (dev/test only)
- [ ] No default passwords outside development; moderator password required via ENV
- [ ] Verify and document what happens on the first production boot
- [ ] Fix the sentence in `docs/DATABASE.md`

### 7. Questions are exposed for draft events and blocked organizations
**Labels:** `security`, `bug`  · **Severity:** High · **Effort:** S
**Body:** `questions_controller.rb:54-62` uses `Event.find` / `Organization.find`. `GET /events/:id` of a draft is 404, but
`/events/:id/questions` is 200 and users can create questions there (verified).
**Acceptance criteria**
- [ ] Use `Event.publicly_visible` / `Organization.publicly_visible`
- [ ] Specs: draft event, blocked organization → 404 for list and create
- [ ] Also fix `event_reviews_controller.rb:10,22` and `organization_reviews_controller.rb:10,22` (same `Event.find` / `Organization.find` pattern)

### 8. Malformed query parameters cause 500 errors
**Labels:** `bug`, `good first issue`  · **Severity:** Medium · **Effort:** S
**Body:** `GET /api/v1/public/organizations?limit=-1`, `?offset=-5`, `?search[]=a`, `?locale[a]=1` (also on `/events`) and
`PUT /users/me` with `user=str` raise unhandled exceptions (`public/organizations_controller.rb:49,67-73`, `locale_handling.rb:14`).
**Acceptance criteria**
- [ ] Each case returns 400 `BAD_REQUEST` (or is clamped) — see how `GET /events?page=0` already behaves
- [ ] One request spec per case

### 9. Password reset: keep token on weak password and revoke existing sessions
**Labels:** `security`, `bug`  · **Severity:** Medium · **Effort:** M
**Body:** `accounts/reset_password.rb:23,30-32` "revokes refresh tokens" with a mock that only logs; the Redis token is consumed before
`update!`, so a too-short password gives `TOKEN_USED` on retry. Old JWTs stay valid after the reset.
**Acceptance criteria**
- [ ] Validate the new password before consuming the token
- [ ] `users.token_version` (or `password_changed_at`) included in the JWT and checked in `Authenticatable`
- [ ] Spec: token issued before reset → 401 afterwards

### 10. Add rate limits and stop e-mail enumeration on registration
**Labels:** `security`  · **Severity:** Medium · **Effort:** M
**Body:** Only login is throttled (`auth_controller.rb:6-10`). Register returns 422 "email taken"; manager lookup reveals
`USER_NOT_FOUND`/`ALREADY_MEMBER`. Confirm the production cache store is shared (not `:memory_store`).
**Acceptance criteria**
- [ ] `rate_limit` on register, reset/confirm, question and order creation
- [ ] Generic response for already-registered e-mails
- [ ] Production `cache_store` documented and shared between processes

---

## Tech debt

### 11. Production hardening: TLS, hosts, persistent storage
**Labels:** `security`, `devops`, `tech-debt`  · **Effort:** M
**Body:** `production.rb:27,30,84,90` have `assume_ssl`, `force_ssl`, `config.hosts` commented out; `production.rb:24` uses local
storage and `compose.yaml` has no storage volume; `config/deploy.yml` is the Kamal scaffold.
**Acceptance criteria**
- [ ] `force_ssl` + `config.hosts` (from ENV) enabled
- [ ] Storage volume or S3/R2 service configured; unused scaffold removed or completed

### 12. Unify error responses and success envelopes
**Labels:** `tech-debt`  · **Effort:** M
**Body:** see AUDIT_REPORT M-5 (`users_controller.rb:18`, `reset_passwords_controller.rb:17-26`, `organizations_controller.rb:72`,
`managers_controller.rb:80`, `organizations/events_controller.rb:121-136`, `orders_controller.rb:45-51`, `events_controller.rb:31`,
`error_handling.rb:61-67`).
**Acceptance criteria**
- [ ] All controllers use `render_error` / `render_validation_error`
- [ ] Success responses always `{ data: … }`; `not_found` never echoes AR messages
- [ ] `docs/API.md` error catalog updated (16 missing codes)

### 13. Public organizations endpoint: wrong `total`, unescaped `LIKE`, own pagination
**Labels:** `bug`, `tech-debt`  · **Effort:** S–M
**Body:** `public/organizations_controller.rb:23` counts without the search filter; `:49` does not call `sanitize_sql_like`; the action
uses `limit/offset` instead of `page/pageSize`; `set_locale` duplicates `LocaleHandling`.
**Acceptance criteria**
- [ ] `total` honours `search`; `%` and `_` in search are literal
- [ ] Uses `paginate_collection` and `LocaleHandling`

### 14. `bin/ci`, Dockerfile and RSpec config are out of sync
**Labels:** `devops`, `tech-debt`, `good first issue`  · **Effort:** S
**Body:** `config/ci.rb:12-13` runs `bin/rails test` (no Minitest tests exist) and `db:seed:replant`; `Dockerfile:17` has Ruby 4.0.7 vs
`.ruby-version` 4.0.10; `spec_helper.rb:60-104` has the RSpec defaults inside `=begin/=end`; `.rspec` is git-ignored (`.gitignore:59`).
**Acceptance criteria**
- [ ] `bin/ci` runs `bundle exec rspec`
- [ ] Dockerfile ARG matches `.ruby-version`
- [ ] Random order enabled, `.rspec` committed

### 15. Make the irreversible migrations explicit
**Labels:** `tech-debt`  · **Effort:** S
**Body:** `20261101163808_fix_role_ids_to_constants.rb` deletes/creates `Role` rows with an empty `down`;
`20261031090232_drop_token_tables.rb:5-6` uses `drop_table` without a definition. Move reference data to seeds for future migrations.
**Acceptance criteria**
- [ ] `down` raises `ActiveRecord::IrreversibleMigration` (or becomes truly reversible)
- [ ] Guideline in CONTRIBUTING: no data changes in schema migrations

### 16. Policy clean-up
**Labels:** `tech-debt`, `good first issue`  · **Effort:** S
**Body:** `organization_policy.rb:26-31` uses `Role.find_by` per check; `:34-40` dead methods using undefined `status`;
`ticket_policy.rb:12-18` has no `user.present?` guard; `questions_controller.rb:7` skips `verify_authorized`.
**Acceptance criteria**
- [ ] Use `Role::OWNER_ID/MANAGER_ID`, remove dead methods, add guards
- [ ] `QuestionsController` authorizes in the controller; policy specs for organization/appeal/subscription/review policies

### 17. Remove unused gems and stray files
**Labels:** `tech-debt`, `good first issue`  · **Effort:** S
**Body:** gems `mailtrap`, `fiddle`, `active_storage_validations`, `aws-sdk-s3`, `chunky_png` (direct), `kamal`/`thruster` have no
references (`Gemfile:45-101`); files `api/errors/api_error.rb`, `api/docker-compose.yml`, `app/serializers/user_serializer.rb`;
dev route `routes.rb:157-161`; AR encryption config `application.rb:40-42`; `bundler-audit.yml:5` placeholder.
**Acceptance criteria**
- [ ] Each removal in its own commit; `bundle exec rspec`, `rubocop`, `brakeman` still green

### 18. Localization clean-up
**Labels:** `tech-debt`  · **Effort:** S–M
**Body:** default locale `:en` (`application.rb:33`) vs `:uk` (`initializers/i18n.rb:4`, `locale_handling.rb:15`); hard-coded Ukrainian text in
`company_member.rb:10-11`, `question_mailer.rb:14`; Ukrainian comments in `role.rb`, `organization.rb`.
**Acceptance criteria**
- [ ] One default locale; strings moved to `config/locales/{uk,en}.yml`; comments in English

### 19. Schema hardening
**Labels:** `tech-debt`  · **Effort:** S–M
**Body:** FK missing on `order_items.ticket_type_id` (`schema.rb:250-258`), no CHECKs on `orders.status` / quantities, currency `"980"` vs
`"UAH"` (`schema.rb:265,368`), redundant indexes (`schema.rb:55,129,150,195,284,297,360`).
**Acceptance criteria**
- [ ] Reversible migrations adding the FK/CHECKs; one currency representation
- [ ] Redundant indexes removed after checking `EXPLAIN` on realistic data

---

## Testing

### 20. Cover failure branches of services and untested policies
**Labels:** `testing`, `good first issue`  · **Effort:** M
**Body:** no own specs for ~50 files (list in AUDIT_REPORT M-11), e.g. `questions/create_service`, `accounts/*`, `moderation/*`,
`events/create_draft|submit`, `organization_policy`. Low coverage: `question_mailer.rb` 22 %, `notify_job.rb` 40 %, `user_mailer.rb` 47 %.
**Acceptance criteria**
- [ ] A negative test per `Failure` branch (start with questions/answers/accounts)
- [ ] `enable_coverage :branch` and `minimum_coverage 90` in SimpleCov; CI fails below the threshold

### 21. Fix duplicate FactoryBot traits and Rack deprecation noise
**Labels:** `testing`, `tech-debt`, `good first issue`  · **Effort:** S
**Body:** `spec/factories/users.rb:27,35` (`:moderator` twice), `spec/factories/events.rb:18,37` (`:published` twice); `:unprocessable_entity`
is deprecated (11 usages in `app/`).
**Acceptance criteria**
- [ ] Duplicates removed; `:unprocessable_content` used; spec output has no deprecation warnings

---

## API documentation

### 22. Document orders, tickets, reviews and Q&A in Swagger and check the file in CI
**Labels:** `docs`, `devops`  · **Effort:** L
**Body:** 83 route operations vs 57 documented; missing: reviews, questions/answers/hide, orders, ticket show/my. `.gitignore:133` ignores
`api/swagger/`; CI has no swagger step (see #109).
**Acceptance criteria**
- [ ] rswag specs for the missing endpoints with 200/201/401/403/404/422 responses and at least one `examples` entry per resource
- [ ] `swagger/v1/swagger.yaml` committed; CI step regenerates and fails on `git diff`
- [ ] Every protected operation declares `security`

---

## Documentation (see DOCS_REVIEW.md)

### 23. Fix the broken links in `docs/README.md`
**Labels:** `docs`, `good first issue`  · **Effort:** S
**Body:** `docs/README.md:10,13,16,22` link to `EnvironmentSetup.md`, `EnvironmentVariables.md`, `Database.md`, `UserStories.md`; the real files are
`SETUP.md`, `ENV_VARS.md`, `DATABASE.md`, `USER_STORIES.md`. Also replace `YOUR_USERNAME` (`docs/README.md:31`, `docs/SETUP.md:74`, `README.md:90`)
and add the three missing docs to the index.
**Acceptance criteria**
- [ ] All links resolve; no placeholders

### 24. Update setup instructions (Ruby, Rails, PostgreSQL, step order)
**Labels:** `docs`, `good first issue`  · **Effort:** S
**Body:** `README.md:28-42` and `docs/SETUP.md:11-23` say Ruby 3.3.0 (`.ruby-version` is 4.0.10); `gem install rails` is unnecessary; PostgreSQL 18 vs 17 in
`compose.yaml:46`; `.env` is copied after `db:setup` (`README.md:98-110`); Node.js listed but unused. Keep one copy of the setup guide and link to it.
**Acceptance criteria**
- [ ] A fresh clone can run `bundle exec rspec` by following only the README (tested by a teammate)

### 25. Refresh `docs/API.md`, `DATABASE.md`, `ENV_VARS.md` and the status-transition doc
**Labels:** `docs`  · **Effort:** M
**Body:** all discrepancies D-6…D-31 in DOCS_REVIEW (status paragraph, error codes, `data` envelope, seeds claim, `avatar` helper, undocumented env
variables incl. `JWT_APPEAL_TTL`, `FRONTEND_URL`, `SMTP_*`, `MODERATOR_PASSWORD`, `EVENT_MEDIA_*`, `event-status-transitions.md:9-10` endpoints now exist).
**Acceptance criteria**
- [ ] Each discrepancy fixed or explicitly marked "planned"
- [ ] Requirements document gets a banner explaining what is not implemented (refresh tokens, payments, ownership transfers)

### 26. Add an ERD source and the missing core documents
**Labels:** `docs`  · **Effort:** M–L
**Body:** ERD is an external dbdiagram link (`docs/DATABASE.md:178`). Add `docs/architecture/erd.mmd` (Mermaid or generated with `rails-erd`), plus
`authentication.md`, `roles-and-permissions.md`, `testing.md`, `deployment.md`, `CHANGELOG.md` (proposed layout in DOCS_REVIEW §10).
**Acceptance criteria**
- [ ] Diagram committed in an editable format and matches `db/schema.rb`
- [ ] Documents linked from `docs/README.md`

### 27. Replace `api/README.md` stub and add CONTRIBUTING + issue templates
**Labels:** `docs`, `good first issue`  · **Effort:** S
**Body:** `api/README.md` is the Rails template. Add `CONTRIBUTING.md` (branching, Conventional Commits, how to run rspec/rubocop/brakeman),
`.github/ISSUE_TEMPLATE/bug.yml` + `feature.yml`, and extend the PR template with "docs updated", "tests added", "screenshots/curl".
**Acceptance criteria**
- [ ] Files exist and are linked from the root README

### 28. Docs CI: link checker and Markdown lint
**Labels:** `docs`, `devops`  · **Effort:** S–M
**Body:** add a GitHub Actions job on `docs/**` and `*.md` using `lychee` and `markdownlint`.
**Acceptance criteria**
- [ ] Job passes on `main`, fails on a broken relative link

### 29. Triage the issue tracker and backlog
**Labels:** `docs`, `good first issue`  · **Effort:** S–M
**Body:** 31 open issues, many for merged work (#37–45, #52–62, #71); empty user-story bodies (#77, #144–153);
`docs/come2kids-backend-backlog.md` has 215 unchecked tasks.
**Acceptance criteria**
- [ ] Finished issues closed with a link to the PR; open stories have acceptance criteria
- [ ] Decision recorded: backlog file retired in favour of GitHub Projects (or ticked and kept current)

### 30. Implement or de-scope the monobank payment flow
**Labels:** `enhancement`, `docs`  · **Effort:** L
**Body:** requirements EPIC-8 (webhook `…Requirements.md:352`, `Payment` entity `:447`) have no code (`grep -ri monobank api/app` is empty);
priced orders stay `pending` until expiry. Needs a decision from the team.
**Acceptance criteria**
- [ ] Either the flow is implemented with signature verification, or the docs state clearly that only free tickets are supported
