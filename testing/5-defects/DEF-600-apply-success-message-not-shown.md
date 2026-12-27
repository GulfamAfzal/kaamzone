# DEF-600 · Job detail page never shows "Application submitted successfully!" after a successful apply

- id: DEF-600
- severity: S3
- priority: P2
- status: Reported
- module: M7
- found-by: SR-600
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Sign in as a worker who has a worker profile.
2. Open the detail page `/jobs/<id>` of an OPEN job the worker has not applied to.
3. Type a cover note of 10–500 characters and click "Submit application".
4. Look at what the page shows after the request returns.

## Expected result
UC-08 (SRS §8 Table 26), main flow step 7: "The system saves the application with status PENDING and shows "Application submitted successfully!"" (related FR-44).

## Actual result
Found by code review and not yet confirmed by execution. The server action returns `{ success: "Application submitted successfully!" }` (lib/actions/application-actions.js:47). In components/ApplicationForm.js:10-18, as soon as `state.success` is set, the component renders only "Your application: pending" and "Track or withdraw it from your worker dashboard." The `state.success` text is never rendered anywhere in the component.

## Evidence
components/ApplicationForm.js:10-18; lib/actions/application-actions.js:47. Planned test: TC-M7-22.

## Hypothesis (unconfirmed)
The success branch was written to show the new status and the success string was dropped from it.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-600 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by reading ApplicationForm.js:10-18: state.success is never rendered. S3 (wrong message) kept. |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-103, TC-M7-22: after a valid application the page shows only "Your application: pending" and "Track or withdraw it from your worker dashboard."; "Application submitted successfully!" is never shown (applicant count +1 and dashboard row Pending were correct). Screenshot evidence/RUN-103/TC-M7-22.png |
