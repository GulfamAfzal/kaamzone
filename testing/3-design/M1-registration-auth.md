# M1 · Registration and Authentication

- module: M1
- owner: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- source: lib/actions/auth-actions.js, auth.js, auth.config.js, app/(auth)/register/page.js, app/(auth)/login/page.js, components/Navbar.js, prisma/schema.prisma (User)
- basis: SRS §3 FR-01 to FR-10, FR-73; §4.1 BR-01, BR-03, BR-08; §4.2 VR-01 to VR-04; §6 NFR-04, NFR-07; §8 UC-01, UC-02

A guest registers as a Worker or an Employer (never Administrator) with e-mail, password and confirmation; the server validates with VR-01 to VR-04, hashes the password with bcrypt cost 12 and sends the user to sign in. Sign-in is by e-mail (case-insensitive) and password and lands on the role's dashboard. Suspended accounts cannot sign in and lose an existing session on their next request. Know first: registration validation is a Zod schema inside `registerUser` (not exported), so Unit cases call the server action with a `FormData` and the database module mocked (`vi.mock`), while Integration cases call it against the integration test database; the sign-in redirect is decided by `authenticate` on the server and performed by the login page on the client. The SRS gives exact messages only for FR-03, FR-07 and VR-03; other rejections expect "a message that names the rule", not exact text. Static findings for this module: `2-static/review-auth-admin.md` (SR-303, SR-304, SR-305, SR-306, SR-311).

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Valid registration for each allowed role creates one account | FR-01, VR-04 | EP, UC |
| E-mail format, trimming, lower-casing and length ≤ 254 | VR-01, FR-02 | EP, BVA, EG |
| Password length 8 to 72 | VR-02, FR-02 | BVA |
| Password character classes (upper, lower, digit) | VR-02, FR-02 | EP |
| Confirmation must equal password | VR-03 | EP |
| Role only WORKER or JOB_PROVIDER, no default, Administrator not offered | VR-04, BR-01, FR-10 | EP, SEC |
| Only the first error message is shown | FR-02 | EG |
| Duplicate e-mail refused with the exact message, also case-variant and concurrent | FR-03, BR-03 | EP, EG |
| Password stored only as a bcrypt hash, cost 12, never logged | FR-04, NFR-04 | SEC |
| Success message, then the sign-in page | FR-05 | UC |
| Sign-in outcome by credentials, account status and role | FR-06, FR-07, FR-08 | DT |
| E-mail at sign-in is case-insensitive | FR-06 | EP |
| Suspended account cannot sign in, signed-in account is signed out on next request | FR-08, FR-73, BR-08 | ST, SEC |
| Sign out from the navbar on desktop and mobile shows the sign-in page | FR-09 | UC |
| Injection payloads do not change data | NFR-07, VR-01 | EG |
| End-to-end flows | UC-01, UC-02 | UC |

## Equivalence partitioning (EP)

Partitions (one representative each; valid classes are combined in TC-M1-01 and TC-M1-02, each invalid class has its own case):

