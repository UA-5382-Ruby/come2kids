
# Project audit: December 2026

Audited commit: `3c82f2404cfe648ea537fb0df3417ee370f47631` (`main`).

> **Limits of this audit:** findings come from reading the source. Test, lint, scan and build results come from **GitHub Actions logs**, not from commands run by the auditor. The code could not be cloned, so no finding is "Verified", the Compose stack was not started and the Swagger file was not generated.

## Phases

| Phase | Report | State |
| --- | --- | --- |
| 0 | [Baseline](00-baseline.md) | Done (code reading) |
| 1 | [Security](01-security.md) | Done (code reading) |
| 2 | [Domain](02-domain.md) | Done (code reading) |
| 3 | [Rails](03-rails.md) | Done, except a full unused code search |
| 4 | [Quality](04-quality.md) | CI results and code reading; Swagger file not generated |
| 5 | [Frontend](05-frontend.md) | Done, except accessibility testing in a browser |
| 6 | [DevOps and docs](06-devops-docs.md) | Partial: stack not started |

## Verdict

**More preparation needed: 48 %.** Three Blockers are open, so the verdict could not be "ready" in any case.

The team shows real skills: locking, idempotency, policies, service objects and 1005 passing backend examples. The main gaps are authorization on Q&A, payment edge cases and an unfinished web application with a broken purchase button. The three Blockers are small to fix.

| Area | Weight | Score (0-5) | Points | Why |
| --- | --- | --- | --- | --- |
| Rails, database and business logic | 35 % | 2.5 | 17.5 | Good structure; several payment and stock defects |
| Security and authorization | 20 % | 1.5 | 6 | Three Blockers |
| Backend tests and API documentation | 20 % | 3 | 12 | 96 % line coverage; no concurrency tests; failure-case and specification gaps |
| Frontend | 15 % | 2.5 | 7.5 | Sound base; purchase broken, many placeholders |
| Docker, CI, documentation and process | 10 % | 2.5 | 5 | Useful CI; setup and docs problems |
| **Total** | 100 % | | **48 %** | |

## Finding counts

| Blocker | Major | Minor | Idea |
| --- | --- | --- | --- |
| 3 | 31 | 47 | 4 |

## Progress since the previous audit

Of 63 earlier findings: 6 Fixed, 48 Still open, 7 Partially fixed, 2 Obsolete. Payments, ownership transfers and the web application are new. Details: [baseline](00-baseline.md).

## Blockers

