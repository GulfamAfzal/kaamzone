# M11 · Administration

- module: M11
- owner: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- source: lib/actions/admin-actions.js, app/admin/page.js, app/admin/verifications/page.js, app/api/admin/cnic/[kind]/[profileId]/[side]/route.js, components/VerificationReview.js, components/ActionButton.js, lib/uploads.js, auth.js (jwt callback)
- basis: SRS §3 FR-55 to FR-58, FR-63 to FR-65; §4.1 BR-08, BR-09; §6 NFR-06; §8 UC-12, UC-14

The Administrator sees platform totals and a paged, searchable account list, can suspend and reactivate any account except their own, reviews pending worker and employer identities against their CNIC images, and approves or rejects them with a reason. CNIC images are streamed only to Administrators through /api/admin/cnic/...; everyone else gets HTTP 404. Know first: "waiting for verification" in the code means not verified, no rejection reason and images present; a rejected profile leaves the queue until the owner edits name, CNIC or images (BR-09), which clears the reason. Pages (/admin, /admin/verifications) are server components, so list, paging and count cases run at System level; the actions (`setAccountStatus`, `reviewVerification`) and the CNIC route are tested at Integration or Unit level. Static findings: SR-302 (FR-63 cap of 50), SR-306 (suspension and old session), SR-307 (unknown account id), SR-308 (long reason message) in `2-static/review-auth-admin.md`.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Totals of users, jobs, applications, worker profiles and pending profiles are correct | FR-55 | EP, ST |
| Account list newest first, 20 per page, shows e-mail, role, join date, status | FR-56 | BVA, EP |
| Search accounts by e-mail | FR-56 | EP, EG |
| Suspend active, reactivate suspended | FR-57, BR-08 | ST |
| Administrator cannot change their own status | FR-58, BR-08 | DT, SEC |
| Pending profiles listed with all required fields and both images | FR-63 | EP, EG |
| Approve makes verified; reject needs a 5 to 300 character reason that the user sees | FR-64 | BVA, EP, ST |
| CNIC images only for Administrators, 404 for all others | FR-65, NFR-06 | DT, SEC |
| Identity change sends a profile back to pending; other changes keep the status | BR-09, FR-21, FR-25 | ST |
| End-to-end flows | UC-12, UC-14 | UC |

## Equivalence partitioning (EP)

Partitions:
- Admin totals (FR-55): one known data set (valid class); counts must equal the seeded numbers.
- Account search term (FR-56): matches some accounts (07); matches none (08). Unusual terms are EG (09).
- Verification queue content (FR-63): pending profiles of both kinds (17); profiles that are not pending, i.e. verified or rejected (19).
- Rejection reason (FR-64): present, 5 to 300 characters (valid, see BVA and 28); missing (21). Whitespace only is EG (29).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M11-01 | FR-55 | EP | System | Seed known data: 5 users, 3 jobs, 2 applications, 2 worker profiles (1 pending), 1 employer profile (pending); admin opens /admin | Cards show Users 5, Jobs 3, Applications 2, Worker profiles 2 and 2 profiles waiting for verification | tests/e2e/test_admin.py |
| TC-M11-03 | FR-56 | EP | System | Admin opens /admin with at least 3 accounts created at known times | Accounts listed newest first; each row shows e-mail, role, join date and status (Active or Suspended) | tests/e2e/test_admin.py |
| TC-M11-07 | FR-56 | EP | System | Search `employer@` | Only accounts whose e-mail contains `employer@` are listed; the account total matches the rows | tests/e2e/test_admin.py |
| TC-M11-08 | FR-56 | EP | System | Search `no-such-user-xyz` | No account rows; total 0; no error | tests/e2e/test_admin.py |
| TC-M11-17 | FR-63 | EP | System | One pending worker and one pending employer profile; admin opens /admin/verifications | Each card shows name, CNIC number, mobile number, e-mail, location and both CNIC images (front and back load) | tests/e2e/test_verifications.py |
| TC-M11-19 | FR-63, BR-09 | EP | System | One verified and one rejected profile exist, plus one pending; admin opens /admin/verifications | Only the pending profile is listed | tests/e2e/test_verifications.py |
| TC-M11-21 | FR-64 | EP | Integration | Reject a pending profile with no reason | Refused (rejection without a reason); profile unchanged | tests/integration/admin-actions.test.js |
| TC-M11-28 | FR-64, FR-76 | EP | System | Reject a worker with reason `CNIC image is blurry` and an employer with `Name does not match CNIC`; each user opens their dashboard | Worker dashboard shows Rejected with `CNIC image is blurry`; employer dashboard shows the rejection with `Name does not match CNIC` | tests/e2e/test_verifications.py |

