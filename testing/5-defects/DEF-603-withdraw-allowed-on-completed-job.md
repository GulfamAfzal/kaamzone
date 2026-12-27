# DEF-603 · Worker can withdraw an undecided application after the job is COMPLETED

- id: DEF-603
- severity: S3
- priority: P2
- status: Duplicate
- module: M7
- found-by: SR-603
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Employer E posts job J. Workers W1 and W2 apply.
2. E sets W1's application to ACCEPTED (J becomes IN_PROGRESS) and leaves W2's application PENDING.
3. E marks J as COMPLETED.
4. W2 signs in, opens the worker dashboard and clicks "Withdraw" on the application for J, then confirms.

## Expected result
FR-70: "A COMPLETED job cannot be changed again and its applications can no longer change." W2's application should stay PENDING and the withdrawal should be refused with a message. BR-12 and FR-68 define who may withdraw and from which statuses, but do not override FR-70.

## Actual result
Found by code review and not yet confirmed by execution. `withdrawApplication` (lib/actions/application-actions.js:99-103) loads the application without its job and checks only `application.status` against PENDING/REVIEWING/SHORTLISTED/INTERVIEW. It then updates the status to WITHDRAWN. The job status is never read. The worker dashboard renders the Withdraw button from the application status alone (app/dashboard/worker/page.js:114), so the button is offered for J. The same path also allows withdrawal on a CANCELLED job; that case is raised as SRS question Q-26 rather than as part of this defect.

## Evidence
lib/actions/application-actions.js:93-107; app/dashboard/worker/page.js:114; compare `updateApplicationStatus`, which does check the job (application-actions.js:73). Planned test: TC-M7-46.

## Hypothesis (unconfirmed)
The closed-job guard was added only to the employer's status action.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-603 |
| 2026-12-27 | Duplicate | Ahmad Hassan | Duplicate of DEF-506 (M5): same code path, withdrawApplication in application-actions.js:99-103 never reads the job status. Tracked there; a failure of TC-M7-46 should cite DEF-506. |
