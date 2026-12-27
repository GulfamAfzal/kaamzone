# DEF-504 · Administrator has no page to change a job's status

- id: DEF-504
- severity: S3
- priority: P2
- status: Reported
- module: M5
- found-by: SR-504
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27
## Steps to reproduce
1. Sign in as the Administrator.
2. Open /admin and look for jobs and status controls.
3. Open /jobs/<id> of any job, then /dashboard/client/jobs/<id>.

## Expected result
BR-10: "... An administrator may set any status." FR-34: "Only the job owner or an Administrator shall be able to change a job's status."

## Actual result
Found by code review, not yet confirmed by execution.
- `lib/actions/job-actions.js:90-100` accepts ADMIN and skips the owner and transition checks, so the server side allows it.
- The only page with status buttons is `app/dashboard/client/jobs/[id]/page.js`, which calls `requireUser(['JOB_PROVIDER'])` at line 22, so an Administrator is redirected to /dashboard (then /admin).
- `app/admin/page.js:18-19` only counts jobs; no job list or status control. `app/jobs/[id]/page.js` shows no controls to an Administrator.

## Evidence
lib/actions/job-actions.js:90-100; app/dashboard/client/jobs/[id]/page.js:22; app/admin/page.js:18-19, app/admin/page.js:35.

## Hypothesis (unconfirmed)
The admin job-moderation screen was never built; only the server action supports the admin path.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-504 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: only status UI is the JOB_PROVIDER-only manage page (line 22); admin page has counts only; S3 kept (server path exists, no UI). |