| Input | Valid classes | Invalid classes |
|---|---|---|
| E-mail (VR-01) | well-formed (01); well-formed with surrounding spaces and upper case (04) | malformed (03); already registered (24); registered, different case (25) |
| Password characters (VR-02) | upper + lower + digit (01) | no uppercase (15); no lowercase (16); no digit (17) |
| Confirmation (VR-03) | equals password (01) | differs (18) |
| Role (VR-04, BR-01, FR-10) | WORKER (01); JOB_PROVIDER (02) | missing (20); unknown value (21); ADMIN, see SEC TC-M1-19; role control offers only the two valid classes (22) |
| Sign-in e-mail case (FR-06) | different case of a registered e-mail (31) | – (wrong e-mail is DT column 6) |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M1-01 | FR-01, VR-01, VR-02, VR-03, VR-04 | EP | Integration | Register `new.worker@test.kaamzone.local`, password `Worker123`, confirm `Worker123`, role WORKER | Success message returned; exactly one User row with that e-mail and role WORKER (hash checked in TC-M1-51) | tests/integration/register-user.test.js |
| TC-M1-02 | FR-01, VR-04 | EP | Integration | Register `new.employer@test.kaamzone.local`, `Employer123` twice, role JOB_PROVIDER | Success message; one User row with role JOB_PROVIDER | tests/integration/register-user.test.js |
| TC-M1-03 | VR-01, FR-02 | EP | Unit | E-mail `user@` (invalid format), otherwise valid | Rejected; one error message naming the e-mail is shown; no account created | tests/unit/register-validation.test.js |
| TC-M1-04 | VR-01 | EP | Integration | E-mail `  Ali.Khan@Test.KAAMZONE.local  ` (spaces, mixed case), otherwise valid | Accepted; stored e-mail is `ali.khan@test.kaamzone.local` (trimmed, lower case) | tests/integration/register-user.test.js |
| TC-M1-15 | VR-02, FR-02 | EP | Unit | Password `abcdef12` (no uppercase), matching confirmation | Rejected with an error naming the missing uppercase letter; no account | tests/unit/register-validation.test.js |
| TC-M1-16 | VR-02, FR-02 | EP | Unit | Password `ABCDEF12` (no lowercase), matching confirmation | Rejected with an error naming the missing lowercase letter; no account | tests/unit/register-validation.test.js |
| TC-M1-17 | VR-02, FR-02 | EP | Unit | Password `Abcdefgh` (no digit), matching confirmation | Rejected with an error naming the missing digit; no account | tests/unit/register-validation.test.js |
| TC-M1-18 | VR-03, FR-02 | EP | Unit | Password `Worker123`, confirm `Worker124` | Rejected with "Passwords do not match"; no account | tests/unit/register-validation.test.js |
| TC-M1-20 | BR-01, VR-04 | EP | Integration | Register without a `role` field | Rejected (role must be chosen, there is no default); no account | tests/integration/register-user.test.js |
| TC-M1-21 | VR-04 | EP | Unit | Role `BOSS`, otherwise valid | Rejected; no account | tests/unit/register-validation.test.js |
| TC-M1-22 | FR-10, BR-01 | EP | System | Open /register as a guest; inspect the role control | Only Worker and Employer can be chosen; no Administrator option; no role is preselected | tests/e2e/test_register.py |
| TC-M1-24 | FR-03, BR-03 | EP | Integration | Register `worker@test.kaamzone.local` (already seeded) with a valid password and role | Rejected with "Email already in use."; still one row with that e-mail | tests/integration/register-user.test.js |
| TC-M1-25 | FR-03, VR-01, BR-03 | EP | Integration | Register `WORKER@Test.Kaamzone.local` (case variant of a seeded e-mail), otherwise valid | Rejected with "Email already in use."; still one row with that e-mail | tests/integration/register-user.test.js |
| TC-M1-31 | FR-06 | EP | Integration | Sign in with `Worker@TEST.kaamzone.local` / `Worker123` | Sign-in succeeds (e-mail is not case sensitive); redirect target /dashboard/worker | tests/integration/authenticate.test.js |

## Boundary value analysis (BVA)

Ranges:
- E-mail length (VR-01): upper bound 254, no lower bound in the SRS (the empty and malformed cases are EP/EG; no minimum is invented). Values 253, 254, 255. Length is counted after trimming (TC-M1-50 in EG).
- Password length (VR-02): 8 to 72. Values 7, 8, 9, 71, 72, 73. Whether 72 means characters or bytes is Q-01 (see TC-M1-14 in EG).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M1-05 | VR-01 | BVA | Unit | E-mail of 253 characters (max−1; local part 64 chars + `@` + domain labels to total 253), otherwise valid | Accepted | tests/unit/register-validation.test.js |
| TC-M1-06 | VR-01 | BVA | Unit | E-mail of exactly 254 characters (max), otherwise valid | Accepted | tests/unit/register-validation.test.js |
| TC-M1-07 | VR-01, FR-02 | BVA | Unit | E-mail of 255 characters (max+1), otherwise valid | Rejected with an error naming the e-mail; no account | tests/unit/register-validation.test.js |
| TC-M1-08 | VR-02, FR-02 | BVA | Unit | Password `Abcdef1` (7 chars, min−1) with matching confirmation | Rejected with an error naming the password length; no account | tests/unit/register-validation.test.js |
| TC-M1-09 | VR-02 | BVA | Unit | Password `Abcdef12` (8 chars, min) with matching confirmation | Accepted | tests/unit/register-validation.test.js |
| TC-M1-10 | VR-02 | BVA | Unit | Password `Abcdef123` (9 chars, min+1) with matching confirmation | Accepted | tests/unit/register-validation.test.js |
| TC-M1-11 | VR-02 | BVA | Unit | Password `Aa1` + 68 × `x` (71 chars, max−1) with matching confirmation | Accepted | tests/unit/register-validation.test.js |
| TC-M1-12 | VR-02 | BVA | Unit | Password `Aa1` + 69 × `x` (72 chars, max) with matching confirmation | Accepted | tests/unit/register-validation.test.js |
| TC-M1-13 | VR-02, FR-02 | BVA | Unit | Password `Aa1` + 70 × `x` (73 chars, max+1) with matching confirmation | Rejected with an error naming the password length; no account | tests/unit/register-validation.test.js |

