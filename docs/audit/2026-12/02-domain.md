# Phase 2: Business flows and data integrity

All findings are **Code reading**. No race or failure was reproduced. Paths are under `api/app/` unless stated.

## Findings

| ID | Severity | Evidence | Location | Risk | Recommended fix | Effort |
| --- | --- | --- | --- | --- | --- | --- |
| DOM-1 | Major | Code reading | `services/payments/apply_status.rb:126-131`; `models/order.rb:19`; `services/release_expired_reservations_service.rb:38-39` | A failed payment marks the order `failed` but keeps its reservation. The expiry job only looks at `pending`, so stock stays sold | Make the expiry job also release `failed` orders whose `reserved_until` passed | M |
| DOM-2 | Major | Code reading | `services/payments/apply_status.rb:117-123` | A late success for an expired order issues tickets without reserving stock again: overselling | Lock the ticket type and re-check stock. If none is left, mark the order for refund | M |
| DOM-3 | Major | Code reading | `services/orders/release_reservation.rb:15-26`; `services/payments/apply_status.rb:126-138` | Release does not check whether it already ran. A `failed` order can be released again | Release only while `reserved_until` is present, under the order lock; never move `expired` to `failed` | S |
| DOM-4 | Major | Code reading | `jobs/payments/reconcile_pending_job.rb:14` | A paid invoice is not reconciled if the order already expired and the webhook was lost: money taken, no ticket | Reconcile every unfinished payment, whatever the order status | S |
| DOM-5 | Major | Code reading | `services/order_creation_service.rb:34-37,54-60,94-100` | Two parallel requests with one `Idempotency-Key` can both create an invoice. If the second call fails, it releases the first order's stock | Return from the service when the order already existed, or create the invoice under a lock | M |
| DOM-6 | Major | Code reading | `services/payments/create_invoice.rb:20-45,62-66` | Payment retry creates a new invoice while an old one is still payable: possible double charge | Reuse an active payment page, or cancel the old invoice first | M |
| DOM-7 | Major | Code reading | `services/order_creation_service.rb:32,62-66`; `models/event.rb:52-54` | `sale_start_at`, `sale_end_at` and the event end are not checked at purchase time | Check the sale window and event time inside the locked transaction | S |
| DOM-8 | Major | Code reading | `services/events/delete_or_cancel.rb:19-30`; `services/payments/apply_status.rb:117-123` | An event with only pending orders is hidden, but those payments can still succeed. Payment success does not check the event | Lock and close pending orders on delete or cancel, and check the event on success | M |
| DOM-9 | Major | Code reading | `services/events/revisions/upsert.rb:58-64,130-139` | A revision converts `price` with `to_i` and does not validate it. A missing or invalid price becomes 0 (free) | Validate price strictly, as the draft path does through model validations | S |
| DOM-10 | Major | Code reading | `controllers/api/v1/moderation/organizations_controller.rb:17-19`, `events_controller.rb:15-18`, `event_revisions_controller.rb:20-22`; `controllers/concerns/api/query_parameters.rb:17,19` | Cache keys use `per_page` and omit `pageSize` and `direction`, so a moderator can receive a cached page with the wrong size or order | Build the key from the parameters that pagination really reads | S |
| DOM-11 | Major | Code reading | `jobs/emails/process_outbox_job.rb:19-37` | Every minute the job scans all paid orders. Rows are sent without being claimed, so overlapping runs can send twice | Enqueue only missing rows with one query; claim rows with `FOR UPDATE SKIP LOCKED` | M |
| DOM-12 | Minor | Code reading | `services/order_creation_service.rb:23-27` | No maximum quantity per order or user: one account can hold all stock | Add a per-order and per-event limit | S |
| DOM-13 | Minor | Code reading | `jobs/payments/reconcile_pending_job.rb:12-34`; `services/release_expired_reservations_service.rb:17-23` | One unexpected error can stop the whole batch on every run | Rescue and report per record | S |
| DOM-14 | Minor | Code reading | `jobs/payments/process_webhook_job.rb:15-22` | The paid amount is not compared with the stored amount | Compare amount and currency before marking paid | S |
| DOM-15 | Minor | Code reading | `services/tickets/check_in.rb:26-35` | Check-in ignores the event date and deletion | Define and enforce a check-in window | S |
| DOM-16 | Minor | Code reading | `services/ownership_transfers/accept.rb:13-21` | Acceptance does not re-check that the organization is still approved | Re-run the organization check inside the lock | S |
| DOM-17 | Minor | Code reading | `api/db/schema.rb:491-493` (repository root path); `services/order_creation_service.rb:34-37` | No FK for `order_items.ticket_type_id`, no CHECK for order status or item quantity. A repeated idempotency key with other parameters returns the old order | Add constraints and compare request parameters | S |
| DOM-18 | Minor | Code reading | `services/events/transition.rb:44-48` | Organizer status changes do not lock the event, so parallel changes can overwrite each other | Use `with_lock` and re-check the current status | S |
| DOM-19 | Minor | Code reading | `api/db/migrate/20261031090232_drop_token_tables.rb:5-6`, `20261119220000_add_event_status_history.rb:7-8`, `20261028194621_create_organization_managers.rb:13`, `20261101163808_fix_role_ids_to_constants.rb:9-31` (repository root paths) | Three migrations cannot be rolled back (`drop_table` without a block, `change_column`, raw `execute` inside `change`); the fourth deletes and recreates roles and has an empty `down` | Do not edit deployed migrations. In new ones, write `up` and `down` (as the moderation log migration does) and keep reference data in seeds | S |
| DOM-20 | Minor | Code reading | `serializers/api/event_blueprint.rb:9-15`, `public/organization_blueprint.rb:29-30`, `order_blueprint.rb:21,25` | Serializers query once per record (review count and average, translations, payments): N+1 queries | Use stored rating columns, preloaded associations and in-memory lookups | S |

## Not implemented yet

- Refunds for cancelled events or late payments.
- Cancelling issued tickets when an event is cancelled (check-in is blocked by the event status).

## Other checks

- **Status transitions:** `services/events/transition.rb:9-15` matches `docs/event-status-transitions.md`. Only the document's "HTTP stays in US-..." notes are outdated (baseline D-20).
- **Appeals:** good. Row lock, unique index, cooldown, and unblocking in the same transaction.
- **Subscriptions:** creation checks public visibility and handles duplicate inserts.
- **Job retries:** only three jobs include `LogsFailuresToMongo` (explicit `retry_on` and failure log). The others use default retries.

## Not assessed

- Migration reversibility was checked by text search and reading; no rollback was run.
- N+1 queries were found by reading, not measured.

## Schedule

| Job | Frequency | Note |
| --- | --- | --- |
| Release expired reservations | 1 min | DOM-1 |
| Process e-mail outbox | 1 min | DOM-11. Failed rows are retried up to 5 times without backoff |
| Reconcile payments | 2 min | DOM-4 |
| Event reminders, expire ownership transfers | hourly | Reminder insert is idempotent |
| Example heartbeat | hourly | Leftover sample job |

## Good solutions

- Stock is reserved with a ticket type row lock, plus an advisory lock and idempotency key.
- Release locks ticket types in a fixed order, which avoids deadlocks.
- Payment updates lock payment and order rows and ignore stale webhooks.
- Check-in is one conditional update, so a ticket cannot be used twice.
- Partial unique indexes protect "one owner", "one pending revision" and similar rules.
- The e-mail outbox and reminders use deduplication keys.
- Moderation services lock records and run side effects after commit.