| ID | Problem | Details |
| --- | --- | --- |
| SEC-1 | Public Q&A exposes users' personal data | [Security](01-security.md#findings) |
| SEC-2 | Seeding can create a moderator with a password visible in the repository | [Security](01-security.md#findings) |
| SEC-14 | Any signed-in user can use the moderator question list | [Security](01-security.md#findings) |

## Major findings

| ID | Problem | Details |
| --- | --- | --- |
| SEC-3 | Sidekiq Web open when credentials are unset | [Security](01-security.md#findings) |
| SEC-4 | JWT secret fallback; secret not passed by Compose | [Security](01-security.md#findings) |
| SEC-5 | Password reset does not revoke sessions | [Security](01-security.md#findings) |
| SEC-6 | Rate limit only on login | [Security](01-security.md#findings) |
| SEC-7 | Unscoped parent lookups | [Security](01-security.md#findings) |
| DOM-1 | Failed payments keep stock reserved | [Domain](02-domain.md#findings) |
| DOM-2 | Late payment can oversell | [Domain](02-domain.md#findings) |
| DOM-3 | Reservation can be released twice | [Domain](02-domain.md#findings) |
| DOM-4 | Reconciliation skips expired orders | [Domain](02-domain.md#findings) |
| DOM-5 | Parallel retries can create two invoices | [Domain](02-domain.md#findings) |
| DOM-6 | Payment retry can allow a double charge | [Domain](02-domain.md#findings) |
| DOM-7 | Ticket sale window not enforced | [Domain](02-domain.md#findings) |
| DOM-8 | Deleted events can still be paid for | [Domain](02-domain.md#findings) |
| DOM-9 | Revision can turn a price into 0 | [Domain](02-domain.md#findings) |
| DOM-10 | Wrong moderation pages served from cache | [Domain](02-domain.md#findings) |
| DOM-11 | Outbox scans everything and can send twice | [Domain](02-domain.md#findings) |
| RAILS-1 | Inconsistent error format and codes | [Rails](03-rails.md#findings) |
| RAILS-4 | Public organization list bugs | [Rails](03-rails.md#findings) |
| QA-1 | Critical classes without dedicated specs | [Quality](04-quality.md#findings) |
| QA-2 | Most policies without specs | [Quality](04-quality.md#findings) |
| QA-3 | API specification not checked in CI | [Quality](04-quality.md#findings) |
| QA-4 | `bin/ci` runs the wrong test command | [Quality](04-quality.md#findings) |
| QA-6 | No concurrency tests | [Quality](04-quality.md#findings) |
| QA-7 | Payment and Q&A failure cases untested | [Quality](04-quality.md#findings) |
| FE-1 | Buy button calls a route that does not exist | [Frontend](05-frontend.md#findings) |
| FE-2 | TypeScript `strict` not enabled | [Frontend](05-frontend.md#findings) |
| FE-3 | Wrong author names; e-mail shown publicly | [Frontend](05-frontend.md#findings) |
| FE-4 | Unsubscribe link leads to a placeholder | [Frontend](05-frontend.md#findings) |
| OPS-1 | Compose lacks payment variables; orders can fail | [DevOps](06-devops-docs.md#findings) |
| OPS-2 | Uploads are not persisted | [DevOps](06-devops-docs.md#findings) |
| OPS-3 | Ruby versions disagree | [DevOps](06-devops-docs.md#findings) |

## Project strengths

- Row locks, an advisory lock and idempotency keys protect reservations.
- Atomic check-in and database constraints for key rules.
- Pundit with `verify_authorized`; organizer records loaded through their organization.
- Hashed single-use tokens and signature-checked webhooks.
- Transactional e-mail outbox and after-commit side effects.
- Broad tests (backend 1005 examples, frontend 918) and useful CI for both applications.
- One axios client, careful route guards and matching uk/en keys.

## Improvement roadmap

**Now**
1. Fix SEC-1, SEC-14 and SEC-2; change any already deployed default password.
2. Fix the purchase button and author names (FE-1, FE-3).
3. Fix payment and stock defects DOM-1 to DOM-8, each with a test.
4. Fix DOM-9, OPS-1 and SEC-4.

**Next**
1. SEC-3 and SEC-5 to SEC-7; FE-4 and TypeScript `strict`.
2. One error format; scoped lookups; policy and service specs.
3. Swagger in CI with generated frontend types, persistent storage, one Ruby version.

**Later**
1. Refunds and the remaining pages.
2. Clean up duplicates and Minor findings.
3. Full purchase E2E test and the Rails ideas.

## Topics to study

Payment state machines and webhooks; idempotency; PostgreSQL row and advisory locks; Pundit scopes; safe serialization of personal data; token revocation; transactional outbox; Rails cache keys; TypeScript `strict`; keeping frontend and API contracts in sync.

## Interview questions

1. Two users buy the last ticket at once. Which lock prevents overselling, and where could it still happen?
2. What does the idempotency key protect, and what does it not protect?
3. A success webhook arrives after the reservation expired. What should happen?
4. Why must releasing a reservation be idempotent?
5. How does `authorize` differ from `policy_scope`? Where would a scope help here?
6. Why is reusing one user blueprint for public and private responses risky?
7. How would you revoke a JWT before it expires?
8. What is a transactional outbox, and how can two workers claim rows safely?
9. Which values must be part of a cache key for a paginated list?
10. Why is check-in written as one conditional `UPDATE`?

## Next steps

Not done because cloning the repository was not permitted:

1. Reproduce the three Blockers, FE-1 and the payment findings with temporary tests (do not commit them).
2. Run `bundle exec rake rswag:specs:swaggerize` and compare the specification with the routes.
3. Start the Compose stack following `docs/SETUP.md`, building the images.
4. Run the project checks locally, search for unused code and test accessibility in a browser.

Also not done:

- `deploy.yml` and `database.yml`: reading them was not permitted.
- Opening the pull request and committing by phase: the repository is read-only for this session.

**Before publishing:** no secret scanning tool was available and a check of these reports for sensitive values was denied. Check them by hand.

This repository may be public. Consider fixing, or privately reporting, the three Blockers **before** publishing these reports.