## Decision table (DT)

**Sign-in outcome (FR-06, FR-07, FR-08).** Conditions: credentials correct, account active, role. 2 × 2 × 3 = 12 combinations; columns that differ only in "don't care" (–) values are merged, leaving 6 rules.

| Rule | Credentials correct | Active | Role | Action | Case |
|---|---|---|---|---|---|
| 1 | Y | Y | ADMIN | Redirect to /admin | TC-M1-28 |
| 2 | Y | Y | WORKER | Redirect to /dashboard/worker | TC-M1-29 |
| 3 | Y | Y | JOB_PROVIDER | Redirect to /dashboard/client | TC-M1-30 |
| 4 | Y | N | – | Refuse sign-in (message pending Q-02) | TC-M1-34 (also the ST invalid transition) |
| 5 | N (wrong password) | – | – | "Invalid email or password." | TC-M1-32 |
| 6 | N (unknown e-mail) | – | – | "Invalid email or password." | TC-M1-33 |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M1-28 | FR-06 | DT | System | Rule 1: sign in as `admin@test.kaamzone.local` / `Admin1234` | Browser lands on /admin | tests/e2e/test_login.py |
| TC-M1-29 | FR-06 | DT | System | Rule 2: sign in as `worker@test.kaamzone.local` / `Worker123` | Browser lands on /dashboard/worker | tests/e2e/test_login.py |
| TC-M1-30 | FR-06 | DT | System | Rule 3: sign in as `employer@test.kaamzone.local` / `Employer123` | Browser lands on /dashboard/client | tests/e2e/test_login.py |
| TC-M1-32 | FR-07 | DT | Integration | Rule 5: seeded worker e-mail, password `Wrong1234` | "Invalid email or password."; no session | tests/integration/authenticate.test.js |
| TC-M1-33 | FR-07 | DT | Integration | Rule 6: unregistered e-mail `nobody@test.kaamzone.local`, password `Worker123` | "Invalid email or password.", identical to TC-M1-32 (does not say which was wrong); no session | tests/integration/authenticate.test.js |

## State transition (ST)

**Account and session (FR-08, FR-73, BR-08, FR-57).** States: **G** Active, signed out · **S** Active, signed in · **X** Suspended (no valid session).