## Boundary value analysis (BVA)

Ranges:
- Account list page size (FR-56): 20 per page. Values 19, 20, 21 accounts in total (seeded accounts included). There is no lower bound to test beyond an empty result (EP TC-M11-08).
- Rejection reason length (FR-64): 5 to 300 characters. Values 4, 5, 6, 299, 300, 301.
- Verification queue (FR-63): the SRS states no limit, so no boundary is invented; the code's cap of 50 is error guessing (TC-M11-18).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M11-04 | FR-56 | BVA | System | 19 accounts in total (max−1); admin opens /admin | All 19 on page 1; no second page | tests/e2e/test_admin.py |
| TC-M11-05 | FR-56 | BVA | System | 20 accounts (max); admin opens /admin | All 20 on page 1; no second page | tests/e2e/test_admin.py |
| TC-M11-06 | FR-56 | BVA | System | 21 accounts (max+1); open page 1, then page 2 | Page 1 shows the 20 newest; page 2 shows exactly 1 (the oldest) | tests/e2e/test_admin.py |
| TC-M11-22 | FR-64 | BVA | Unit | Reject with a 4-character reason `blur` (min−1) | Refused; profile unchanged | tests/unit/verify-schema.test.js |
| TC-M11-23 | FR-64 | BVA | Unit | Reject with a 5-character reason `blurr` (min) | Accepted; profile rejected with that reason | tests/unit/verify-schema.test.js |
| TC-M11-24 | FR-64 | BVA | Unit | Reject with a 6-character reason (min+1) | Accepted; profile rejected with that reason | tests/unit/verify-schema.test.js |
| TC-M11-25 | FR-64 | BVA | Unit | Reject with a 299-character reason (max−1) | Accepted; full 299 characters stored | tests/unit/verify-schema.test.js |
| TC-M11-26 | FR-64 | BVA | Unit | Reject with a 300-character reason (max) | Accepted; full 300 characters stored | tests/unit/verify-schema.test.js |
| TC-M11-27 | FR-64, NFR-09 | BVA | Unit | Reject with a 301-character reason (max+1), sent without the UI | Refused with a message that names the problem; profile unchanged (see SR-308 for the message) | tests/unit/verify-schema.test.js |

## Decision table (DT)

**Account status action (FR-57, FR-58, BR-08).** Conditions: caller is ADMIN, target is the caller, target exists, target state, requested action. Merged on "don't care" (–) to 7 rules.

| Rule | Caller ADMIN | Target is self | Target exists | Target state | Action requested | Result | Case |
|---|---|---|---|---|---|---|---|
| 1 | N | – | – | – | – | Refused, nothing changes | TC-M2-26 (M2, SEC) |
| 2 | Y | Y | Y | – | – | Refused, nothing changes | TC-M11-12, TC-M11-13 (SEC) |
| 3 | Y | N | Y | active | suspend | Suspended; cannot sign in, signed out on next request | TC-M11-10 (ST), TC-M1-35 |
| 4 | Y | N | Y | suspended | reactivate | Active; can sign in | TC-M11-11 (ST) |
| 5 | Y | N | Y | suspended | suspend | No change (stays suspended) | TC-M11-16 (ST) |
| 6 | Y | N | Y | active | reactivate | No change (stays active) | TC-M11-48 (ST) |
| 7 | Y | N | N (unknown or malformed id) | – | – | Refused with a message | TC-M11-14, TC-M11-15 (EG) |

**CNIC image request (FR-65, NFR-06).** Conditions: requester role, kind and side valid, profile and file exist.

