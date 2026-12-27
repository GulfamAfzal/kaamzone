# DEF-501 · Post-job form offers yesterday as start date between 00:00 and 04:59 Pakistan time

- id: DEF-501
- severity: S3
- priority: P3
- status: Reported
- module: M5
- found-by: SR-501
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27
## Steps to reproduce
1. Set the browser clock to Asia/Karachi, 2026-12-28 02:00 (UTC 2026-12-27 21:00).
2. Sign in as an Employer with a completed profile and open /dashboard/client/post-job.
3. Open the Start date picker.

## Expected result
VR-39: "Start date: Required, date in YYYY-MM-DD format. The form does not offer past dates for a new job." On 2026-12-28 local time, 2026-12-27 must not be selectable.

## Actual result
Found by code review, not yet confirmed by execution. `components/forms/JobForm.js:17` sets `today = new Date().toISOString().slice(0, 10)`, which is the UTC date, and line 77 uses it as `min` of the date input. Between 00:00 and 04:59 PKT (UTC+5) the UTC date is the previous day, so the form would offer yesterday.

## Evidence
components/forms/JobForm.js:17, components/forms/JobForm.js:77.

## Hypothesis (unconfirmed)
The minimum date is computed in UTC instead of the user's local date.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-501 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by reading JobForm.js:17 and :77 (min uses the UTC date); S3 kept. |
