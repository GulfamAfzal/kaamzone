# M10 · Dashboards

- module: M10
- owner: Muhammad Gulfam Afzal
- reviewed-by: Ahmad Hassan, 2026-12-27
- source: app/dashboard/worker/page.js, app/dashboard/client/page.js, lib/data/skills.js
- basis: SRS §3 FR-53, FR-54

The worker dashboard (/dashboard/worker) shows the Worker's verification status, the real number of matching jobs and up to 20 OPEN jobs in the Worker's province and district whose category matches the Worker's skills (Other and Moving match everyone), newest first, plus links to edit the profile and to saved jobs. The employer dashboard (/dashboard/client) shows the verification status, counts of OPEN jobs, jobs in progress and PENDING applications, and the 6 most recent jobs with applicant counts. Cases are integration level (render the page with a mocked session and a seeded test database) or system level in the browser. Role routing to these pages is M2, not repeated here.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Worker sees own verification status (pending, verified, rejected) | FR-53, FR-76 | EP |
| Matching = OPEN, same province and district, category from skills or Other/Moving | FR-53 | EP, EG |
| Up to 20 jobs listed, count shows the real total (19, 20, 21 matches) | FR-53 | BVA |
| Matching jobs newest first | FR-53 | EP |
| Links to edit profile and saved jobs | FR-53 | EP |
| Employer sees own verification status | FR-54 | EP |
| Counts of OPEN, IN_PROGRESS jobs and PENDING applications are correct and own only | FR-54 | EP |
| 6 most recent jobs with applicant counts (5, 6, 7 jobs) | FR-54 | BVA, EP |
| Both dashboards load for the seeded accounts | FR-53, FR-54 | SMOKE |

## Equivalence partitioning (EP)

Partitions:
- Worker verification (FR-53, FR-76): verified; pending; rejected with a reason.
- Job against worker (FR-53): category covered by a skill; category not covered; Other or Moving (match everyone); other district; other province; status not OPEN. The skill-to-category mapping is not in the SRS (pending Q-22); cases use the obvious pairs (Plumber to Plumbing, Electrician to Electrical, Driver to Driving).
- Employer verification (FR-54): verified; pending; rejected.
- Employer counts (FR-54): own jobs and applications by status; another employer's data; no jobs; PENDING applications on a CANCELLED job (pending Q-21).
- Applicant count per recent job: 0, 1, several PENDING; WITHDRAWN and REJECTED included or not (pending Q-14).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M10-01 | FR-53, FR-76 | EP | Integration | Worker profiles with isVerified false and no rejection; isVerified true; rejected with the reason "CNIC image unreadable" | Status shown as "Pending review", "Verified", and "Rejected" with the reason "CNIC image unreadable" respectively | tests/integration/dashboards.test.js |
| TC-M10-02 | FR-53 | EP | Integration | Worker in Punjab/Lahore with skill Plumber; OPEN jobs in Lahore: Plumbing, Electrical, Other, Moving | Listed: Plumbing, Other, Moving. Not listed: Electrical. Count 3 (skill mapping pending Q-22) | tests/integration/dashboards.test.js |
| TC-M10-03 | FR-53 | EP | Integration | Worker with skills Electrician and Driver; OPEN jobs in own district: Electrical, Driving, Cooking | Electrical and Driving listed, Cooking not (skill mapping pending Q-22) | tests/integration/dashboards.test.js |
| TC-M10-04 | FR-53 | EP | Integration | Worker in Punjab/Lahore, skill Plumber; Plumbing jobs in Punjab/Multan and in Sindh/Karachi | Neither listed; count 0; empty-state text, no error | tests/integration/dashboards.test.js |
| TC-M10-06 | FR-53 | EP | Integration | Worker's district has matching Plumbing jobs in CANCELLED, IN_PROGRESS, COMPLETED and OPEN | Only the OPEN one listed and counted | tests/integration/dashboards.test.js |
| TC-M10-10 | FR-53 | EP | Integration | 3 matching jobs created at t1 < t2 < t3 | Order on the dashboard t3, t2, t1 | tests/integration/dashboards.test.js |
| TC-M10-11 | FR-53 | EP | System | Worker opens the dashboard; clicks the edit profile link, goes back, clicks the saved jobs link | The first link opens the worker's profile form filled with the saved values; the second opens the saved jobs list (FR-49) | tests/e2e/test_dashboards.py |
| TC-M10-13 | FR-54 | EP | Integration | Employer profiles not verified (no reason), verified, rejected with a reason | Verification status shown as pending, verified, rejected respectively | tests/integration/dashboards.test.js |
| TC-M10-14 | FR-54 | EP | Integration | Employer A: 2 OPEN, 1 IN_PROGRESS, 1 CANCELLED, 1 COMPLETED jobs; on A's OPEN and IN_PROGRESS jobs: 3 PENDING, 1 REVIEWING, 1 ACCEPTED, 1 WITHDRAWN applications. Employer B: 4 OPEN jobs with 2 PENDING applications | A sees Open jobs 2, Jobs in progress 1, New applications 3 (B's data not counted) | tests/integration/dashboards.test.js |
| TC-M10-21 | FR-54 | EP | Integration | Employer with 1 OPEN job (1 PENDING application) and 1 CANCELLED job (1 PENDING application) | Pending Q-21: New applications 1 if PENDING applications on cancelled jobs are excluded, 2 if included | tests/integration/dashboards.test.js |
| TC-M10-15 | FR-54 | EP | Integration | Employer with no jobs | Counts 0, 0, 0; empty recent-jobs area; no error | tests/integration/dashboards.test.js |
| TC-M10-19 | FR-54 | EP | Integration | Recent jobs with 0, 1 and 4 PENDING applications | Each recent job shows its applicant count 0, 1, 4 | tests/integration/dashboards.test.js |
| TC-M10-22 | FR-54 | EP | Integration | Recent job with 1 PENDING, 1 WITHDRAWN and 1 REJECTED application | Pending Q-14: applicant count 1 if WITHDRAWN and REJECTED are excluded, 3 if included | tests/integration/dashboards.test.js |

