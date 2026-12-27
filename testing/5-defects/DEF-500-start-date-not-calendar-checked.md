# DEF-500 · Job start date accepts impossible calendar dates (2026-02-30 saved as 2026-03-02; 2026-13-01 gives a general save error)

- id: DEF-500
- severity: S3
- priority: P2
- status: Reported
- module: M5
- found-by: SR-500
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27
## Steps to reproduce
1. Sign in as an Employer with a completed profile.
2. Send the post-job action (`createJob`) with all fields valid and `startDate = 2026-02-30` (possible without the UI, e.g. by editing the form request).
3. Repeat with `startDate = 2026-13-01`.
4. Open the saved job, if any, and read its start date.

## Expected result
VR-39: "Start date: Required, date in YYYY-MM-DD format." A value that is not a real date should be refused like any other invalid field. FR-30: "If validation fails, the system shall show "Please fix the highlighted fields." with a message next to each wrong field, keep the typed values, and save nothing."

## Actual result
Found by code review, not yet confirmed by execution.
- `lib/validations/job.js:16` checks the start date only against the pattern `^\d{4}-\d{2}-\d{2}$`, so both values pass validation.
- `lib/actions/job-actions.js:30` builds `new Date(startDate + "T00:00:00Z")`. Checked in Node 20: `2026-02-30` becomes 2026-03-02 and `2026-04-31` becomes 2026-05-01, so a different date than typed would be saved. `2026-13-01` becomes an Invalid Date.
- For the Invalid Date the database write would fail; `job-actions.js:46-48` then returns "The job could not be saved. Please try again." with no field message.

## Evidence
lib/validations/job.js:16, lib/actions/job-actions.js:30, lib/actions/job-actions.js:46-48. Node check: `new Date("2026-02-30T00:00:00Z")` prints Mon Mar 02 2026.

## Hypothesis (unconfirmed)
The schema validates the format but not the calendar value; a date refinement is missing. Same rule is used by `updateJob`, so editing is affected too.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-500 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by reading job.js:16 and job-actions.js:30, 44-48; S3 kept (wrong validation). Line reference job.js:17 corrected to :16. |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-102 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-103 (exploratory check, start date input switched to text in dev tools): start date 2027-02-30 was accepted, the job was published and stored with start date 2 March 2027. Screenshot evidence/RUN-103/DEF-500-check.png |
