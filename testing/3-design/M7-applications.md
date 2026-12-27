# M7 · Applications

- module: M7
- owner: Muhammad Gulfam Afzal
- reviewed-by: Ahmad Hassan, 2026-12-27
- source: lib/actions/application-actions.js, lib/actions/review-actions.js, components/ApplicationForm.js, components/ApplicantStatusForm.js, components/ReviewForm.js, app/jobs/[id]/page.js, app/dashboard/client/jobs/[id]/page.js, app/dashboard/worker/page.js, prisma/schema.prisma (Application, Review)
- basis: SRS §3.7 (FR-40 to FR-47, FR-68, FR-69, FR-71), §4.1 (BR-04, BR-05, BR-11, BR-12, BR-13), §4.2 (VR-40, VR-41), §8 (UC-08 Table 26, UC-09, UC-15, UC-16)

A worker applies once to an OPEN job with a cover note. The employer who owns the job moves the application through its stages and hires. Accepting starts the job (IN_PROGRESS). Mobile numbers are exchanged only after ACCEPTED. A worker may withdraw before a decision. After the job is COMPLETED, the employer and the accepted worker rate each other once. Static review findings are in `2-static/review-applications.md` (SR-600 to SR-604, SR-607 to SR-612, SR-615). Expected messages are quoted from the SRS. Where the SRS gives no exact text (UC-08 A1 and A4, withdrawal, status and review refusals), the expected result is "refused with an error message and nothing changes"; for UC-08 A1/A4 the exact text is pending Q-27.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Only a signed-in worker with a profile can apply | FR-40, UC-08 | DT, UC |
| Cover note length 10–500 | FR-41, VR-40 | BVA, EP, EG |
| Job ID must be a valid UUID and exist | VR-40, UC-08 | EP |
| Only OPEN jobs accept applications, with the SRS message | FR-42, BR-05 | DT, EP |
| One application per worker per job, with the SRS message, also in the database | FR-43, BR-04, NFR-12 | DT, EG |
| New application is PENDING and the applicant count goes up by one | FR-44 | DT, UC |
| Database failure gives the SRS message | UC-08 | UC |
| Worker dashboard: 10 most recent applications plus the total | FR-45 | BVA, EP |
| Applicants page only for the owner, with all listed fields | FR-46 | EP, SEC |
| Employer status changes: allowed values, ACCEPTED on OPEN → IN_PROGRESS, refusals | FR-47 | ST, EP, SEC |
| Withdraw only by the worker, only before a decision, no re-submit | FR-68, BR-12 | ST, SEC |
| Applications of a COMPLETED job cannot change | FR-70, FR-47 | ST |
| Mobile numbers only after ACCEPTED, both directions | FR-69, BR-11 | EP, SEC, EG |
| Review rating 1–5 integer, comment optional ≤500 | FR-71, VR-41 | BVA, EP |
| Reviews only after COMPLETED, only between the parties, once | FR-71, BR-13 | EP, SEC |
| Script payloads in the cover note are shown as text | NFR-07 | EG |
| End-to-end use cases | UC-08, UC-09, UC-15, UC-16 | UC |

## Equivalence partitioning (EP)

