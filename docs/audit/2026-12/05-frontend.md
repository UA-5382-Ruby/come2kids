# Phase 5: Frontend

## Command results

No command was run by the auditor. The results below come from **GitHub Actions logs**.

| Command (in `web/`) | CI result |
| --- | --- |
| `npm ci` | Succeeds; reports 22 vulnerabilities (18 moderate, 4 high) |
| `npm run lint`, `lint:css`, `format:check`, `typecheck`, `build` | Pass |
| `npm run test -- --ci --coverage` | 125 suites, 918 tests passed. Statements 84.13 %, branches 76.84 %, functions 72.32 %, lines 85.55 % |
| `npm run e2e` | 4 tests passed |

The unit test run (CI Web run 51286265940) used commit `a758405b`; later changes on `main` do not touch web source. E2E is run 51286265955.

## Findings

All findings are **Code reading** except FE-11. Paths are under `web/src/` unless stated.

| ID | Severity | Evidence | Location | Risk | Recommended fix | Effort |
| --- | --- | --- | --- | --- | --- | --- |
| FE-1 | Major | Code reading | `components/event/event-api.ts:266-270`; `pages/event-details-page.tsx:330`; `api/config/routes.rb:128` (repository root path); `test/pages/event-details-page.test.tsx:154` | The buy button posts to `/events/{id}/reservations`, which is not a Rails route, so no ticket can be bought in the UI. The unit test mocks the same wrong path, so it passes | Call `POST /events/{id}/orders` with an `Idempotency-Key` header, then send the buyer to `pageUrl`. Type requests from the generated schema | M |
| FE-2 | Major | Code reading | `web/tsconfig.app.json:1-29` (repository root path) | TypeScript `strict` is not enabled (TypeScript 5 defaults it to off), so `null` and implicit `any` errors are not caught | Set `"strict": true` and fix the errors | M |
| FE-3 | Major | Code reading | `components/event/event-api.ts:177-192` | The code looks for `name` or `full_name`, but the API sends `first_name` and `last_name`. Review authors show as "Anonymous"; question authors show their **e-mail address** (see [SEC-1](01-security.md#findings)) | Build the name from first and last name; never fall back to e-mail | S |
| FE-4 | Major | Code reading | `api/app/mailers/subscription_mailer.rb:194-196` (repository root path); `routes/app-router.tsx:64`; `pages/unsubscribe-page.tsx:1` | Subscription e-mails link to an unsubscribe page that is only a placeholder, so recipients cannot unsubscribe from the link | Build the page and call the unsubscribe endpoint | S |
| FE-5 | Minor | Code reading | `context/auth-provider.tsx:12,20`; `services/api-client.ts:87`; `utils/session-token.ts:10`; `services/auth-redirect.ts:2` | The token is in `localStorage`, readable by any injected script. The key name is repeated in several files | Use one storage module; consider an HttpOnly cookie or in-memory token | M |
| FE-6 | Minor | Code reading | `context/auth-provider.tsx:127-131` | Logout does not clear the TanStack Query cache (no `clear` or `removeQueries` call was found), so the next user of the tab may see cached data | Call `queryClient.clear()` on logout | S |
| FE-7 | Minor | Code reading | `context/auth-provider.tsx:77,121`; `components/event/event-api.ts:190` | Hard-coded Ukrainian messages and an English "Anonymous" ignore the chosen language | Move them to the locale files | S |
| FE-8 | Minor | Code reading | `components/event/event-api.ts:193-229`; `api/`; `services/` | Three places hold API calls, and normalizers guess field names (`text`, `body`, `comment`) although a generated schema exists. This hides contract errors such as FE-1 and FE-3 | Keep one API layer and use generated types | M |
| FE-9 | Minor | Code reading (file names only) | `components/ui/pagination.tsx:1` and `navigation/pagination.tsx`; `ui/modal.tsx` and `overlay/modal.tsx`; `ui/drawer.tsx` and `overlay/drawer.tsx`; `ui/tabs.tsx` and `navigation/tabs.tsx` | Same-named files suggest duplicated components | Compare them and keep one of each | M |
| FE-10 | Minor | Code reading | `web/e2e/smoke/home.spec.ts:1` (repository root path) | E2E covers smoke cases only: no purchase or check-in journey | Add a purchase E2E test against the real API | M |
| FE-11 | Minor | CI log | `web/package-lock.json:1` (repository root path) | 22 known vulnerabilities in npm packages; package names and reachability were not reviewed | Run `npm audit`, update, and add an audit step to CI | S |
| FE-12 | Minor | Code reading | `web/eslint.config.js:14`; `web/package.json:1` (repository root paths) | No accessibility lint rules or automated accessibility tests were found, so regressions are not caught | Add `eslint-plugin-jsx-a11y` and an axe check in E2E | S |

## Not implemented yet

18 pages only render a heading (`routes/app-router.tsx:59-97` lists most of them):

- Auth: register, check e-mail, confirm e-mail, forgot password, reset password.
- Account: profile, orders, order details, tickets, subscriptions.
- Organization: events list, event editor, participants, managers.
- Public: organizations list and details, questions, unsubscribe (see FE-4).

## Checked

- **API client:** one axios instance with interceptors; `ApiRequestError` keeps the appeal token out of the error object.
- **Routes:** protected, guest, moderator and organization guards with loading, error and retry states.
- **uk/en:** keys match in all 10 locale files; the only differences are plural forms.
- **XSS sinks:** code search found no `dangerouslySetInnerHTML` or `innerHTML`.
- **Accessibility basics:** the shared modal has dialog roles and a focus trap that returns focus; form fields have labels and alerts; the page language follows the chosen locale.

## Not assessed

Keyboard, screen reader and contrast behaviour was not tested in a browser. Loading, error and empty states were checked only on some pages.

## Good solutions

- The catalog page handles loading, error and empty states.
- The guest redirect rejects `//` targets (no open redirect).
- Session restore has a timeout and cancellation; the query client does not retry 4xx responses.
- Many component, context, route and service tests; all checks run in CI.

