
# Phase 1: Security

All findings are **Code reading**. No project command was run by the auditor. Paths are under `api/` unless stated.

## Findings

| ID | Severity | Evidence | Location | Risk | Recommended fix | Effort |
| --- | --- | --- | --- | --- | --- | --- |
| SEC-1 | **Blocker** | Code reading | `app/controllers/api/v1/questions_controller.rb:6,9-17`; `app/serializers/api/question_blueprint.rb:9`, `answer_blueprint.rb:9`, `user_blueprint.rb:7-8` | Event, organization and platform question lists need no login and embed the full user blueprint, so anonymous visitors receive authors' contact and profile data. The web UI also shows an author's e-mail as the display name ([FE-3](05-frontend.md#findings)) | Add a public author view with only id, name and avatar. Add a request spec that lists the allowed keys | S |
| SEC-14 | **Blocker** | Code reading | `app/controllers/api/v1/moderation/questions_controller.rb:7,9-17`; `moderation/base_controller.rb:10`; `config/routes.rb:98` | The moderator question list only checks login: authorization is skipped and never performed. Any signed-in user can list all platform questions, **including hidden ones**, with authors' full profiles | Authorize with a moderation policy, remove the skip, and add a 403 request spec | S |
| SEC-2 | **Blocker** | Code reading | `db/seeds.rb:53-60,63-70,159-166`; `bin/docker-entrypoint:4-6` | `db:prepare` seeds a newly initialised database (Rails behaviour, not executed here). The moderator gets a default password that is visible in the repository when `MODERATOR_PASSWORD` is unset, and Compose does not pass it. Demo accounts also have fixed passwords. Seeds delete data first (`:8-22`) | Never run demo seeds in production. Require the password with `ENV.fetch` without a default. Keep only reference data in normal seeds. Change any password already deployed | S |
| SEC-3 | Major | Code reading | `config/routes.rb:16-28`; `compose.yaml:39-40` (root) | Sidekiq Web is always mounted, and Basic auth is added only when both variables are set: without them it is **open**. The web container's nginx does not proxy `/sidekiq`, but any direct access to the API port reaches it | Refuse to mount it without credentials, and add a request spec for anonymous access | S |
| SEC-4 | Major | Code reading | `app/services/jwt_service.rb:8-9`; `compose.yaml:13-44` (root) | Token signing silently falls back to `secret_key_base`, and Compose does not pass `JWT_SECRET`. Env examples contain placeholder secrets that can be reused by mistake | Fail at boot without `JWT_SECRET` in production, pass it in Compose, and leave example values empty | S |
| SEC-5 | Major | Code reading | `app/services/accounts/reset_password.rb:16,21,30-32` | A password reset does not end existing sessions; revocation is only a log message. A weak new password also uses up the reset token | Validate before consuming the token. Put a `token_version` in the JWT and increase it on reset | M |
| SEC-6 | Major | Code reading | `app/controllers/api/v1/auth_controller.rb:6-10` | Only login has a rate limit. Registration, e-mail, Q&A, order and webhook requests can be flooded. Manager lookup tells whether an e-mail exists (`managers_controller.rb:93-96`) | Add `rate_limit` to these actions and return generic answers for account lookups | S |
| SEC-7 | Major | Code reading | `questions_controller.rb:63-71`, `event_reviews_controller.rb:10,22`, `organization_reviews_controller.rb:10,22`, `answers_controller.rb:10` (in `app/controllers/api/v1/`) | Draft, deleted or blocked events and organizations, and hidden questions, can be read or written to by id | Look records up through `publicly_visible` and `visible` scopes, and return 404 otherwise | S |
| SEC-8 | Minor | Code reading | `config/environments/production.rb:5-95`; `compose.yaml:106-109` (root) | The application does not set `force_ssl`, `assume_ssl` or `hosts`. Compose binds the web port to loopback and expects an external TLS proxy, which lowers the risk | Enable them and configure hosts from the environment | S |
| SEC-9 | Minor | Code reading | `app/services/payments/monobank/signature_verifier.rb:19-20,37-41` | With no configured public key, each invalid webhook signature triggers an outbound call for a new key | Throttle key refresh and rate limit the endpoint | S |
| SEC-10 | Minor | Code reading | `config/initializers/filter_parameter_logging.rb:8-10` | E-mail and tokens are filtered, but phone, birth date and names are not | Add these parameters to the filter list | S |
| SEC-11 | Minor | Code reading | `app/services/events/media/upload.rb:48` | The type check trusts the content type sent by the client. Active Storage may re-identify the file later; not verified | Sniff the bytes with Marcel, as `organizations/upload_logo.rb:26` already does | S |
| SEC-12 | Minor | Code reading | `app/policies/ticket_policy.rb:16-18` | Organization members and moderators can download a visitor's ticket PDF with its QR code | Confirm the requirement; otherwise allow only the holder | S |
| SEC-13 | Minor | Code reading | `app/controllers/concerns/error_handling.rb:63` | Raw "not found" exception messages reach clients and can show model names or queries | Return a fixed translated message | S |
| SEC-15 | Minor | Code reading | `config/application.rb:40-45` | Active Record encryption keys have fallback values committed in the repository. No model uses `encrypts` yet, so no data is affected today | Remove the fallbacks before using encryption | S |

## Route and authorization table

From `config/routes.rb`. Paths are under `/api/v1/` unless they start with `/`. "Scope" means how records are limited. No `policy_scope` call was seen.

| Routes | Login | Authorization | Scope |
| --- | --- | --- | --- |
| `POST auth/{login, register, confirm-email, resend-confirmation, forgot-password, reset-password}` | No | Skipped (fine) | Token or credentials |
| `GET events`, `events/:id`, `categories` | No | Skipped (fine) | Public records |
| `GET public/organizations`, `public/organizations/:id` | No | Skipped (fine) | `publicly_visible` |
| `GET/PUT users/me` | Yes | Skipped (fine) | `current_user` |
| `POST appeals`, `GET appeals/current` | Access or appeal token | `AppealPolicy` | Own user or owned organization |
| `GET moderation/{organizations, events, event-revisions, appeals, appeals/:id, logs, activity-logs}` | Yes | Moderation policies | Moderator: all records |
| `POST moderation/...` approve, reject, block, unblock, accept | Yes | Moderation policies | Moderator: all records |
| `GET moderation/questions` | Yes | **None** (SEC-14) | All platform questions |
| `GET organizations/my`; `POST organizations`; `GET/PUT organizations/:id` | Yes | `OrganizationPolicy`, `verify_authorized` | Not deleted |
| `PUT/DELETE organizations/:id/logo` | Yes | `authorize` | The organization |
| `GET/POST organizations/:id/events`; `PUT/DELETE .../:id`; `POST .../submit`; revision and image routes | Yes | `authorize` | Through the organization |
| `GET .../events/:event_id/tickets`; `POST .../check_ins`; `GET .../check_in_statistics` | Yes | `EventPolicy` (organization member) | Through the organization |
| `GET/POST/DELETE organizations/:id/managers` | Yes | `authorize` | Through the organization |
| `POST organizations/:id/ownership_transfers`; `DELETE ownership_transfers/:id`; `POST .../{accept, decline}` | Yes | `authorize` | Owner or recipient |
| `GET/POST events/:id/reviews`, `organizations/:id/reviews` | Only `POST` | `authorize` | **Parent unscoped** (SEC-7) |
| `PUT/DELETE reviews/:id`, `organization_reviews/:id` | Yes | `authorize` record | By id |
| `GET/POST events/:id/questions`, `organizations/:id/questions`, `questions` | Only `POST` | Skipped; create service | **Parent unscoped** (SEC-1, SEC-7) |
| `DELETE questions/:id`; `PATCH .../hide`; `POST .../answers` | Yes | Skipped; services authorize (author, moderator, owner, manager) | By id |
| `POST events/:id/orders` | Yes | `OrderPolicy` (confirmed, active) | Event by id; service checks sales |
| `GET orders/my`, `orders/:id`; `POST orders/:id/payments` | Yes | `OrderPolicy` | Own orders |
| `GET tickets/my`, `tickets/:id`, `.../qr`, `.../pdf` | Yes | `TicketPolicy` | Holder; PDF also staff (SEC-12) |
| `GET subscriptions/my`; `POST subscriptions`; `DELETE subscriptions/:id` | Yes | `SubscriptionPolicy` | Own |
| `GET subscriptions/unsubscribe` | Signed token | Skipped (fine) | Token; changes data on `GET` |
| `POST payments/monobank/webhook` | Signature | Skipped (fine) | Invoice id |
| `POST dev/confirmation-token` (development) | - | - | Controller missing (RAILS-18) |
| `GET /up` | No | - | - |
| `/sidekiq` | Basic auth if configured | - | See SEC-3 |
| `/api-docs` (development, test) | No | - | - |

## Personal data in public responses

| Endpoint group | Result |
| --- | --- |
| Questions and answers | **Leaks profile data** (SEC-1) |
| Reviews | Good: only id and names of the author |
| Events (nested organization and ticket types) | Good: no personal data |
| Public organizations | Organization contact e-mail and phone, which is intended business data |

## Good solutions

- The JWT algorithm is fixed on decode, and `iss` and `exp` are checked (`jwt_service.rb:39-47`).
- Blocked users get a separate, limited appeal token.
- Reset and confirmation tokens are random, stored hashed, single-use and have a cooldown (`services/tokens/`).
- The webhook verifies an ECDSA signature over the raw body.
- CORS has no wildcard and fails fast when not configured.
- Organizer actions load events through their organization, which prevents cross-organization access.