Partitions:
- Cover note (VR-40): valid 10–500 characters (TC-M7-11 to 14, BVA); invalid empty or missing (TC-M7-16); invalid shorter than 10 / longer than 500 (BVA section); whitespace only (TC-M7-17, EG).
- Job ID (VR-40): valid UUID of an existing job (TC-M7-09); invalid not a UUID (TC-M7-18); invalid well-formed UUID of no job (TC-M7-19).
- Job status at apply time (FR-42, BR-05): valid OPEN (TC-M7-09), OPEN again after a reopen (TC-M7-84); invalid CANCELLED (TC-M7-05, DT R4), IN_PROGRESS (TC-M7-06), COMPLETED (TC-M7-07).
- Status value sent by the employer (FR-47): valid PENDING, REVIEWING, SHORTLISTED, INTERVIEW, ACCEPTED, REJECTED (ST section); invalid WITHDRAWN (TC-M7-41, ST); invalid unknown value (TC-M7-42).
- Application status for contact sharing (FR-69, BR-11): ACCEPTED shows numbers (TC-M7-58, 60); any other status hides them (TC-M7-59, 61).
- Review rating (VR-41): valid whole number 1–5 (BVA); invalid non-integer (TC-M7-70); invalid missing (TC-M7-71). Comment: absent (TC-M7-75); 1–500 characters (BVA).
- Review job state and reviewer (BR-13): COMPLETED job and a party (TC-M7-76, 80); job not COMPLETED (TC-M7-77); not a party (SEC section).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M7-06 | FR-42, BR-05 | EP | Integration | Worker with profile; job status IN_PROGRESS; valid note | Refused: "This job is no longer accepting applications."; no application created | tests/integration/applications.test.js |
| TC-M7-07 | FR-42, BR-05 | EP | Integration | Worker with profile; job status COMPLETED; valid note | Refused: "This job is no longer accepting applications."; no application created | tests/integration/applications.test.js |
| TC-M7-16 | FR-41, VR-40 | EP | Unit | Valid worker and OPEN job; cover note field empty (and, as a second run, missing from the form data) | Rejected with the cover-note validation message (UC-08 A3); no application created | tests/unit/apply-action.test.js |
| TC-M7-18 | VR-40 | EP | Unit | Valid worker; jobId = "123" (not a UUID); valid note | Rejected with a validation message before the job is looked up (UC-08 step 4 before step 5); no application created | tests/unit/apply-action.test.js |
| TC-M7-19 | VR-40, UC-08 | EP | Integration | Valid worker; jobId = a well-formed UUID that matches no job; valid note | Refused with an error message (UC-08 A4, exact text pending Q-27); no application created | tests/integration/applications.test.js |
| TC-M7-31 | FR-45 | EP | System | Worker with 1 application to job "Fix wiring" (employer "Ali Khan", budget PKR 5000) opens /dashboard/worker | The row shows the job title "Fix wiring", employer "Ali Khan", the budget 5000 and the status; total applications shows 1 | tests/e2e/test_worker_dashboard.py |
| TC-M7-32 | FR-46 | EP | System | Owner employer opens /dashboard/client/jobs/[id] for a job with 2 applicants | Each applicant shows name, location, skills, verification, cover note, application date and status | tests/e2e/test_applicants.py |
| TC-M7-42 | FR-47 | EP | Integration | Owner posts status = "HIRED" (not a status) for a PENDING application of an OPEN job | Refused with a message; status stays PENDING | tests/integration/application-status.test.js |
| TC-M7-58 | FR-69, BR-11 | EP | System | Owner accepts worker W (mobile 03001234567, fake) and reloads the applicants page | W's mobile number is shown on W's applicant card | tests/e2e/test_contact_sharing.py |
| TC-M7-59 | FR-69, BR-11 | EP | System | Applications in PENDING, SHORTLISTED and INTERVIEW on the owner's applicants page | No mobile number shown for any of them | tests/e2e/test_contact_sharing.py |
| TC-M7-60 | FR-69, BR-11 | EP | System | Worker W, after being ACCEPTED, opens /dashboard/worker | The employer's mobile number is shown with that application | tests/e2e/test_contact_sharing.py |
| TC-M7-61 | FR-69, BR-11 | EP | System | Worker W with a PENDING (then REJECTED) application opens the dashboard and the job page | The employer's mobile number is not shown anywhere | tests/e2e/test_contact_sharing.py |
| TC-M7-70 | VR-41 | EP | Unit | Accepted party of a COMPLETED job; rating = 3.5 (not a whole number) | Rejected with a validation message; no review saved | tests/unit/review-action.test.js |
| TC-M7-71 | VR-41 | EP | Unit | Accepted party of a COMPLETED job; rating missing (empty) | Rejected with a validation message; no review saved | tests/unit/review-action.test.js |
| TC-M7-75 | VR-41 | EP | Unit | Accepted party of a COMPLETED job; rating 4, no comment | Accepted (comment is optional); review saved with rating 4 and no comment | tests/unit/review-action.test.js |
| TC-M7-76 | FR-71, BR-13 | EP | Integration | Employer reviews the accepted worker of a COMPLETED job, then submits a second review for the same job | First saved; second refused with a message; one review row by the employer for that job | tests/integration/reviews.test.js |
| TC-M7-77 | FR-71, BR-13 | EP | Integration | Job IN_PROGRESS with an ACCEPTED application; employer submits a review | Refused with a message; no review saved | tests/integration/reviews.test.js |
| TC-M7-80 | FR-71, BR-13 | EP | Integration | Job COMPLETED; the accepted worker rates the employer 5 with comment "Paid on time", then tries again | First saved with reviewer = worker and target = employer; the second attempt is refused with a message | tests/integration/reviews.test.js |
| TC-M7-84 | BR-05, FR-42 | EP | Integration | Job closed (CANCELLED), then reopened (OPEN); worker applies with a valid note | Accepted: "Application submitted successfully!"; one PENDING application | tests/integration/applications.test.js |

