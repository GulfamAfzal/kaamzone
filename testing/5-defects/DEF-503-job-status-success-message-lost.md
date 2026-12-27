# DEF-503 · Success message after Close, Reopen or Mark completed is likely never shown on the manage-job page

- id: DEF-503
- severity: S3
- priority: P3
- status: Reported
- module: M5
- found-by: SR-503
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27
## Steps to reproduce
1. Sign in as an Employer who owns an OPEN job; open /dashboard/client/jobs/<id>.
2. Click "Close job" and confirm.
3. Look for a success message; then click "Reopen job" and look again.

## Expected result
FR-33: "... Every change shows a success or error message."

## Actual result
Found by code review, not yet confirmed by execution.
- Observation: `components/ActionButton.js:16` shows `state.success` only inside the ActionButton that sent the action. In `app/dashboard/client/jobs/[id]/page.js:52-54` each button is rendered only while the job has the matching status ("Close job" only when OPEN, "Reopen job" only when CANCELLED, "Mark completed" only when IN_PROGRESS). `updateJobStatus` revalidates this page (`lib/actions/job-actions.js:105`).

## Evidence
components/ActionButton.js:6, components/ActionButton.js:16; app/dashboard/client/jobs/[id]/page.js:52-54; lib/actions/job-actions.js:105-107.

## Hypothesis (unconfirmed)
After a successful change the job has a new status, the button that holds the success text is no longer rendered, and a different button (with empty state) appears, so only the status badge changes. The success message is lost when the sending component unmounts on re-render. Error messages are not affected, because on error the status does not change and the button stays.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-503 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by reading: each status button is rendered only for its status, so the ActionButton holding state.success unmounts after the change; S3 kept. Consequence moved from Actual to Hypothesis (needs execution). |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-103, TC-M5-88: Reopen, Close (confirm OK) and Reopen each changed the status (the next button appeared) but no "Job marked as ..." message was visible within 8 s. Screenshots evidence/RUN-103/TC-M5-88-1.png to TC-M5-88-3.png |
