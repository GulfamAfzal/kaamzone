# DEF-505 · Owner cannot move an IN_PROGRESS job back to OPEN from the manage-job page

- id: DEF-505
- severity: S3
- priority: P3
- status: Reported
- module: M5
- found-by: SR-505
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27
## Steps to reproduce
1. Sign in as an Employer who owns an OPEN job with one application.
2. Accept the applicant (job becomes IN_PROGRESS).
3. On /dashboard/client/jobs/<id> look for a control that sets the job back to OPEN.

## Expected result
BR-10: "Job status changes by the owner: OPEN to CANCELLED, CANCELLED to OPEN, IN_PROGRESS to COMPLETED or OPEN. ..."

## Actual result
Found by code review, not yet confirmed by execution. `app/dashboard/client/jobs/[id]/page.js:54` renders only "Mark completed" for an IN_PROGRESS job; lines 52-53 render Close and Reopen only for OPEN and CANCELLED. The server action allows IN_PROGRESS to OPEN (`lib/actions/job-actions.js:82`), but the owner has no way to send it through the user interface.

## Evidence
app/dashboard/client/jobs/[id]/page.js:52-54; lib/actions/job-actions.js:79-84.

## Hypothesis (unconfirmed)
The button was left out, possibly because the effect on the accepted application is undefined (see SR-513).

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-505 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: page.js:52-54 has no IN_PROGRESS to OPEN control though BR-10 and job-actions.js:82 allow it; S3 kept. |