## Boundary value analysis (BVA)

Boundaries:
- Cover note (FR-41, VR-40): 10 to 500 characters → 9, 10, 11, 499, 500, 501. Notes have no leading or trailing spaces, so the cases do not depend on Q-23.
- Worker dashboard list (FR-45): 10 most recent → 9, 10, 11 applications.
- Review rating (VR-41): whole number 1 to 5 → 0, 1, 2, 4, 5, 6.
- Review comment (VR-41): optional, at most 500 characters → 499, 500, 501 (no lower bound: the comment may be absent, TC-M7-75).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M7-10 | FR-41, VR-40 | BVA | Unit | Valid worker and OPEN job; cover note of 9 chars ("abcdefghi") | Rejected with the cover-note validation message (UC-08 A3); no application created | tests/unit/apply-action.test.js |
| TC-M7-11 | FR-41, VR-40 | BVA | Unit | Cover note of exactly 10 chars | Accepted: "Application submitted successfully!" | tests/unit/apply-action.test.js |
| TC-M7-12 | FR-41, VR-40 | BVA | Unit | Cover note of 11 chars | Accepted: "Application submitted successfully!" | tests/unit/apply-action.test.js |
| TC-M7-13 | FR-41, VR-40 | BVA | Unit | Cover note of 499 chars | Accepted: "Application submitted successfully!" | tests/unit/apply-action.test.js |
| TC-M7-14 | FR-41, VR-40 | BVA | Unit | Cover note of exactly 500 chars | Accepted: "Application submitted successfully!"; the stored note is all 500 characters | tests/unit/apply-action.test.js |
| TC-M7-15 | FR-41, VR-40 | BVA | Unit | Cover note of 501 chars | Rejected with the cover-note validation message (UC-08 A3); no application created | tests/unit/apply-action.test.js |
| TC-M7-87 | FR-45 | BVA | System | Worker with exactly 9 applications opens /dashboard/worker | All 9 listed; total shows 9 | tests/e2e/test_worker_dashboard.py |
| TC-M7-29 | FR-45 | BVA | System | Worker with exactly 10 applications opens /dashboard/worker | All 10 listed; total shows 10 | tests/e2e/test_worker_dashboard.py |
| TC-M7-30 | FR-45 | BVA | System | Worker with 11 applications opens /dashboard/worker | The 10 most recent are listed and the oldest is not; total shows 11 | tests/e2e/test_worker_dashboard.py |
| TC-M7-64 | FR-71, VR-41 | BVA | Unit | Accepted party of a COMPLETED job; rating = 0 | Rejected with a validation message; no review saved | tests/unit/review-action.test.js |
| TC-M7-65 | FR-71, VR-41 | BVA | Unit | rating = 1 | Accepted; review saved with rating 1 | tests/unit/review-action.test.js |
| TC-M7-66 | FR-71, VR-41 | BVA | Unit | rating = 2 | Accepted; review saved with rating 2 | tests/unit/review-action.test.js |
| TC-M7-67 | FR-71, VR-41 | BVA | Unit | rating = 4 | Accepted; review saved with rating 4 | tests/unit/review-action.test.js |
| TC-M7-68 | FR-71, VR-41 | BVA | Unit | rating = 5 | Accepted; review saved with rating 5 | tests/unit/review-action.test.js |
| TC-M7-69 | FR-71, VR-41 | BVA | Unit | rating = 6 | Rejected with a validation message; no review saved | tests/unit/review-action.test.js |
| TC-M7-72 | FR-71, VR-41 | BVA | Unit | rating 4, comment of 499 chars | Accepted; comment stored in full | tests/unit/review-action.test.js |
| TC-M7-73 | FR-71, VR-41 | BVA | Unit | rating 4, comment of exactly 500 chars | Accepted; comment stored in full | tests/unit/review-action.test.js |
| TC-M7-74 | FR-71, VR-41 | BVA | Unit | rating 4, comment of 501 chars | Rejected with a validation message; no review saved | tests/unit/review-action.test.js |

## Decision table (DT)

