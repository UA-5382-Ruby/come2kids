# Phase 4: Tests and API documentation

All findings are **Code reading**. Only selected spec files were read.

## Command results

No command was run by the auditor. The results below come from **GitHub Actions logs** (CI Rails run 51294142201, commit `0cc447db`, which differs from the audited commit only in the Copilot setup workflow).

| Command (in `api/`) | CI result |
| --- | --- |
| `bin/rubocop` | Pass |
| `bin/brakeman` | 0 errors, 0 security warnings |
| `bin/bundler-audit` | No vulnerabilities |
| `bundle exec rspec` | **1005 examples, 0 failures; line coverage 95.97 %** (4745/4944) |
| `bundle exec rake rswag:specs:swaggerize` | Not part of CI; not run |

Coverage is high, but it did not catch SEC-14 or the payment edge cases: tests check mostly the allowed user and the normal path.

## Findings

| ID | Severity | Evidence | Location | Risk | Recommended fix | Effort |
| --- | --- | --- | --- | --- | --- | --- |
| QA-1 | Major | Code reading | `api/app/services/orders/release_reservation.rb:15` | No dedicated spec for critical classes (list below). Request specs run many of these lines, but failure and repeat cases such as DOM-1 to DOM-6 are missed | Add unit specs for failure, repeat and parallel cases | M |
| QA-2 | Major | Code reading | `api/app/policies/organization_policy.rb:1` | Only application, event, order and ticket policies have specs | Add a spec for each policy, including users of another organization | M |
| QA-3 | Major | Code reading | `.github/workflows/rails-ci.yml:121-127` | The API specification is not generated or checked in CI, so the frontend contract can drift | Run swaggerize in CI, upload the file and check frontend types against it | M |
| QA-4 | Major | Code reading | `api/config/ci.rb:12-13` | `bin/ci` runs `rails test` (the project uses RSpec) and then re-runs the destructive seeds | Call `bundle exec rspec` and remove the seed step | S |
| QA-6 | Major | Code reading | `api/spec/requests/api/v1/orders_spec.rb:5`, `.../organizations/events/check_ins_spec.rb:5` | A code search of `api/spec` found no test that runs two requests or threads at once, so the locking is unproven | Add concurrency tests for reservation, payment creation and check-in | M |
| QA-7 | Major | Code reading | `api/spec/requests/api/v1/orders/payments_spec.rb:5-24`, `questions_and_answers_spec.rb:16-125` | The payment request spec has no 401, 404 or 422 case; the Q&A spec has no 401 or 404 case | Add these cases for both APIs | S |
| QA-8 | Minor | Code reading | `api/config/routes.rb:98,100,109-110,128-157,167-168` | 26 API operations have no rswag declaration (list below), including orders and payments, so clients cannot rely on the specification (see [FE-1](05-frontend.md#findings)) | Add rswag specs, starting with orders, payments, Q&A and reviews | M |
| QA-5 | Minor | Code reading | `.github/workflows/rails-ci.yml:125-127` | Coverage is printed but has no minimum, and branch coverage is not reported | Enable branch coverage and a minimum | S |

### Critical classes without a matching spec file

- Orders: `release_reservation`, `issue_tickets`
- Payments: `signature_verifier`, `process_webhook_job`
- Events: `create_draft`, `submit`, `update_draft`, `delete_or_cancel`, media services
- Moderation: the decide, block organization and unblock actions
- Organizations: create, add manager, remove manager, upload logo
- Ownership transfers: `cancel`, `decline`
- Others: `subscriptions/create`, `subscriptions/enqueue`, `subscriptions/notify_job`, token services, account services
- Models: organization, company member, role, category, payment, appeal, ownership transfer, e-mail outbox

## Tests to add first

| Case | Covers |
| --- | --- |
| Failed payment followed by expiry releases stock once | DOM-1, DOM-3 |
| Success after expiry does not oversell | DOM-2 |
| Two buyers for the last ticket; two requests with one key | DOM-5 |
| Purchase outside the sale window returns 422 | DOM-7 |
| Anonymous Q&A response contains only allowed keys | SEC-1 |
| Ordinary user gets 403 on `moderation/questions` (`questions_and_answers_spec.rb:117-125` tests only a moderator) | SEC-14 |
| Draft or blocked parent returns 404 | SEC-7 |
| 401 and 403 for every organizer and moderation action | QA-2 |

### Status codes missing from request specs

This comes from a text scan of each request spec for status codes and names. It shows that a case is absent from a file, not that the cases present are complete.

| Spec | Not found |
| --- | --- |
| `orders/payments_spec.rb` | 401, 404, 422 |
| `questions_and_answers_spec.rb` | 401, 404 |
| `organizations_managers_spec.rb` | 401 |
| `ownership_transfer_actions_swagger_spec.rb` | 401 (also check `ownership_transfers_spec.rb`) |
| `moderation/events_spec.rb`, `moderation/users_spec.rb` | 404 |

Some of these may be covered by service or controller specs. `orders_spec.rb`, the review specs and the cabinet specs cover all four codes or most of them.

## API documentation

Compared by reading the `path` blocks in the request specs with `api/config/routes.rb`. `PUT`/`PATCH` pairs count once; the development-only route is left out.

| Area | Operations without an rswag declaration |
| --- | --- |
| Orders and payments | `POST /events/{id}/orders`, `GET /orders/my`, `GET /orders/{id}`, `POST /orders/{id}/payments`, `POST /payments/monobank/webhook` |
| Tickets | `GET /tickets/my`, `GET /tickets/{id}` |
| Reviews | `GET` and `POST` for event and organization reviews; `PATCH` and `DELETE` of both review types |
| Questions | `GET` and `POST` on events, organizations and `/questions`; `DELETE /questions/{id}`; `PATCH .../hide`; `POST .../answers` |
| Moderation | `GET /moderation/questions`, `GET /moderation/activity-logs` |

All paths start with `/api/v1`.

- Response mismatches were **not verified**: that needs the generated file.
- `api/swagger/` is git-ignored. To get the specification: run the swaggerize command above, then use Swagger UI, which is mounted only in development and test (`api/config/routes.rb:7-10`).

## Good solutions

- Broad request, service, job and mailer specs, with factories and shared authorization examples.
- A fake Monobank client keeps payment tests offline.