| From | Event | To | Case |
|---|---|---|---|
| G | sign in with correct credentials | S | TC-M1-29 (DT), TC-M1-46 |
| S | sign out from the navbar | G | TC-M1-38, TC-M1-39 (UC) |
| S | admin suspends; user makes the next request | X | TC-M1-35 |
| G | admin suspends | X | TC-M11-10 (M11) |
| X | admin reactivates | G | TC-M1-46 |
| X | sign in with correct credentials (invalid) | X, refused | TC-M1-34 |
| X → G | reactivated, old cookie used without a new sign-in (invalid, pending Q-03) | G, sign-in required | TC-M1-36 |
| X | stale session calls a server action (invalid) | X, refused | TC-M1-37 (SEC) |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M1-34 | FR-08, BR-08 | ST | Integration | Set the worker account to suspended (`isActive = false`); sign in with correct credentials (X —sign in→, invalid; DT rule 4) | Sign-in refused; no session created; user stays on /login. Which message is shown is pending Q-02 | tests/integration/authenticate.test.js |
| TC-M1-35 | FR-73, BR-08 | ST | System | Sign in as worker in browser A; in browser B the admin suspends the worker; in browser A reload /dashboard/worker, then open /jobs (S → X) | /dashboard/worker sends the user to the sign-in page; on /jobs the navbar shows Sign in and Join (signed out) | tests/e2e/test_suspension.py |
| TC-M1-36 | FR-73, BR-08, FR-57 | ST | System | Continue TC-M1-35: admin reactivates the worker; in browser A (old cookie, no new sign-in) open /dashboard/worker (invalid X → S without sign-in) | User is still signed out: sign-in page shown; a new sign-in is required. Pending Q-03 (see SR-306) | tests/e2e/test_suspension.py |
| TC-M1-46 | FR-08, BR-08, FR-57 | ST | Integration | Suspend the worker, then reactivate (X → G), then sign in with correct credentials (G → S) | Sign-in succeeds; redirect target /dashboard/worker | tests/integration/authenticate.test.js |

## Use case (UC)

UC-01 and UC-02 have no detailed flows in the SRS (only UC-08 does, Table 26); main and exception flows below follow the related requirements listed in the use-case table.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M1-27 | FR-05 | UC | System | Complete the register form with valid data and submit | A success message is shown, then the browser is on the sign-in page (/login) | tests/e2e/test_register.py |
| TC-M1-38 | FR-09, UC-02 | UC | System | Desktop width 1280 px, signed in as employer, open /jobs, open the account menu, choose Sign out | Sign-in page shown; navbar shows Sign in; /dashboard/client now redirects to sign-in | tests/e2e/test_logout.py |
| TC-M1-39 | FR-09, UC-02 | UC | System | Mobile width 360 px, signed in as worker, from /about open the account menu, choose Sign out | Sign-in page shown; navbar shows Sign in (user signed out) | tests/e2e/test_logout.py |
| TC-M1-40 | UC-01, FR-01, FR-05 | UC | Acceptance | UC-01 main flow: guest opens /register, fills valid data with role Worker, ticks the form's terms box, submits, then signs in with the new account | Success message, sign-in page, then /dashboard/worker after sign-in | manual |
| TC-M1-41 | UC-01, FR-02, VR-03 | UC | Acceptance | UC-01 exception: guest submits mismatched confirmation | "Passwords do not match" shown; stays on /register; no account | manual |
| TC-M1-42 | UC-01, FR-03 | UC | Acceptance | UC-01 exception: guest registers an e-mail that already exists | "Email already in use." shown; no account | manual |
| TC-M1-43 | UC-02, FR-06, FR-09, FR-14, FR-72 | UC | Acceptance | UC-02 main flow: employer signs in, opens the account menu, opens /dashboard, signs out | Lands on /dashboard/client; menu shows the employer links and Sign out; /dashboard routes to /dashboard/client; after sign out the sign-in page is shown | manual |
| TC-M1-44 | UC-02, FR-07 | UC | Acceptance | UC-02 exception: wrong password | "Invalid email or password." shown; not signed in | manual |
| TC-M1-45 | UC-02, FR-08 | UC | Acceptance | UC-02 exception: suspended account signs in | Sign-in refused; not signed in. Message pending Q-02 | manual |

## Error guessing (EG)