Apply for a job (FR-40, FR-42, FR-43, UC-08). Conditions in the order UC-08 checks them: C1 signed in, C2 role is WORKER, C3 has worker profile, C4 job OPEN, C5 already applied. The full table has 2⁵ = 32 columns. Once a condition earlier in the order is N, all later ones are don't-care (–), which leaves 6 rules.

| | R1 | R2 | R3 | R4 | R5 | R6 |
|---|---|---|---|---|---|---|
| C1 signed in | N | Y | Y | Y | Y | Y |
| C2 role WORKER | – | N | Y | Y | Y | Y |
| C3 has profile | – | – | N | Y | Y | Y |
| C4 job OPEN | – | – | – | N | Y | Y |
| C5 already applied | – | – | – | – | Y | N |
| Action | error (A1) | error (A1) | "Please complete your worker profile before applying." | "This job is no longer accepting applications." | "You have already applied to this job." | save PENDING, "Application submitted successfully!" |
| Cases | TC-M7-01 | TC-M7-02, 03 | TC-M7-04 | TC-M7-05 | TC-M7-08 | TC-M7-09 |

R4 with C5 = Y (applied, then the job closed) gives the R4 message, because UC-08 checks the job status (step 5) before the duplicate (step 6). The other non-OPEN statuses of R4 are EP cases TC-M7-06 and TC-M7-07.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M7-01 | FR-40, UC-08 | DT | Unit | DT rule R1: no session; call applyForJob with an OPEN job ID and a 50-char note | Refused with an error message (UC-08 A1, exact text pending Q-27); no application created | tests/unit/apply-action.test.js |
| TC-M7-02 | FR-40, UC-08 | DT | Unit | DT rule R2: session role JOB_PROVIDER; valid job ID and note | Refused with an error message (UC-08 A1, exact text pending Q-27); no application created | tests/unit/apply-action.test.js |
| TC-M7-03 | FR-40, UC-08 | DT | Unit | DT rule R2 (second representative): session role ADMIN; valid job ID and note | Refused with an error message (UC-08 A1, exact text pending Q-27); no application created | tests/unit/apply-action.test.js |
| TC-M7-04 | FR-40, UC-08 | DT | Unit | DT rule R3: role WORKER, no WorkerProfile row; valid job ID and note | Refused: "Please complete your worker profile before applying."; no application created | tests/unit/apply-action.test.js |
| TC-M7-05 | FR-42, BR-05 | DT | Integration | DT rule R4: worker with profile; job status CANCELLED; valid note | Refused: "This job is no longer accepting applications."; no application created | tests/integration/applications.test.js |
| TC-M7-08 | FR-43, BR-04 | DT | Integration | DT rule R5: worker already has a PENDING application to this OPEN job; apply again with a valid note | Refused: "You have already applied to this job."; still exactly one application row | tests/integration/applications.test.js |
| TC-M7-09 | FR-40, FR-44, UC-08 | DT | Integration | DT rule R6: worker with profile, OPEN job, not applied; note of 50 chars | "Application submitted successfully!"; one new application with status PENDING; job applicant count is old count + 1 | tests/integration/applications.test.js |

## State transition (ST)

Application status (FR-44, FR-47, FR-68, FR-70, BR-12).

States: (none) → PENDING on apply; PENDING, REVIEWING, SHORTLISTED, INTERVIEW, ACCEPTED, REJECTED (set by the employer); WITHDRAWN (set by the worker, final).

Valid transitions:
- Apply: (none) → PENDING (TC-M7-09).
- Employer (job owner, job OPEN or IN_PROGRESS), any of the six employer statuses to any other (FR-47), 30 transitions:

| From \ To | PENDING | REVIEWING | SHORTLISTED | INTERVIEW | ACCEPTED | REJECTED |
|---|---|---|---|---|---|---|
| PENDING | – | TC-M7-35 | TC-M7-88 | TC-M7-88 | TC-M7-93 | TC-M7-39 |
| REVIEWING | TC-M7-89 | – | TC-M7-36 | TC-M7-89 | TC-M7-93 | TC-M7-89 |
| SHORTLISTED | TC-M7-90 | TC-M7-90 | – | TC-M7-37 | TC-M7-93 | TC-M7-90 |
| INTERVIEW | TC-M7-91 | TC-M7-91 | TC-M7-91 | – | TC-M7-38 | TC-M7-91 |
| ACCEPTED | TC-M7-94 | TC-M7-94 | TC-M7-94 | TC-M7-94 | – | TC-M7-94 |
| REJECTED | TC-M7-40 | TC-M7-92 | TC-M7-92 | TC-M7-92 | TC-M7-93 | – |

