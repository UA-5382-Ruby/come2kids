# Phase 3: Rails architecture and API

All findings are **Code reading**. Paths are under `api/app/` unless they start with `api/`.

The controllers that were read are mostly small and delegate to services and Blueprinter. The main weakness is inconsistency: several ways to report an error and to structure a service.

## Findings

| ID | Severity | Evidence | Location | Risk | Recommended fix | Effort |
| --- | --- | --- | --- | --- | --- | --- |
| RAILS-1 | Major | Code reading | `controllers/concerns/error_handling.rb:32,79`, `controllers/api/v1/users_controller.rb:25-26`, `auth/reset_passwords_controller.rb:17-27`, `organizations/managers_controller.rb:91-104`, `public/organizations_controller.rb:51-52` | Several error shapes and many codes missing from `Api::ErrorCodes`, so clients need special cases | One renderer and one code list (see below) | M |
| RAILS-2 | Minor | Code reading | `errors/api_error.rb:3`, `errors/api/application_error.rb:4` | Two error classes; services mix exceptions, `Failure` symbols, `ActiveModel::Errors` and error objects | Keep `Api::ApplicationError` and one service result convention | M |
| RAILS-3 | Minor | Code reading | `controllers/api/v1/events_controller.rb:74-80`, `categories_controller.rb:20-26`, `public/organizations_controller.rb:58-61` | Locale selection is copied three times and behaves differently | Use the existing locale concern | S |
| RAILS-4 | Major | Code reading | `controllers/api/v1/public/organizations_controller.rb:28,59-60,64,82-88` | `total` ignores search; `ILIKE` input is not escaped; negative or non-string parameters can cause 500 | Use `paginate_collection` and `sanitize_sql_like`, and validate parameters | S |
| RAILS-6 | Minor | Code reading | `controllers/api/v1/users_controller.rb:46-56` | `avatar_url` is listed in `as_json(only:)`, but that column was removed; `only` does not call methods | Use a profile blueprint | S |
| RAILS-7 | Minor | Code reading | `api/errors/api_error.rb:1`, `api/docker-compose.yml:1`, `api/app/serializers/user_serializer.rb:3`, `api/Gemfile:28,53,89`, `services/events/participants.rb:34-36`, `services/events/ticket_demand.rb:35-37` | Duplicate file, extra Compose file, leftover table checks, unused `solid_cache` and other suspect gems | Remove after confirming with tests | S |
| RAILS-8 | Minor | Code reading | `policies/organization_policy.rb:50-55` (approximate) | Unused predicate methods and role queries in the policy | Delete them and use role constants | S |
| RAILS-9 | Minor | Code reading | `services/payments/apply_status.rb:72-89`, `services/emails/enqueue_purchase.rb:18-28` | A job is enqueued inside a transaction; a rescued database error there can leave the transaction unusable | Enqueue after commit; use `insert_all` with a unique key | S |
| RAILS-10 | Minor | Code reading | `services/moderation/action.rb:25-26`, `services/ownership_transfers/create.rb:30-31` | `rescue StandardError` turns programming errors into ordinary results | Rescue only expected error classes | S |
| RAILS-11 | Minor | Code reading | `services/tokens/password_reset.rb:11-57`, `services/tokens/email_confirmation.rb:11-61` | Almost identical token code | Extract one class, or use `generates_token_for` | S |
| RAILS-12 | Minor | Code reading | `controllers/api/v1/organizations/events_controller.rb:142-156`, `images_controller.rb:46-60` | The same validation renderer is written twice; the two review controllers also repeat each other | Move to a concern | S |
| RAILS-13 | Minor | Code reading | `models/company_member.rb:11`, `controllers/api/v1/auth_controller.rb:23,29,53,58` | Messages are hard-coded in one language | Move them to locale files | S |
| RAILS-14 | Idea | Code reading | `services/tokens/password_reset.rb:19-41` | Custom token storage needs its own maintenance | `generates_token_for` can replace parts of it | M |
| RAILS-15 | Idea | Code reading | `models/event.rb:4,28-48` | Hand-written status scopes and predicates | Use a string-backed `enum` | S |
| RAILS-16 | Idea | Code reading | `api/spec/mailers/previews/event_mailer_preview.rb:1` | Only the event and moderation mailers have previews | Add previews for the other mailers | S |
| RAILS-17 | Idea | Code reading | `services/payments/apply_status.rb:34-91` | Payment events are only visible in logs | Publish `ActiveSupport::Notifications` events | S |
| RAILS-18 | Minor | Code reading | `api/config/routes.rb:175-179` | A development route points to `Api::V1::Dev::TokensController`, which does not exist | Remove the route or add the controller | S |

RAILS-5 was withdrawn: `ApplicationController` includes `ActiveStorage::SetCurrent`, a spec covers the avatar URL, and the CI test run passes.

### Error codes written as string literals

`PARAMETER_MISSING`, `VALIDATION_ERROR` (the list defines `VALIDATION_FAILED`), `REVIEW_ALREADY_EXISTS`, `TICKET_REQUIRED`, `EVENT_NOT_ENDED`, `ATTENDANCE_REQUIRED`, `IDEMPOTENCY_CONFLICT`, `EVENT_SOLD_OUT`, `PAYMENT_INVOICE_FAILED`, `UNPROCESSABLE_ENTITY`, `ALREADY_OWNER`, `USER_NOT_FOUND`, `ALREADY_MEMBER`, `CANNOT_ADD_OWNER`, `NOT_A_MEMBER`, `CANNOT_REMOVE_OWNER`, and literal `NOT_FOUND` and `INTERNAL_SERVER_ERROR`.

## Rails feature table

| Feature | Verdict | Reason |
| --- | --- | --- |
| Active Job (over direct Sidekiq) | Used | Jobs inherit `ApplicationJob` with the Sidekiq adapter; keep this |
| Action Mailer | Used | Delivery job hides arguments from logs |
| Mailer previews | Recommended | Missing for several mailers (RAILS-16) |
| Active Storage | Used | Add persistent storage (OPS-2) |
| Action Cable | Not needed | No real-time requirement was seen |
| Caching | Used | Redis cache; fix moderation keys (DOM-10) |
| I18n | Used | Finish hard-coded messages |
| Credentials | Recommended | Secrets come from ENV; document one approach |
| Active Record encryption | Not needed yet | Keys are configured but no model uses `encrypts` (SEC-15) |
| Rate limiting | Used partly, recommended | Login only (SEC-6) |
| Instrumentation | Used partly | Structured `App::Log` and `Rails.error.report`; add events for payments |

## REST design

Routes are mostly resourceful. Exceptions: organizations have two URL families (`public/organizations` for the list, `organizations/:id` for the cabinet), and `GET subscriptions/unsubscribe` changes data.

## Not assessed

A complete search for unused code.

## Good solutions

- Thin controllers with service objects for state changes.
- A pagination concern with an allow-list for sorting and a maximum page size.
- One base class for moderation actions, with after-commit side effects.
- A query object for the catalog with escaped search and preloading.
- Sensitive keys are removed from activity log metadata.

