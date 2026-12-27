# DEF-502 · Changing a job status throws instead of showing an error message when the database write fails

- id: DEF-502
- severity: S3
- priority: P3
- status: Reported
- module: M5
- found-by: SR-502
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27
## Steps to reproduce
1. Sign in as an Employer who owns an OPEN job; open /dashboard/client/jobs/<id>.
2. Stop the database (or make the job row locked) after the page has loaded.
3. Click "Close job" and confirm.

## Expected result
FR-33: "An Employer shall be able to close an OPEN job (status becomes CANCELLED), and reopen a CANCELLED job (status becomes OPEN). Every change shows a success or error message."

## Actual result
Found by code review, not yet confirmed by execution. In `updateJobStatus`, `lib/actions/job-actions.js:102` calls `db.job.update` with no try/catch, so a database error propagates out of the server action instead of returning `{ error }`. The lookup at line 95 is also unguarded. `createJob` (line 46) and `updateJob` (line 69) do catch their writes.

## Evidence
lib/actions/job-actions.js:95, lib/actions/job-actions.js:102.

## Hypothesis (unconfirmed)
The user would see the global error page (app/error.js) or an unhandled action error rather than a message next to the button.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-502 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: job-actions.js:95 and :102 have no try/catch, unlike createJob and updateJob; S3 kept (missing error message). |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-102 |