- Side effect: ACCEPTED while the job is OPEN moves the job to IN_PROGRESS (TC-M7-38, 93). Changes on an IN_PROGRESS job are allowed (TC-M7-96). Moves out of ACCEPTED (TC-M7-94) are pending Q-25; a second ACCEPTED (TC-M7-95) is pending Q-24.
- Worker (own application): PENDING, REVIEWING, SHORTLISTED, INTERVIEW → WITHDRAWN (TC-M7-48 to 51).

Invalid transitions (at least one per state): PENDING → WITHDRAWN by the employer (41); PENDING on a CANCELLED job (45); PENDING withdrawn on a COMPLETED job (46); SHORTLISTED on a COMPLETED job (97); INTERVIEW on a CANCELLED job (98); ACCEPTED → WITHDRAWN (52); ACCEPTED on a COMPLETED job (44); REJECTED → WITHDRAWN (53); WITHDRAWN → REVIEWING (43); WITHDRAWN → WITHDRAWN (54); WITHDRAWN → re-apply (55). REVIEWING by a non-owner, and withdrawal by someone else, are in the SEC section (47, 56, 57). PENDING withdrawn on a CANCELLED job (99) is pending Q-26.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M7-35 | FR-47 | ST | Integration | Owner sets PENDING → REVIEWING on an OPEN job | Saved as REVIEWING; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-36 | FR-47 | ST | Integration | Owner sets REVIEWING → SHORTLISTED on an OPEN job | Saved as SHORTLISTED; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-37 | FR-47 | ST | Integration | Owner sets SHORTLISTED → INTERVIEW on an OPEN job | Saved as INTERVIEW; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-38 | FR-47 | ST | Integration | Owner sets INTERVIEW → ACCEPTED on an OPEN job | Application ACCEPTED and job status IN_PROGRESS after the one request | tests/integration/application-status.test.js |
| TC-M7-39 | FR-47 | ST | Integration | Owner sets PENDING → REJECTED on an OPEN job | Saved as REJECTED; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-40 | FR-47 | ST | Integration | Owner sets REJECTED → PENDING on an OPEN job | Saved as PENDING (PENDING is an allowed value) | tests/integration/application-status.test.js |
| TC-M7-88 | FR-47 | ST | Integration | OPEN job with two PENDING applications; owner sets the first to SHORTLISTED and the second to INTERVIEW | Saved as SHORTLISTED and INTERVIEW; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-89 | FR-47 | ST | Integration | OPEN job with three REVIEWING applications; owner sets them to PENDING, INTERVIEW and REJECTED | Each saved with its new status; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-90 | FR-47 | ST | Integration | OPEN job with three SHORTLISTED applications; owner sets them to PENDING, REVIEWING and REJECTED | Each saved with its new status; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-91 | FR-47 | ST | Integration | OPEN job with four INTERVIEW applications; owner sets them to PENDING, REVIEWING, SHORTLISTED and REJECTED | Each saved with its new status; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-92 | FR-47 | ST | Integration | OPEN job with three REJECTED applications; owner sets them to REVIEWING, SHORTLISTED and INTERVIEW | Each saved with its new status; job stays OPEN | tests/integration/application-status.test.js |
| TC-M7-93 | FR-47 | ST | Integration | Four OPEN jobs, one application each in PENDING, REVIEWING, SHORTLISTED and REJECTED; owner sets each to ACCEPTED | Each application ACCEPTED and each job IN_PROGRESS | tests/integration/application-status.test.js |
| TC-M7-94 | FR-47 | ST | Integration | Job IN_PROGRESS with an ACCEPTED application; owner sets it to PENDING, REVIEWING, SHORTLISTED, INTERVIEW and REJECTED in turn (fresh data each time) | FR-47 lists these as allowed values, so each is saved; whether ACCEPTED may be left on an IN_PROGRESS job is pending Q-25 | tests/integration/application-status.test.js |
| TC-M7-95 | FR-47, BR-13 | ST | Integration | Job IN_PROGRESS with one ACCEPTED application; owner sets a second (PENDING) application to ACCEPTED | Pending Q-24 (whether a second worker may be accepted); job stays IN_PROGRESS either way | tests/integration/application-status.test.js |
| TC-M7-96 | FR-47 | ST | Integration | Job IN_PROGRESS (one worker ACCEPTED); owner sets another worker's PENDING application to REJECTED | Saved as REJECTED; job stays IN_PROGRESS; the ACCEPTED application is unchanged | tests/integration/application-status.test.js |
| TC-M7-41 | FR-47 | ST | Integration | Owner posts status = "WITHDRAWN" for a PENDING application | Refused with a message; status stays PENDING | tests/integration/application-status.test.js |
| TC-M7-43 | FR-47 | ST | Integration | Owner sets REVIEWING on a WITHDRAWN application | Refused with a message; status stays WITHDRAWN | tests/integration/application-status.test.js |
| TC-M7-44 | FR-47, FR-70 | ST | Integration | Job COMPLETED; owner changes its ACCEPTED application to REJECTED | Refused with a message; status stays ACCEPTED | tests/integration/application-status.test.js |
| TC-M7-45 | FR-47 | ST | Integration | Job CANCELLED; owner changes a PENDING application to REVIEWING | Refused with a message; status stays PENDING | tests/integration/application-status.test.js |
| TC-M7-97 | FR-47, FR-70 | ST | Integration | Job COMPLETED with a SHORTLISTED application; owner sets it to INTERVIEW | Refused with a message; status stays SHORTLISTED | tests/integration/application-status.test.js |
| TC-M7-98 | FR-47 | ST | Integration | Job CANCELLED with an INTERVIEW application; owner sets it to ACCEPTED | Refused with a message; status stays INTERVIEW and the job stays CANCELLED | tests/integration/application-status.test.js |
| TC-M7-46 | FR-70, FR-68 | ST | Integration | Job COMPLETED with another worker's PENDING application; that worker calls withdrawApplication | Refused with a message; status stays PENDING (FR-70: a COMPLETED job's applications can no longer change) | tests/integration/application-status.test.js |
| TC-M7-99 | FR-68, BR-12, FR-47 | ST | Integration | Job CANCELLED with the worker's PENDING application; the worker calls withdrawApplication | Pending Q-26: FR-68 allows withdrawal from PENDING, FR-47 freezes applications of a closed job | tests/integration/withdraw.test.js |
| TC-M7-48 | FR-68, BR-12 | ST | Integration | Worker withdraws own PENDING application (job OPEN) | Status WITHDRAWN | tests/integration/withdraw.test.js |
| TC-M7-49 | FR-68, BR-12 | ST | Integration | Worker withdraws own REVIEWING application (job OPEN) | Status WITHDRAWN | tests/integration/withdraw.test.js |
| TC-M7-50 | FR-68, BR-12 | ST | Integration | Worker withdraws own SHORTLISTED application (job OPEN) | Status WITHDRAWN | tests/integration/withdraw.test.js |
| TC-M7-51 | FR-68, BR-12 | ST | Integration | Worker withdraws own INTERVIEW application (job OPEN) | Status WITHDRAWN | tests/integration/withdraw.test.js |
| TC-M7-52 | FR-68, BR-12 | ST | Integration | Worker withdraws own ACCEPTED application (job IN_PROGRESS) | Refused with a message; status stays ACCEPTED | tests/integration/withdraw.test.js |
| TC-M7-53 | FR-68, BR-12 | ST | Integration | Worker withdraws own REJECTED application | Refused with a message; status stays REJECTED | tests/integration/withdraw.test.js |
| TC-M7-54 | FR-68 | ST | Integration | Worker withdraws an application that is already WITHDRAWN | Refused with a message; status stays WITHDRAWN | tests/integration/withdraw.test.js |
| TC-M7-55 | FR-68, FR-43 | ST | Integration | After withdrawing, the worker applies to the same OPEN job again with a valid note | Refused: "You have already applied to this job."; no new application; status stays WITHDRAWN | tests/integration/withdraw.test.js |

