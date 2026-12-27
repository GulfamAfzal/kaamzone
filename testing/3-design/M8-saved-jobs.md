# M8 · Saved Jobs

- module: M8
- owner: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- source: lib/actions/saved-actions.js, components/SaveJobButton.js, app/jobs/[id]/page.js, app/dashboard/saved/page.js, prisma/schema.prisma (SavedJob)
- basis: SRS §3.8 (FR-48 to FR-50), §8 (UC-10)

A worker saves a job from its detail page and removes it again with the same button. The saved jobs page lists them, newest first, with each job's current status. Only workers see the button, and the server refuses saves from any other role. The database keeps one row per (user, job). Static review found no contradiction in this module (see `2-static/review-applications.md`). FR-48 asks for "a short confirmation message" without exact text, so the cases check that a short message appears.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Worker can save and unsave with the same button, with a confirmation | FR-48 | ST |
| Saved list is the worker's own, newest first, with current status | FR-49 | EP, SEC |
| Button only for workers; other roles refused on the server | FR-50 | EP, SEC |
| Bad job references are refused | FR-48 | EG |
| No duplicate saved rows | FR-48, NFR-12 | EG |
| End-to-end use case | UC-10 | UC |

## Equivalence partitioning (EP)

Partitions:
- Role viewing /jobs/[id] (FR-50): valid WORKER sees the button (TC-M8-03); invalid JOB_PROVIDER (TC-M8-09), ADMIN (TC-M8-10), guest (TC-M8-11). Server-side refusal of each invalid role is in SEC.
- Saved list content (FR-49): several saved jobs (TC-M8-05); a saved job whose status changed (TC-M8-06); no saved jobs (TC-M8-07).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M8-05 | FR-49 | EP | System | Employer posts job A, then job B; worker saves A, then B; worker opens /dashboard/saved | Both listed; B is above A (newest first under either reading of "newest", see Notes) | tests/e2e/test_saved_jobs.py |
| TC-M8-06 | FR-49 | EP | System | Worker saves an OPEN job; the employer closes it (CANCELLED); worker opens /dashboard/saved | The job is still listed and its status shows as closed/cancelled, not open | tests/e2e/test_saved_jobs.py |
| TC-M8-07 | FR-49 | EP | System | Worker with no saved jobs opens /dashboard/saved | The page loads with no job cards | tests/e2e/test_saved_jobs.py |
| TC-M8-09 | FR-50 | EP | System | Employer opens /jobs/[id] | No "Save job" button | tests/e2e/test_saved_jobs.py |
| TC-M8-10 | FR-50 | EP | System | Admin opens /jobs/[id] | No "Save job" button | tests/e2e/test_saved_jobs.py |
| TC-M8-11 | FR-50 | EP | System | Guest opens /jobs/[id] | No "Save job" button | tests/e2e/test_saved_jobs.py |

## State transition (ST)

States of one (worker, job) pair: NOT_SAVED ⇄ SAVED, toggled by the same button (FR-48).

- Valid: NOT_SAVED → SAVED (TC-M8-01, 03), SAVED → NOT_SAVED (TC-M8-02, 03). SAVED persists across a reload (TC-M8-04).
- Invalid: a toggle by a non-worker in either state (SEC: TC-M8-12 to 14), or on a job that does not exist (EG: TC-M8-16, 17). A second SAVED row for the same pair (EG: TC-M8-18, 19).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M8-01 | FR-48 | ST | Integration | Worker (not saved yet) calls toggleSavedJob for an OPEN job | One SavedJob row for (worker, job); the result says it is saved | tests/integration/saved-jobs.test.js |
| TC-M8-02 | FR-48 | ST | Integration | Same worker calls toggleSavedJob again for the same job | The row is removed; the result says it is not saved | tests/integration/saved-jobs.test.js |
| TC-M8-03 | FR-48, FR-50 | ST | System | Worker opens /jobs/[id] and clicks "Save job", then clicks the same button again | First click: a short confirmation that the job was saved, and the button now offers removal. Second click: a short confirmation that it was removed, and the button offers saving again | tests/e2e/test_saved_jobs.py |
| TC-M8-04 | FR-48 | ST | System | Worker saves a job, then reloads the page | The button still shows the saved state (the save persisted) | tests/e2e/test_saved_jobs.py |