| Rule | Requester | Kind and side valid | Profile and file exist | Result | Case |
|---|---|---|---|---|---|
| 1 | ADMIN | Y | Y | HTTP 200, image | TC-M11-30 |
| 2 | Guest | – | – | HTTP 404 | TC-M11-31 |
| 3 | WORKER (owner of the profile) | – | – | HTTP 404 | TC-M11-32 |
| 4 | JOB_PROVIDER (owner of the profile) | – | – | HTTP 404 | TC-M11-33 |
| 5 | ADMIN | N, or Y with unknown or crafted id | – | HTTP 404 | TC-M11-34 (SEC) |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M11-12 | FR-58, BR-08 | DT | System | Account rule 2 in the UI: admin opens /admin and finds their own row | No suspend or activate control on their own row | tests/e2e/test_admin.py |
| TC-M11-30 | FR-65 | DT | Integration | CNIC rule 1. Admin session: GET /api/admin/cnic/worker/<id>/front | HTTP 200 with an image body (JPEG or PNG) | tests/integration/cnic-route.test.js |
| TC-M11-31 | FR-65, NFR-06 | DT | Integration | CNIC rule 2. No session: same URL | HTTP 404 | tests/integration/cnic-route.test.js |
| TC-M11-32 | FR-65, NFR-06 | DT | Integration | CNIC rule 3. Session of the worker who owns the profile: same URL | HTTP 404 | tests/integration/cnic-route.test.js |
| TC-M11-33 | FR-65, NFR-06 | DT | Integration | CNIC rule 4. Employer session: GET /api/admin/cnic/client/<own id>/back | HTTP 404 | tests/integration/cnic-route.test.js |

## State transition (ST)

**Account (FR-57, BR-08).** States: Active, Suspended.

| From | Event | To | Case |
|---|---|---|---|
| Active | admin suspends | Suspended | TC-M11-10 |
| Suspended | admin reactivates | Active | TC-M11-11 |
| Suspended | admin suspends again (invalid) | Suspended, no change | TC-M11-16 |
| Active | admin reactivates (invalid) | Active, no change | TC-M11-48 |
| any | admin changes own account (invalid) | unchanged | TC-M11-13 (SEC) |

**Identity verification (FR-64, BR-09, FR-21, FR-25).** States: None (no profile), Pending (not verified, no reason), Verified, Rejected (not verified, with reason).