## Use case (UC)

UC-08 (SRS §8 Table 26): main flow plus one case per alternate flow A1–A6. UC-09, UC-15 and UC-16 have no detailed flows in the SRS, so each gets its main flow only.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M7-22 | UC-08, FR-40, FR-44, FR-45 | UC | System | Main flow: worker with profile signs in, opens an OPEN job, types a 60-char cover note, clicks "Submit application" | Page shows "Application submitted successfully!"; applicant count on the job page is +1; the application appears on /dashboard/worker with status Pending | tests/e2e/test_apply_job.py |
| TC-M7-23 | UC-08, FR-40 | UC | System | A1: (a) guest opens an OPEN job page and posts the apply form directly; (b) employer opens the same page | No apply form is offered; the direct post shows an error (exact text pending Q-27); no application created | tests/e2e/test_apply_job.py |
| TC-M7-24 | UC-08, FR-40 | UC | System | A2: worker account without a profile opens an OPEN job page | "Please complete your worker profile before applying." is shown; no application created | tests/e2e/test_apply_job.py |
| TC-M7-25 | UC-08, VR-40 | UC | System | A3: worker removes the textarea minlength/maxlength in dev tools, submits a 9-char note, then a 501-char note | Each time the validation message is shown and no application is created | tests/e2e/test_apply_job.py |
| TC-M7-26 | UC-08, FR-42 | UC | System | A4: worker opens an OPEN job; in another session the employer closes it (CANCELLED); worker submits a valid note | Error shown: "This job is no longer accepting applications."; no application created | tests/e2e/test_apply_job.py |
| TC-M7-27 | UC-08, FR-43 | UC | System | A5: worker opens the same OPEN job in two tabs, applies in tab 1, then submits in tab 2 | Tab 2 shows "You have already applied to this job."; one application exists | tests/e2e/test_apply_job.py |
| TC-M7-28 | UC-08 | UC | Unit | A6: mock db.application.create to throw a non-unique-key database error; valid worker, OPEN job, valid note | "Failed to submit application. Please try again."; nothing saved | tests/unit/apply-action.test.js |
| TC-M7-81 | UC-09, FR-46, FR-47, FR-69, BR-11 | UC | Acceptance | Employer opens Manage applicants of an OPEN job, reads the cover notes, sets one applicant to SHORTLISTED, then INTERVIEW, then ACCEPTED ("Accept (hire)") | Each new status is shown on the applicant card; after accepting, the job shows In progress and that worker's mobile number is visible; other applicants show no number | tests/e2e/test_applicants.py |
| TC-M7-82 | UC-15, FR-68, BR-12 | UC | Acceptance | Worker opens the dashboard, clicks Withdraw on a PENDING application and confirms | Status becomes Withdrawn; Withdraw is no longer offered for it; the job page does not let the worker apply again | tests/e2e/test_withdraw.py |
| TC-M7-83 | UC-16, FR-33, FR-70, FR-71, BR-13, VR-41 | UC | Acceptance | Employer marks the IN_PROGRESS job completed (confirms the dialog); employer rates the worker 4 with a comment; worker rates the employer 5 without a comment; each tries a second review | Job is COMPLETED; both reviews are saved and shown; each second review is refused | tests/e2e/test_reviews.py |