Guesses: multi-byte password at the 72 limit; several broken rules at once; concurrent and double submit of the same e-mail; SQL characters in the e-mail; all fields empty without the browser's `required`; spaces around a maximum-length e-mail.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M1-14 | VR-02, FR-07 | EG | Integration | Register with a 72-character password `Aa1` + 69 × `ü` (each `ü` 2 bytes in UTF-8); then sign in with a different 72-character password that shares the first 72 bytes: `Aa1` + 35 × `ü` + 34 × `x` | Registration accepted (72 characters); sign-in with the different password refused with "Invalid email or password." Pending Q-01 (characters or bytes; see SR-311) | tests/integration/authenticate.test.js |
| TC-M1-23 | FR-02 | EG | Unit | E-mail `bad`, password `abc` (breaks VR-01 and VR-02) | Exactly one message is shown, for the first broken rule in VR order (the e-mail rule) | tests/unit/register-validation.test.js |
| TC-M1-26 | FR-03, BR-03, NFR-12 | EG | Integration | Call the register action twice in parallel (`Promise.all`) with the same new e-mail | Exactly one account created; the other call returns "Email already in use." (see SR-303, DEF-303) | tests/integration/register-user.test.js |
| TC-M1-47 | VR-01, FR-02, NFR-07 | EG | Integration | E-mail `' OR 1=1 --@x`, otherwise valid | Rejected as invalid e-mail; no account; User table row count unchanged | tests/integration/register-user.test.js |
| TC-M1-48 | FR-02, NFR-09 | EG | Integration | Call the register action with all fields empty (bypassing HTML `required`) | Rejected with one message for the first rule (e-mail); no account | tests/integration/register-user.test.js |
| TC-M1-49 | FR-01, BR-03 | EG | System | Double-click Register with valid new data | Exactly one account created; a second submit shows "Email already in use." or is ignored | tests/e2e/test_register.py |
| TC-M1-50 | VR-01 | EG | Unit | E-mail of 254 characters surrounded by two spaces on each side (258 raw) | Accepted (VR-01: trimmed, so 254 characters are counted) | tests/unit/register-validation.test.js |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M1-19 | VR-04, FR-10, BR-01 | SEC | Integration | POST the register action directly (no UI) with role `ADMIN`, otherwise valid | Rejected; no User row with role ADMIN created | tests/integration/register-user.test.js |
| TC-M1-37 | FR-73, FR-16 | SEC | Integration | With a session token issued before suspension, call a data-changing server action (e.g. withdraw application) after the account is suspended | Refused; no data changed | tests/integration/authenticate.test.js |
| TC-M1-51 | FR-04, NFR-04 | SEC | Integration | Register `hash.check@test.kaamzone.local` / `Worker123`, role WORKER, while capturing the server's console output; read the stored `passwordHash`; then sign in with the same credentials | `passwordHash` is not `Worker123`, starts with `$2a$12$` or `$2b$12$` (bcrypt, cost 12) and `bcrypt.compare('Worker123', hash)` is true; the string `Worker123` appears in no captured log line | tests/integration/register-user.test.js |

## Notes

**Assumptions:** seeded accounts from `testing/env/README.md`. Integration cases call `registerUser` and `authenticate` against the integration test database. The terms checkbox in TC-M1-40 is a form control with no SRS requirement; it is only a step to submit.

**Open questions affecting this module:** Q-01 (TC-M1-14), Q-02 (TC-M1-34, TC-M1-45), Q-03 (TC-M1-36).

## Review notes

- date: 2026-12-27, reviewer: Muhammad Gulfam Afzal
- cases: 50 before, 51 after (1 added, none deleted)
- Restructured the single table into one section per technique (EP, BVA, DT, ST, UC, EG, SEC); moved the sign-in decision table into DT and the session state model into ST as a transition table.
- TC-M1-32 and TC-M1-33: EP → DT. They are rules 5 and 6 of the sign-in decision table, which had no DT case of its own for those columns.
- TC-M1-36: EG → ST. It is the invalid "reactivated, old cookie" transition in the state model; Expected now says pending Q-03 (was "open question 5").
- TC-M1-34, TC-M1-45: added "message pending Q-02" (FR-08 gives no message). TC-M1-14: added pending Q-01.
- TC-M1-01: removed FR-04 from Req and the hash check from Expected; FR-04 and NFR-04 now have their own SEC case TC-M1-51 (hash cost 12, password never in logs), which was missing.
- TC-M1-47 gained NFR-07, TC-M1-48 NFR-09, TC-M1-26 NFR-12, TC-M1-38/39 UC-02, TC-M1-41 VR-03.
- TC-M1-50: raw length corrected to 258 (254 + 2 spaces on each side); the old text said 256 for "two spaces" around it.
- Clarified in the intro that Unit cases mock the database module; registration validation cannot be unit-tested without calling the action.
- EP partitions table and BVA range list added at the top of their sections. BVA sets for VR-01 (upper bound only) and VR-02 were already complete.