| From | Event | To | Case |
|---|---|---|---|
| None | owner creates the profile | Pending | TC-M11-02 |
| Pending | admin approves | Verified | TC-M11-20, TC-M11-02 |
| Pending | admin rejects with a valid reason | Rejected | TC-M11-23, TC-M11-28 |
| Verified | owner changes name, CNIC number or images | Pending | TC-M11-36 |
| Verified | owner changes another field | Verified | TC-M11-37 |
| Rejected | owner changes name, CNIC number or images | Pending | TC-M11-38 |
| Rejected | owner changes another field | Rejected | TC-M11-50 |
| Pending (after a rejection) | admin approves | Verified | TC-M11-40 |
| Pending | admin rejects without a reason (invalid) | Pending | TC-M11-21 (EP), TC-M11-29 (EG) |
| Rejected | admin approves directly (unclear, pending Q-08) | ? | TC-M11-49 |
| missing | admin approves (invalid) | – | TC-M11-39 (EG) |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M11-02 | FR-55, BR-09 | ST | System | Note the waiting count on /admin; a worker creates a profile (None → Pending); reload /admin; approve it (Pending → Verified); reload | Waiting count rises by 1, then falls by 1 | tests/e2e/test_admin.py |
| TC-M11-10 | FR-57, FR-08, BR-08 | ST | Integration | Admin calls suspend on the active worker account (Active → Suspended) | Success message; worker `isActive` is false; list shows Suspended; worker sign-in is refused | tests/integration/admin-actions.test.js |
| TC-M11-11 | FR-57 | ST | Integration | Admin calls reactivate on the suspended worker (Suspended → Active) | Success message; `isActive` true; list shows Active; worker can sign in again | tests/integration/admin-actions.test.js |
| TC-M11-16 | FR-57 | ST | Integration | Admin calls suspend on an already suspended account (invalid Suspended → suspend) | Account stays suspended; no other account changed; a message is shown | tests/integration/admin-actions.test.js |
| TC-M11-20 | FR-64, BR-09, BR-06 | ST | Integration | Approve a pending worker profile (Pending → Verified) | Success message; `isVerified` true; profile leaves the queue; worker appears in the public /workers directory | tests/integration/admin-actions.test.js |
| TC-M11-36 | BR-09, FR-21 | ST | Integration | Verified worker changes their full name (Verified → Pending) | Profile not verified; listed again on /admin/verifications | tests/integration/admin-actions.test.js |
| TC-M11-37 | BR-09, FR-21 | ST | Integration | Verified worker changes only the bio (Verified → Verified) | Profile stays verified; not in the queue | tests/integration/admin-actions.test.js |
| TC-M11-38 | BR-09, FR-25, FR-63 | ST | Integration | Rejected employer replaces both CNIC images (Rejected → Pending) | Profile not verified, rejection reason cleared, listed again on /admin/verifications | tests/integration/admin-actions.test.js |
| TC-M11-40 | FR-64, BR-09 | ST | Integration | Approve a previously rejected-then-edited employer profile (Pending → Verified) | `isVerified` true; job detail pages of that employer show the employer as verified | tests/integration/admin-actions.test.js |
| TC-M11-48 | FR-57 | ST | Integration | Admin calls reactivate on an account that is already active (invalid Active → reactivate) | Account stays active; no other account changed; a message is shown | tests/integration/admin-actions.test.js |
| TC-M11-49 | FR-64, FR-76 | ST | Integration | Rejected worker profile (not edited since): admin sends approve for it without the UI (it is not in the queue) | Pending Q-08: either the profile becomes Verified and the reason is cleared, or the request is refused with a message and the profile stays Rejected | tests/integration/admin-actions.test.js |
| TC-M11-50 | BR-09, FR-21, FR-76 | ST | Integration | Rejected worker changes only the bio (Rejected → Rejected) | Profile stays Rejected with the same reason; not listed on /admin/verifications; dashboard still shows Rejected with the reason | tests/integration/admin-actions.test.js |

## Use case (UC)

UC-12 and UC-14 have no detailed flows in the SRS; the flows follow the related requirements in the use-case table.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M11-41 | UC-12, FR-55, FR-56, FR-57, FR-73 | UC | Acceptance | UC-12 main flow: admin opens /admin, searches the worker's e-mail, suspends; the signed-in worker clicks any link; admin reactivates | Status Suspended, worker is signed out on the next request; after reactivation status Active and the worker can sign in | manual |
| TC-M11-42 | UC-12, FR-58 | UC | Acceptance | UC-12 exception: admin tries to change their own account | Not possible (no control; crafted request refused) | manual |
| TC-M11-44 | UC-14, FR-63, FR-64, FR-65, BR-09 | UC | Acceptance | UC-14 main flow: worker submits a profile; admin opens Verifications, opens both images full size, approves | Images open; profile Verified; worker dashboard shows Verified | manual |
| TC-M11-45 | UC-14, FR-64, FR-76 | UC | Acceptance | UC-14 alternative: admin rejects with reason `CNIC back is cut off` | Worker sees Rejected with that reason; profile leaves the queue | manual |
| TC-M11-46 | UC-14, FR-64 | UC | Acceptance | UC-14 exception: admin clicks Reject with an empty reason | Refused with a message; profile stays in the queue | manual |

## Error guessing (EG)