## Error guessing (EG)

Error guesses: whitespace-only note; outer spaces around a short note; duplicate rows written past the action; double submit; contact data lost from the 10-row dashboard; script payload in the note.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M7-17 | FR-41, VR-40 | EG | Unit | Cover note of 12 spaces only | Rejected with the cover-note validation message; no application created (pending Q-23: if outer spaces count, 12 spaces would be 12 characters) | tests/unit/apply-action.test.js |
| TC-M7-86 | FR-41, VR-40 | EG | Unit | Cover note "  abcdefghi  " (9 letters plus 2 spaces each side, 13 characters raw) | Pending Q-23: rejected with the validation message if outer spaces do not count, accepted if they do | tests/unit/apply-action.test.js |
| TC-M7-20 | BR-04, NFR-12 | EG | Integration | Insert two Application rows with the same (jobId, workerId) directly through Prisma | The second insert fails on the unique key; one row remains | tests/integration/applications.test.js |
| TC-M7-21 | FR-43, BR-04, NFR-12 | EG | Integration | Fire two applyForJob calls for the same worker and job in parallel | Exactly one application exists; one call returns "Application submitted successfully!", the other "You have already applied to this job." | tests/integration/applications.test.js |
| TC-M7-62 | FR-69, FR-71 | EG | System | W accepted on job J1, J1 then COMPLETED; W then applies to 10 other jobs; W looks for J1 in the app | W can still see the employer's mobile number for J1 and can still rate the employer | tests/e2e/test_contact_sharing.py |
| TC-M7-100 | NFR-07, FR-46 | EG | System | Worker applies with cover note `<script>alert(1)</script> I can start Monday` ; owner opens the applicants page | The note is shown as plain text; no script runs and no dialog appears | tests/e2e/test_applicants.py |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M7-33 | FR-46, FR-47, NFR-05 | SEC | System | Employer B opens /dashboard/client/jobs/[id] of employer A's job | No applicant data shown ("Page not found" or a refusal) | tests/e2e/test_applicants.py |
| TC-M7-34 | FR-46, FR-11, FR-12 | SEC | System | Worker, then guest, opens /dashboard/client/jobs/[id] | No applicant data shown; the worker is redirected to /dashboard/worker, the guest to the sign-in page | tests/e2e/test_applicants.py |
| TC-M7-47 | FR-47, FR-16 | SEC | Integration | Employer B (not owner) calls updateApplicationStatus on A's PENDING application with REVIEWING | Refused with a message; status stays PENDING | tests/integration/application-status.test.js |
| TC-M7-56 | BR-12, FR-16 | SEC | Integration | Worker W2 calls withdrawApplication with W1's PENDING application ID | Refused with a message; status stays PENDING | tests/integration/withdraw.test.js |
| TC-M7-57 | BR-12, FR-16 | SEC | Integration | The job's owner (employer) calls withdrawApplication on a PENDING application of their job | Refused with a message; status stays PENDING | tests/integration/withdraw.test.js |
| TC-M7-63 | BR-11, FR-69 | SEC | System | View the HTML source and network responses of the applicants page and job page before acceptance | No mobile number of either party appears in the HTML or RSC payload | manual |
| TC-M7-78 | BR-13 | SEC | Integration | Job COMPLETED; a worker whose application was REJECTED submits a review using their own application ID | Refused with a message; no review saved | tests/integration/reviews.test.js |
| TC-M7-79 | BR-13 | SEC | Integration | Job COMPLETED; an unrelated worker submits a review with the accepted application's ID | Refused with a message; no review saved | tests/integration/reviews.test.js |