## Boundary value analysis (BVA)

Ranges:
- Worker matching jobs shown (FR-53): at most 20; values 19, 20, 21. The count must show the real total, also above 20.
- Employer recent jobs (FR-54): at most 6; values 5, 6, 7.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M10-07 | FR-53 | BVA | Integration | 19 matching OPEN jobs | 19 listed; count 19 | tests/integration/dashboards.test.js |
| TC-M10-08 | FR-53 | BVA | Integration | 20 matching OPEN jobs | 20 listed; count 20 | tests/integration/dashboards.test.js |
| TC-M10-09 | FR-53 | BVA | Integration | 21 matching OPEN jobs | 20 listed (the 20 newest; the oldest is missing); count 21 | tests/integration/dashboards.test.js |
| TC-M10-16 | FR-54 | BVA | Integration | Employer with 5 jobs | 5 recent jobs listed | tests/integration/dashboards.test.js |
| TC-M10-17 | FR-54 | BVA | Integration | Employer with 6 jobs | 6 recent jobs listed | tests/integration/dashboards.test.js |
| TC-M10-18 | FR-54 | BVA | Integration | Employer with 7 jobs created t1..t7 | 6 listed, t7 first down to t2; t1 not listed | tests/integration/dashboards.test.js |

## Error guessing (EG)

Error guesses: same district name in two provinces; worker with no skills.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M10-05 | FR-53 | EG | Integration | Worker in province A, district X; a Plumbing job in province B with a district also named X (craft test data) | Not listed: both province and district must match | tests/integration/dashboards.test.js |
| TC-M10-12 | FR-53 | EG | Integration | Worker whose skills list is empty (data edited directly); OPEN jobs in own district: Other, Moving, Plumbing | Other and Moving listed; Plumbing not; no error | tests/integration/dashboards.test.js |

## Smoke (SMOKE)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M10-20 | FR-53, FR-54 | SMOKE | System | Sign in as the seeded Worker, open /dashboard/worker; sign in as the seeded Employer, open /dashboard/client | Both dashboards load with status, counts and lists; no error page | tests/e2e/test_dashboards.py |

## Notes

### Worker matching rule (FR-53)

A job is matching when all hold: status OPEN; job.province = worker.province; job.district = worker.district; job.category is Other, or Moving, or a category covered by one of the worker's skills. The skill-to-category mapping is not in the SRS (Q-22).

### Open questions (SRS ambiguities, see `0-basis/srs-questions.md`)

- Q-14 (FR-54, FR-37): does "applicant counts" include WITHDRAWN and REJECTED applications? The code counts all applications (SR-514). TC-M10-19 uses only PENDING applications to stay neutral; TC-M10-22 asks the question directly.
- Q-21 (FR-54): should "new (PENDING) applications" include PENDING applications on CANCELLED jobs? TC-M10-14 places PENDING applications on OPEN and IN_PROGRESS jobs only; TC-M10-21 asks the question directly.
- Q-22 (FR-53): the mapping from worker skills to job categories (e.g. Security Guard, General Labor). The team should confirm `lib/data/skills.js` as the intended mapping.

## Review notes

- date: 2026-12-27, reviewer: Ahmad Hassan
- cases: 20 before, 22 after (no case deleted; 2 added: TC-M10-21, TC-M10-22)
- per technique after (counted by script): EP 13, BVA 6, EG 2, SMOKE 1

Changes:
- Restructured into one table per technique; the limit boundaries moved from Notes to the BVA ranges list; partitions listed at the top of EP.
- TC-M10-01 now traces to FR-76 too and quotes its status words ("Verified", "Pending review", "Rejected" with the reason).
- TC-M10-11 Expected no longer names the URL paths taken from the code; it states what FR-53 asks (links to edit the profile and to saved jobs).
- TC-M10-14 now says on which jobs the applications sit, so Q-21 does not affect it.
- Added TC-M10-21 (pending Q-21) and TC-M10-22 (pending Q-14), and marked TC-M10-02, TC-M10-03 as pending Q-22. Local question numbers Q4, Q12, Q13 replaced with the global Q-14, Q-21, Q-22.
