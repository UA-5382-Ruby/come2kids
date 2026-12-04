# come2kids — Action Plan

Effort: **S** ≤ half a day · **M** 1–2 days · **L** > 2 days. IDs link to [AUDIT_REPORT.md](AUDIT_REPORT.md) (finding ids) and
[DOCS_REVIEW.md](DOCS_REVIEW.md) (doc ids). Matching issue drafts are in [SUGGESTED_ISSUES.md](SUGGESTED_ISSUES.md).
Tip: every item should land as its own small PR with a test that fails before the fix.

## Stage 1 — Immediately (security and bugs)

- [x] **Make the production Docker image build again (libffi) and build it in CI** — S — *done in this PR* — [H-7](AUDIT_REPORT.md#h-7-the-production-docker-image-cannot-be-built--fiddle-needs-libffi-verified)
- [ ] **Stop leaking author e-mail/phone/birth date in public Q&A** — S — [C-1](AUDIT_REPORT.md#c-1-public-qa-endpoints-expose-personal-data-of-every-author-verified)
- [x] **Fix 500 on guest `GET /questions` for authors with an avatar** (same PR as above is fine) — S — *done in this PR* — [H-6](AUDIT_REPORT.md#h-6-guest-get-questions-returns-500-once-any-author-has-an-avatar-verified-in-the-test-environment)
- [x] **Replace undefined `ErrorCodes::VALIDATION_ERROR` + add negative specs** (blank question/answer → 422) — S — *done in this PR* — [H-4](AUDIT_REPORT.md#h-4-an-empty-question-or-answer-crashes-with-http-500--errorcodesvalidation_error-does-not-exist-verified)
- [ ] **Make Sidekiq Web fail closed** (no credentials → not mounted in production) — S — [H-1](AUDIT_REPORT.md#h-1-sidekiq-dashboard-is-open-when-the-credentials-are-not-configured-verified)
- [ ] **Make `JWT_SECRET` mandatory in production; fix `.env.example` (`RAILS_ENV`, placeholder secret, `JWT_SECRET`)** — S — [H-3](AUDIT_REPORT.md#h-3-envexample-ships-predictable-secrets-and-production-defaults-jwt-falls-back-to-secret_key_base)
- [ ] **Guard destructive seeds (reference vs demo data, no known passwords in production)**; verify what `db:prepare` does on an empty production DB — S–M — [H-2](AUDIT_REPORT.md#h-2-seeds-are-destructive-unguarded-and-create-known-password-accounts)
- [ ] **Use `publicly_visible` scopes for Q&A targets** (draft events / blocked orgs → 404), also in the review controllers — S — [H-5](AUDIT_REPORT.md#h-5-questions-can-be-listed-and-created-for-draft-events-and-blocked-organizations-verified)
- [ ] **Return 400 instead of 500 for malformed `limit`, `offset`, `search[]`, `locale[x]`, `user=str`** — S — [M-1](AUDIT_REPORT.md#m-1-malformed-query-parameters-cause-500s-verified)
- [ ] **Docs: fix the 4 broken links in `docs/README.md` and the Ruby version in the setup guides** (quick wins that unblock newcomers) — S — [DOCS_REVIEW D-1, D-2](DOCS_REVIEW.md#3-accuracy-docs-vs-code)

## Stage 2 — Next sprint

- [ ] **Invalidate JWTs on password reset/block (`token_version`), validate password before consuming the reset token** — M — [M-2](AUDIT_REPORT.md#m-2-password-reset-burns-the-token-on-a-weak-password-and-does-not-revoke-sessions-verified)
- [ ] **Throttle register / reset / question / order creation; stop e-mail enumeration; confirm a shared cache store in production** — M — [M-3](AUDIT_REPORT.md#m-3-rate-limiting-only-covers-login-user-enumeration-via-registration-and-manager-lookup)
- [ ] **Production hardening: `force_ssl`, `config.hosts`, persistent storage volume / S3, real `deploy.yml` or remove Kamal** — M — [M-4](AUDIT_REPORT.md#m-4-production-hardening-is-commented-out-uploads-are-not-persisted)
- [ ] **One error format and one success envelope across all controllers; stop echoing ActiveRecord messages** — M — [M-5](AUDIT_REPORT.md#m-5-three-different-errorresponse-formats)
- [ ] **Public organizations list: correct `total`, escape `LIKE`, use `paginate_collection`, drop duplicate `set_locale`** — S–M — [M-6](AUDIT_REPORT.md#m-6-public-organizations-list-wrong-total-unescaped-like-duplicated-locale-logic)
- [ ] **Document the missing endpoints in rswag (orders, tickets, reviews, Q&A), commit `swagger.yaml`, check it in CI** — L — [M-7](AUDIT_REPORT.md#m-7-swagger-is-not-part-of-the-workflow-and-a-third-of-the-api-is-undocumented)
- [ ] **Fix `bin/ci` (RSpec instead of Minitest), Dockerfile Ruby version, enable random spec order, commit `.rspec`** — S — [M-8](AUDIT_REPORT.md#m-8-binci-runs-minitest-which-the-project-does-not-use-local-setup-is-not-reproducible)
- [ ] **Make the two irreversible migrations explicit (`down`), keep reference data in seeds** — S — [M-9](AUDIT_REPORT.md#m-9-migrations-irreversible-and-data-changing)
- [ ] **Policy clean-up: constants instead of `Role.find_by`, delete dead methods, authorize in `QuestionsController`** — S — [M-10](AUDIT_REPORT.md#m-10-authorization-code-smells)
- [ ] **Add specs for service failure branches and untested policies; enable branch coverage + `minimum_coverage 90`** — M — [M-11](AUDIT_REPORT.md#m-11-tests-miss-the-failure-paths-that-actually-broke-see-h-4-h-6)
- [ ] **Repository hygiene: close finished issues, add bodies to user stories, add `CONTRIBUTING.md`, issue templates, richer PR template** — S–M — [M-13](AUDIT_REPORT.md#m-13-repository-process-stale-issues-and-missing-community-files)
- [ ] **Docs: reconcile `API.md`, `ENV_VARS.md`, `DATABASE.md`, `event-status-transitions.md` with code (D-6…D-31); document all env variables** — M — [DOCS_REVIEW §3](DOCS_REVIEW.md#3-accuracy-docs-vs-code)
- [ ] **Docs: replace `api/README.md` stub; unify README/SETUP duplication; replace `YOUR_USERNAME`** — S — [DOCS_REVIEW §5–6](DOCS_REVIEW.md#5-duplication-and-conflicts)

## Future improvements

- [ ] **Decide and document the session model (refresh tokens vs. 15-minute re-login; revocation)** — M — [AUDIT_REPORT §Category notes → Security](AUDIT_REPORT.md#2-security), [DOCS_REVIEW D-25](DOCS_REVIEW.md#3-accuracy-docs-vs-code)
- [ ] **Implement the monobank payment flow, or mark it "not implemented" in the docs** — L — [M-12](AUDIT_REPORT.md#m-12-order-flow-stops-before-payment-needs-verification-against-the-requirements)
- [ ] **Docs restructure (target tree), ERD source in the repo, ADRs, CHANGELOG, `SECURITY.md`, `CODEOWNERS`** — L — [DOCS_REVIEW §9–10](DOCS_REVIEW.md#10-proposed-target-structure)
- [ ] **Docs CI: link checker + markdownlint + "swagger is current" check** — S–M — [DOCS_REVIEW §8](DOCS_REVIEW.md#8-maintainability)
- [ ] **Schema hardening: FK `order_items.ticket_type_id`, CHECKs on order tables, one currency format, drop redundant indexes (verify with `EXPLAIN`)** — S–M — [L-5](AUDIT_REPORT.md#l-5-schema-nits)
- [ ] **Remove unused gems and stray files (`api/errors/`, `api/docker-compose.yml`, `user_serializer.rb`, dev route, AR-encryption config, bundler-audit placeholder)** — S — [L-2](AUDIT_REPORT.md#l-2-unused-or-questionable-gems), [L-3](AUDIT_REPORT.md#l-3-dead-or-stray-code-and-config)
- [ ] **Localization clean-up: one default locale, strings in `config/locales`, English comments** — S–M — [L-4](AUDIT_REPORT.md#l-4-localization-inconsistencies)
- [ ] **Smaller API-design items: unsubscribe via POST/confirm, per-user idempotency keys, `:unprocessable_content`, pin Actions by SHA, duplicate factory traits** — S — [L-6](AUDIT_REPORT.md#l-6-smaller-security-and-api-design-points)
- [ ] **Team habits: Conventional Commits, PRs under ~400 lines, fewer merge commits** — S — [L-1](AUDIT_REPORT.md#l-1-commit-and-pr-hygiene)
- [ ] **Add the Bullet gem (N+1 guard) to the test group; add a Docker build job and a MongoDB service to CI** — M — [AUDIT_REPORT §Category notes → Database / CI](AUDIT_REPORT.md#3-database)
