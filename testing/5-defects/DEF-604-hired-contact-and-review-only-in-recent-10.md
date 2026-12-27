# DEF-604 · Worker sees the employer's phone and the review form only while the application is among their 10 most recent

- id: DEF-604
- severity: S3
- priority: P2
- status: Reported
- module: M7
- found-by: SR-604
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Worker W applies to job J1. The employer accepts W (J1 IN_PROGRESS), then marks J1 COMPLETED.
2. W then applies to 10 other jobs.
3. W opens the worker dashboard and looks for J1, the employer's mobile number and the review form.
4. W opens `/jobs/<J1>`.

## Expected result
FR-69: "After an application is ACCEPTED, … the Worker shall see the Employer's mobile number." FR-71: "After a job is COMPLETED, the Employer and the accepted Worker shall each be able to rate the other once …" (BR-11, BR-13).

## Actual result
Found by code review and not yet confirmed by execution. The employer phone (app/dashboard/worker/page.js:106-108) and the worker's ReviewForm (page.js:109-111) are rendered only inside `myApplications`, which is `take: 10` ordered by `appliedAt desc` (page.js:29-34). The job detail page shows a worker only "Your application: accepted" (components/ApplicationForm.js:10-17), with no phone or review form. No other worker page lists applications. Once J1 drops out of the 10 most recent, W has no way in the UI to see the employer's number or to rate the employer. The employer side (app/dashboard/client/jobs/[id]/page.js) is not affected.

## Evidence
app/dashboard/worker/page.js:29-34, 106-111; app/jobs/[id]/page.js:79; components/ApplicationForm.js:10-17. Planned test: TC-M7-62.

## Hypothesis (unconfirmed)
The post-hire features were attached to the dashboard summary list rather than to a page per application.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-604 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: phone and ReviewForm render only inside the take: 10 list (worker/page.js:29-34, 106-111); jobs/[id] shows neither. S3 kept: both work until 10 newer applications exist, and the employer still sees the number (FR-69 employer side) so contact is possible. |
