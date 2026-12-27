# M2 · Access Control

- module: M2
- owner: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- source: proxy.js, auth.config.js (authorized callback), lib/session.js, app/dashboard/**/page.js, app/admin/**/page.js, components/Navbar.js, lib/actions/*.js (session and role guards)
- basis: SRS §3 FR-11 to FR-16, FR-72; §6 NFR-05

Access is enforced in two layers: the proxy (`proxy.js` runs the `authorized` callback of `auth.config.js` on every path except `api`, `_next`, static files, `login` and `register`) and a page-level guard (`requireUser(roles)` in `lib/session.js`) plus a session and role check at the start of every server action. A tester must check both layers: the proxy decides redirects for FR-11 to FR-15, but a request that skips the proxy (server action POST, stale role in the token) is stopped only by the page or action guard (FR-16). The `authorized` callback is a pure function and can be unit-tested with a fake `auth` and `nextUrl`; the matcher (which paths reach it at all) can only be checked end-to-end. Static findings: SR-300 (FR-15), SR-301 (FR-12, Administrator), SR-304 (FR-72 labels), SR-309 (FR-16) in `2-static/review-auth-admin.md`.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Guest on any /dashboard page is sent to sign in | FR-11 | DT |
| Worker on an employer page goes to /dashboard/worker; Employer on a worker page goes to /dashboard/client; Administrator may open both | FR-12 | DT |
| Only Administrator opens /admin; others and guests sent to sign in | FR-13 | DT |
| /dashboard routes each role to its home | FR-14 | DT |
| Signed-in user on /login or /register goes to /dashboard | FR-15 | DT |
| Every data-changing server action refuses a request without the right session and role, even without the UI | FR-16, NFR-05 | SEC |
| Navbar content per role and for guests | FR-72 | EP |
| Unusual paths (deep, trailing slash, query) are still guarded | FR-12, FR-13 | EG |

## Equivalence partitioning (EP)

Partitions for the navbar (FR-72): who is viewing: guest, Worker, Employer, Administrator (one class each, all valid; there is no invalid viewer class). Viewport is a second partition: desktop (≥ 768 px) and mobile (360 px); the mobile class is taken for the guest (TC-M2-41) and, for signed-in users, in TC-M1-39.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M2-37 | FR-72 | EP | System | Guest at 1280 px opens / | Navbar shows Sign in and Join; no account menu (see DEF-304 for the labels) | tests/e2e/test_navbar.py |
| TC-M2-38 | FR-72 | EP | System | Worker at 1280 px opens the account menu | Dashboard, profile and saved jobs links, plus Sign out; no employer or admin links | tests/e2e/test_navbar.py |
| TC-M2-39 | FR-72 | EP | System | Employer at 1280 px opens the account menu | Dashboard, profile, post a job and manage jobs links, plus Sign out; no saved jobs or admin links | tests/e2e/test_navbar.py |
| TC-M2-40 | FR-72 | EP | System | Administrator at 1280 px opens the account menu | Admin panel and verifications links, plus Sign out; no worker or employer links | tests/e2e/test_navbar.py |
| TC-M2-41 | FR-72, NFR-10 | EP | System | Guest at 360 px opens the mobile menu | Sign in and Join are reachable without horizontal scrolling | tests/e2e/test_navbar.py |

## Decision table (DT)

**Role × route (FR-11 to FR-15).** Conditions: who (Guest, WORKER, JOB_PROVIDER, ADMIN) × route group opened. Cells are the required action; one case per cell (case numbers in brackets).

| Route ↓ / user → | Guest | WORKER | JOB_PROVIDER | ADMIN |
|---|---|---|---|---|
| /dashboard | sign in (01) | /dashboard/worker (16) | /dashboard/client (17) | /admin (15) |
| /dashboard/worker... | sign in (02) | open (21) | /dashboard/client (07, 08) | open (09), pending Q-04 |
| /dashboard/client... | sign in (03) | /dashboard/worker (05, 06, 42 in EG) | open (21) | open (10), pending Q-04 |
| /dashboard/saved | sign in (04) | M8 (FR-50) | M8 | M8 |
| /admin... | sign in (13) | sign in (11, 43 in EG) | sign in (12) | open (14) |
| /login, /register | form (20) | /dashboard (18) | /dashboard (19) | /dashboard (44) |

The same table is run against the `authorized` callback directly in TC-M2-22, which separates a proxy rule fault from a matcher or page-guard fault.

**Server action guard (FR-16, NFR-05).** Conditions: signed in (Y/N), account active (Y/N), role allowed for the action (Y/N), owns the record (Y/N, where ownership applies). 2⁴ = 16 columns, merged on "don't care" to 5 rules. Only rule 5 may change data; its positive cases belong to the feature modules (M3 to M8, M11). Rules 1 to 4 are executed by calling the action without the UI, so their cases are in the Security (SEC) section.

| Rule | Signed in | Active | Role allowed | Owns record | Action | Cases (SEC) |
|---|---|---|---|---|---|---|
| 1 | N | – | – | – | Refuse, no change | TC-M2-23, TC-M2-32 |
| 2 | Y | N | – | – | Refuse, no change | TC-M2-33 |
| 3 | Y | Y | N | – | Refuse, no change | TC-M2-24, 25, 26, 27, 29, 30 |
| 4 | Y | Y | Y | N | Refuse, no change | TC-M2-28, 31, 34, 35 |
| 5 | Y | Y | Y | Y | Change allowed | feature modules |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M2-01 | FR-11 | DT | System | Guest opens /dashboard | Redirected to the sign-in page (/login) | tests/e2e/test_access_control.py |
| TC-M2-02 | FR-11 | DT | System | Guest opens /dashboard/worker | Redirected to /login | tests/e2e/test_access_control.py |
| TC-M2-03 | FR-11 | DT | System | Guest opens /dashboard/client/post-job | Redirected to /login | tests/e2e/test_access_control.py |
| TC-M2-04 | FR-11 | DT | System | Guest opens /dashboard/saved | Redirected to /login | tests/e2e/test_access_control.py |
| TC-M2-05 | FR-12 | DT | System | Worker opens /dashboard/client | Redirected to /dashboard/worker | tests/e2e/test_access_control.py |
| TC-M2-06 | FR-12 | DT | System | Worker opens /dashboard/client/jobs | Redirected to /dashboard/worker | tests/e2e/test_access_control.py |
| TC-M2-07 | FR-12 | DT | System | Employer opens /dashboard/worker | Redirected to /dashboard/client | tests/e2e/test_access_control.py |
| TC-M2-08 | FR-12 | DT | System | Employer opens /dashboard/worker/profile | Redirected to /dashboard/client | tests/e2e/test_access_control.py |
| TC-M2-09 | FR-12 | DT | System | Administrator opens /dashboard/worker and /dashboard/worker/profile | Each page opens (no redirect away from /dashboard/worker...). Pending Q-04 (see DEF-301) | tests/e2e/test_access_control.py |
| TC-M2-10 | FR-12 | DT | System | Administrator opens /dashboard/client and /dashboard/client/jobs | Both pages open (no redirect away). Pending Q-04 (see DEF-301) | tests/e2e/test_access_control.py |
| TC-M2-11 | FR-13 | DT | System | Worker opens /admin | Sent to the sign-in page; admin panel not shown | tests/e2e/test_access_control.py |
| TC-M2-12 | FR-13 | DT | System | Employer opens /admin/verifications | Sent to the sign-in page; no profile data shown | tests/e2e/test_access_control.py |
| TC-M2-13 | FR-13 | DT | System | Guest opens /admin | Sent to the sign-in page | tests/e2e/test_access_control.py |
| TC-M2-14 | FR-13 | DT | System | Administrator opens /admin and /admin/verifications | Both pages open | tests/e2e/test_access_control.py |
| TC-M2-15 | FR-14 | DT | System | Administrator opens /dashboard | Redirected to /admin | tests/e2e/test_access_control.py |
| TC-M2-16 | FR-14 | DT | System | Worker opens /dashboard | Redirected to /dashboard/worker | tests/e2e/test_access_control.py |
| TC-M2-17 | FR-14 | DT | System | Employer opens /dashboard | Redirected to /dashboard/client | tests/e2e/test_access_control.py |
| TC-M2-18 | FR-15 | DT | System | Signed-in worker opens /login | Redirected to /dashboard (then /dashboard/worker) (see DEF-300) | tests/e2e/test_access_control.py |
| TC-M2-19 | FR-15 | DT | System | Signed-in employer opens /register | Redirected to /dashboard (then /dashboard/client) (see DEF-300) | tests/e2e/test_access_control.py |
| TC-M2-20 | FR-15 | DT | System | Guest opens /login and /register | Forms are shown, no redirect | tests/e2e/test_access_control.py |
| TC-M2-21 | FR-12 | DT | System | Worker (with profile) opens /dashboard/worker; employer (with profile) opens /dashboard/client | Each page opens for its own role | tests/e2e/test_access_control.py |
| TC-M2-22 | FR-11, FR-12, FR-13, FR-15 | DT | Unit | Call `authConfig.callbacks.authorized` with every cell of the role × route table (fake `auth`, `nextUrl`) | Return value per cell: `false` (send to sign in), a redirect to the listed URL, or `true` (open) | tests/unit/authorized-callback.test.js |
| TC-M2-44 | FR-15 | DT | System | Signed-in Administrator opens /login, then /register | Each redirected to /dashboard (then /admin) (see DEF-300) | tests/e2e/test_access_control.py |

## Error guessing (EG)

Guesses: a deep path under the other role's prefix; a trailing slash or query string on a protected path.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M2-42 | FR-12 | EG | System | Worker opens /dashboard/client/jobs/00000000-0000-0000-0000-000000000000/edit | Redirected to /dashboard/worker (deep employer path) | tests/e2e/test_access_control.py |
| TC-M2-43 | FR-13 | EG | System | Worker opens /admin/ (trailing slash) and /admin?x=1 | Sent to the sign-in page each time | tests/e2e/test_access_control.py |

## Security (SEC)

Server actions called directly (no UI), one case per merged rule and action, from the server action guard table in the DT section.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M2-23 | FR-16, NFR-05 | SEC | Integration | Rule 1. No session: call `createJob` with a valid job FormData | Refused with an error message; no Job row created | tests/integration/server-action-guards.test.js |
| TC-M2-24 | FR-16, NFR-05 | SEC | Integration | Rule 3. Worker session: call `createJob` | Refused with an error message; no Job row | tests/integration/server-action-guards.test.js |
| TC-M2-25 | FR-16, NFR-05 | SEC | Integration | Rule 3. Employer session: call `updateWorkerProfile` | Refused; no WorkerProfile row created or changed | tests/integration/server-action-guards.test.js |
| TC-M2-26 | FR-16, NFR-05 | SEC | Integration | Rule 3. Worker session: call `setAccountStatus` to suspend the employer | Refused; employer `isActive` unchanged | tests/integration/server-action-guards.test.js |
| TC-M2-27 | FR-16, NFR-05 | SEC | Integration | Rule 3. Employer session: call `reviewVerification` approve on a pending worker profile | Refused; profile stays not verified | tests/integration/server-action-guards.test.js |
| TC-M2-28 | FR-16, FR-34, NFR-05 | SEC | Integration | Rule 4. Employer B session: call `updateJobStatus` CANCELLED on employer A's OPEN job | Refused with a message; job stays OPEN | tests/integration/server-action-guards.test.js |
| TC-M2-29 | FR-16, NFR-05 | SEC | Integration | Rule 3. Employer session: call `applyForJob` on an OPEN job | Refused; no Application row | tests/integration/server-action-guards.test.js |
| TC-M2-30 | FR-16, FR-50, NFR-05 | SEC | Integration | Rule 3. Employer session: call `toggleSavedJob` | Refused; no SavedJob row | tests/integration/server-action-guards.test.js |
| TC-M2-31 | FR-16, FR-47, NFR-05 | SEC | Integration | Rule 4. Employer B session: call `updateApplicationStatus` ACCEPTED on an application to employer A's job | Refused; application and job status unchanged | tests/integration/server-action-guards.test.js |
| TC-M2-32 | FR-16, NFR-05 | SEC | Integration | Rule 1. No session: call `saveClientProfile` with valid data | Refused; no ClientProfile row | tests/integration/server-action-guards.test.js |
| TC-M2-33 | FR-16, FR-73, NFR-05 | SEC | Integration | Rule 2. Session of a suspended worker (token issued before suspension): call `withdrawApplication` on their own PENDING application | Refused; application stays PENDING | tests/integration/server-action-guards.test.js |
| TC-M2-34 | FR-16, BR-13, NFR-05 | SEC | Integration | Rule 4. Unrelated worker session: call `submitReview` on another pair's ACCEPTED application of a COMPLETED job | Refused; no Review row | tests/integration/server-action-guards.test.js |
| TC-M2-35 | FR-16, BR-12, NFR-05 | SEC | Integration | Rule 4. Worker B session: call `withdrawApplication` on worker A's application | Refused; application unchanged | tests/integration/server-action-guards.test.js |
| TC-M2-36 | FR-16, NFR-05 | SEC | System | Signed in as worker, replay a captured server-action POST of `createJob` (same `Next-Action` header) with curl and the worker's cookie | Refused; no Job row | manual |

## Notes

**Assumption:** "sent to sign in" means the browser ends on /login (a `callbackUrl` query parameter is allowed). FR-12's Administrator clause is taken as written: every page under both prefixes opens for an Administrator (Q-04).

**Open questions affecting this module:** Q-04 (TC-M2-09, TC-M2-10).

## Review notes

- date: 2026-12-27, reviewer: Muhammad Gulfam Afzal
- cases: 43 before, 44 after (1 added, none deleted)
- Restructured into EP, DT, EG and SEC sections; both decision tables moved from Notes into the DT section. The FR-16 guard table now numbers its merged rules and each SEC case names its rule.
- Added TC-M2-44 (DT): the ADMIN × /login, /register cell had no case ("18 pattern").
- TC-M2-21: removed FR-14 from Req; opening one's own dashboard path is FR-12, not the /dashboard router.
- TC-M2-09, TC-M2-10: Expected now says pending Q-04; TC-M2-09 also opens /dashboard/worker/profile so a sub-page is covered as in TC-M2-10.
- Added NFR-05 to every SEC case (100 % of protected actions refuse the wrong role) and the feature requirement where the guard is also a feature rule (FR-34, FR-47, FR-50, BR-12, BR-13, FR-73).
- Kept TC-M2-23 to TC-M2-36 as SEC rather than DT: they test the server-side guard by bypassing the UI, which is what FR-16 asks; the guard table that derives them stays in DT and cross-references them.
- TC-M2-41: Expected made specific (no horizontal scrolling) and NFR-10 added to Req instead of only "reachable".
