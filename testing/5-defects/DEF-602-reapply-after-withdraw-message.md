# DEF-602 · Re-applying after a withdrawal shows "You withdrew your application for this job earlier." instead of the FR-43 message

- id: DEF-602
- severity: S3
- priority: P3
- status: Reported
- module: M7
- found-by: SR-602
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. As a worker with a profile, apply to an OPEN job.
2. Withdraw the application from the worker dashboard (status becomes WITHDRAWN).
3. Call `applyForJob` again for the same job with a valid cover note (directly, or via a second browser tab that still shows the apply form).

## Expected result
FR-43: "A Worker shall be able to apply to the same job only once. A second attempt shows "You have already applied to this job."" FR-68: a withdrawn application "cannot be submitted again".

## Actual result
Found by code review and not yet confirmed by execution. The second application is refused, so FR-68 holds. But lib/actions/application-actions.js:38 returns "You withdrew your application for this job earlier." when the existing application is WITHDRAWN, instead of "You have already applied to this job."

## Evidence
lib/actions/application-actions.js:37-39. Planned test: TC-M7-55.

## Hypothesis (unconfirmed)
A more specific message was added on purpose. The SRS does not allow it, so either the code or the SRS needs to change (team decision).

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-602 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed at application-actions.js:38: WITHDRAWN gets its own message instead of the FR-43 text. S3 (wrong message) kept. |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-102 |