## Use case (UC)

UC-10 has no detailed flow in the SRS: main flow only.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M8-20 | UC-10, FR-48, FR-49, FR-50 | UC | Acceptance | Worker signs in, opens an OPEN job, saves it, opens Saved jobs from the menu, opens the job from the list, removes it, returns to Saved jobs | A short confirmation at each save and remove; the job appears in the list after saving and is gone after removing | tests/e2e/test_saved_jobs.py |

## Error guessing (EG)

Error guesses: malformed job ID, ID of a job that does not exist, duplicate rows past the action, double click.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M8-16 | FR-48, NFR-09 | EG | Unit | Worker calls toggleSavedJob("not-a-uuid") | Refused with a message; no row created | tests/unit/saved-action.test.js |
| TC-M8-17 | FR-48, NFR-09 | EG | Integration | Worker calls toggleSavedJob with a well-formed UUID that matches no job | Refused with a message; no row created | tests/integration/saved-jobs.test.js |
| TC-M8-18 | FR-48, NFR-12 | EG | Integration | Insert two SavedJob rows for the same (user, job) through Prisma | The second insert fails on the unique key; one row remains | tests/integration/saved-jobs.test.js |
| TC-M8-19 | FR-48, NFR-12 | EG | System | Worker double-clicks "Save job" quickly | The job ends saved or not saved, never two rows; the button state matches /dashboard/saved | tests/e2e/test_saved_jobs.py |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M8-08 | FR-49 | SEC | System | Workers W1 and W2 each save different jobs; W1 opens /dashboard/saved | Only W1's saved jobs are listed | tests/e2e/test_saved_jobs.py |
| TC-M8-12 | FR-50, FR-16 | SEC | Unit | Session role JOB_PROVIDER calls toggleSavedJob with a valid job ID | Refused with a message; no SavedJob row created | tests/unit/saved-action.test.js |
| TC-M8-13 | FR-50, FR-16 | SEC | Unit | Session role ADMIN calls toggleSavedJob with a valid job ID | Refused with a message; no SavedJob row created | tests/unit/saved-action.test.js |
| TC-M8-14 | FR-50, FR-48, FR-16 | SEC | Unit | No session calls toggleSavedJob with a valid job ID | Refused with a message; no SavedJob row created | tests/unit/saved-action.test.js |
| TC-M8-15 | FR-50, FR-49, FR-11 | SEC | System | Employer, then guest, opens /dashboard/saved | No saved jobs page: the employer is sent away from the page, the guest is redirected to the sign-in page (FR-11) | tests/e2e/test_saved_jobs.py |

## Notes

- FR-48 gives no exact confirmation text, so the cases check that a short message appears, not its wording.
- FR-49 "newest first" can mean newest saved or newest posted (Q-30). TC-M8-05 posts and saves in the same order so both readings give the same order. If the team wants one reading tested, add an SRS question.
- The SRS does not say whether CANCELLED or COMPLETED jobs can still be saved. No case asserts either way.
- FR-50 does not say where an employer who opens /dashboard/saved is sent, so TC-M8-15 only checks that the page is not shown.

## Review notes

- date: 2026-12-27
- reviewer: Muhammad Gulfam Afzal
- cases: 20 before → 20 after (none added or deleted)

Changes:
- Restructured into one section per technique (EP, ST, UC, EG, SEC). The state list moved from Notes into ST; partitions listed at the top of EP.
- TC-M8-03 and TC-M8-04 changed from EP to ST: they exercise the NOT_SAVED ⇄ SAVED toggle and its persistence, not a class of inputs.
- TC-M8-05: the steps now fix the posting order, because "newest first" in FR-49 is ambiguous (saved date or posted date).
- TC-M8-07: Expected no longer claims an "empty list" message; FR-49 does not define one.
- Req: added FR-16 to the direct server-action refusals (TC-M8-12 to 14), NFR-12 to the uniqueness cases (TC-M8-18, 19), NFR-09 to the bad-ID refusals (TC-M8-16, 17), FR-11 to TC-M8-15 and FR-50 to TC-M8-03 (the worker sees the button).
- No BVA or DT: FR-48 to FR-50 have no bounded input and no combination of conditions beyond role, which EP and SEC cover.