Guesses: case and SQL wildcard characters in the search; unknown or malformed account and profile ids; more pending profiles than the page fetches; a reason of spaces only; cancelling a confirmation prompt.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M11-09 | FR-56, NFR-07 | EG | System | Search `WORKER@TEST` (upper case; e-mails are stored lower case), then `%`, then `'` | Upper-case search finds the worker account (pending Q-29); `%` and `'` cause no error and match only e-mails that contain that character | tests/e2e/test_admin.py |
| TC-M11-14 | FR-57, NFR-09 | EG | Integration | Admin calls `setAccountStatus` with a well-formed UUID that matches no account | Refused with a message; no unhandled error page; no account changed (see SR-307) | tests/integration/admin-actions.test.js |
| TC-M11-15 | FR-57, NFR-09 | EG | Integration | Admin calls `setAccountStatus` with userId `abc` | Refused with a message; no account changed | tests/integration/admin-actions.test.js |
| TC-M11-18 | FR-63 | EG | System | Seed 51 pending worker profiles; admin opens /admin/verifications | All 51 pending profiles are listed, and the waiting count matches /admin. Pending Q-05 (see DEF-302) | tests/e2e/test_verifications.py |
| TC-M11-29 | FR-64 | EG | Unit | Reject with a reason of 7 spaces | Refused (no reason after trimming); profile unchanged | tests/unit/verify-schema.test.js |
| TC-M11-39 | FR-64, NFR-09 | EG | Integration | Admin approves a profile id that does not exist | Refused with a message; nothing changed | tests/integration/admin-actions.test.js |
| TC-M11-43 | FR-57, UC-12 | EG | Acceptance | Admin clicks Suspend and cancels the confirmation prompt the UI shows | Account stays Active | manual |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M11-13 | FR-58, BR-08 | SEC | Integration | Account rule 2 without the UI: admin session calls `setAccountStatus` with their own user id and active=false | Refused with a message; admin account stays active | tests/integration/admin-actions.test.js |
| TC-M11-34 | FR-65, NFR-06 | SEC | Integration | CNIC rule 5. Admin session: kind `user`, side `middle`, profileId `..%2F..%2Fetc%2Fpasswd`, and an unknown profile id | HTTP 404 for each; no file outside the upload folder is returned | tests/integration/cnic-route.test.js |
| TC-M11-35 | FR-65, NFR-06 | SEC | System | Guest requests the stored file path directly, e.g. /secure_uploads/<file> and /<file> | HTTP 404 | tests/e2e/test_verifications.py |
| TC-M11-47 | FR-57, FR-64, FR-16 | SEC | Integration | Suspended admin account (token issued before suspension) calls `setAccountStatus` and `reviewVerification` | Both refused; no data changed | tests/integration/admin-actions.test.js |

## Notes

**Assumption (TC-M11-09):** FR-56 does not say whether e-mail search is case-insensitive. Because e-mails are stored in lower case (VR-01) and sign-in ignores case (FR-06), the case expects an upper-case term to match. This is not yet in `0-basis/srs-questions.md`; raise it with the team (same kind of question as Q-20 for job keywords).

**Open questions affecting this module:** Q-03 (reactivation and old sessions, see TC-M1-36), Q-05 (TC-M11-18), Q-08 (TC-M11-49).

## Review notes

- date: 2026-12-27, reviewer: Muhammad Gulfam Afzal
- cases: 47 before, 50 after (3 added, none deleted)
- Restructured into EP, BVA, DT, ST, UC, EG and SEC sections; the two decision tables moved into DT (rules numbered, target-exists condition made explicit), the two state models moved into ST as transition tables.
- Added TC-M11-48 (ST): account rule 6 / invalid "reactivate an active account" had no case ("TC-M11-16 pattern").
- Added TC-M11-49 (ST): Rejected → approve directly, pending Q-08. Added TC-M11-50 (ST): Rejected → non-identity edit keeps Rejected (FR-21); this transition was missing.
- TC-M11-02: EP → ST; it exercises None → Pending → Verified through the waiting count, which was the only case for profile creation.
- TC-M11-43: UC → EG. UC-12 has no SRS alternative flow; the confirmation prompt is a UI detail, so this is an error guess.
- TC-M11-04, 05, 06, 18, 19: Integration → System with e2e paths; they render server-component pages, which the Vitest setup cannot do.
- TC-M11-01: Expected made specific (2 waiting) instead of "the number of profiles waiting".
- TC-M11-18: Expected marked pending Q-05. TC-M11-04/05: "no Next link" → "no second page" (FR-56 says nothing about links).
- Req corrections: NFR-06 on the CNIC 404 cases; NFR-09 on TC-M11-14, 15, 27, 39; FR-21/FR-25 on BR-09 transitions; FR-08 on TC-M11-10; BR-06 on TC-M11-20; FR-16 on TC-M11-47; NFR-07 on TC-M11-09.
