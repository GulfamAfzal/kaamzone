# DEF-506 · A worker can still withdraw a pending application after the job is COMPLETED

- id: DEF-506
- severity: S3
- priority: P2
- status: Reported
- module: M5
- found-by: SR-506
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27
## Steps to reproduce
1. Employer posts a job; Worker A and Worker B apply (both PENDING).
2. Employer accepts Worker A (job IN_PROGRESS), then marks the job completed (COMPLETED).
3. Sign in as Worker B, open /dashboard/worker and click "Withdraw" on the application for that job.

## Expected result
FR-70: "The owner shall be able to mark an IN_PROGRESS job as COMPLETED after asking for confirmation. A COMPLETED job cannot be changed again and its applications can no longer change."

## Actual result
Found by code review, not yet confirmed by execution. `withdrawApplication` in `lib/actions/application-actions.js:99-103` checks only that the application is PENDING, REVIEWING, SHORTLISTED or INTERVIEW and then sets it to WITHDRAWN. It does not look at the job status. The worker dashboard shows the Withdraw button by application status only (`app/dashboard/worker/page.js:115`). `updateApplicationStatus` does refuse changes on COMPLETED and CANCELLED jobs (`application-actions.js:73`).

## Evidence
lib/actions/application-actions.js:73, lib/actions/application-actions.js:99-103; app/dashboard/worker/page.js:115.

## Hypothesis (unconfirmed)
The closed-job guard was added to the employer path only. Same gap likely for CANCELLED jobs; the SRS rule for those belongs to M7 (BR-12).

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-506 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: withdrawApplication (application-actions.js:99-103) never reads the job status. Original of DEF-603 (same root cause). Worker page line 114 corrected to 115. |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-102 |