## Notes

### Assumptions and open questions (see `0-basis/srs-questions.md`)
- Q-23: whether outer spaces count toward 10–500 is open. BVA cases use notes with no leading or trailing spaces; TC-M7-17 and TC-M7-86 depend on the answer.
- Q-24 / Q-25: accepting a second worker (TC-M7-95) and moving ACCEPTED back (TC-M7-94) have no firm expected result until the team answers.
- Q-26: withdrawal on a CANCELLED job (TC-M7-99).
- Q-27: UC-08 A1/A4 have no SRS text. The review, withdrawal and status refusals have none either. Expected is "refused with a message, nothing changes".
- Q-14: whether WITHDRAWN applications still count toward the applicant count is open; no case here asserts the count after a withdrawal.
- The static review file numbers its questions Q1–Q6. They map to Q-23, Q-24, Q-25, Q-14, Q-26 and Q-27.
- Mobile numbers in examples are fake test data.

## Review notes

- date: 2026-12-27
- reviewer: Ahmad Hassan
- cases: 85 before → 99 after (1 deleted, 15 added)

Changes:
- Restructured the single table into one section per technique (EP, BVA, DT, ST, UC, EG, SEC). Partitions and boundaries listed at the top of EP and BVA. The decision table moved from Notes into DT, the state list into ST. IDs kept.
- Deleted TC-M7-85 as a duplicate of TC-M7-22 (both check the applicant count rises by one after applying); its /jobs list part had no requirement behind it (FR-35 does not list an applicant count).
- ST did not cover every valid employer transition (6 of 30). Added TC-M7-88 to 93 and 96 so every transition between the six employer statuses has a case (see the matrix), plus TC-M7-94 (ACCEPTED → other, pending Q-25) and TC-M7-95 (second ACCEPTED, pending Q-24). Added invalid transitions for SHORTLISTED and INTERVIEW (TC-M7-97, 98), which had none, and TC-M7-99 (withdraw on CANCELLED, pending Q-26).
- BVA for FR-45 lacked the value below 10: added TC-M7-87 (9 applications).
- EG: added TC-M7-86 (outer spaces around a 9-char note, pending Q-23) and TC-M7-100 (script payload in the cover note, NFR-07).
- Expected cells: removed claims not in the SRS ("success message" on status changes and withdrawal, "typed text stays" in A3, "newest first" for FR-45, "PKR 5,000" formatting). Added "pending Q-xx" where the result depends on an open question (A1, A4, TC-M7-17).
- Req: added NFR-12 to the database-uniqueness cases (TC-M7-20, 21), FR-11/FR-12 to TC-M7-34, FR-16 to the direct server-action refusals (TC-M7-47, 56, 57), NFR-05 to TC-M7-33.
- TC-M7-34 now states the redirects from FR-11 and FR-12 instead of "redirected away".
