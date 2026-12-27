# DEF-403 · CNIC images over 12 MB in total never reach the size check, so the FR-19 message is not shown

- id: DEF-403
- severity: S3
- priority: P3
- status: Reported
- module: M3
- found-by: SR-403
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Sign in as a Worker and open /dashboard/worker/profile (or an Employer on /dashboard/client/setup).
2. Fill every field validly. Choose an 8 MB JPG as CNIC front and a 5 MB JPG as CNIC back.
3. Submit.

## Expected result
FR-19: "Each must be a JPG or PNG of at most 5 MB, otherwise "Upload JPG or PNG images up to 5 MB each." is shown." VR-25 and FR-23 apply the same rule to employers.

## Actual result
Found by code review, not yet confirmed by execution. `next.config.mjs:4` to `:6` sets `serverActions.bodySizeLimit: '12mb'`. The 5 MB check lives inside the action (`lib/uploads.js:17`), and the forms have no size check in the browser (`components/forms/WorkerProfileForm.js:126`, `components/forms/ClientProfileForm.js:101` only set `accept`). A request whose images total more than 12 MB is rejected before the action runs, so the action cannot return the FR-19 message. Sizes from just over 5 MB up to a 12 MB total do get the correct message.

## Evidence
next.config.mjs:5, lib/uploads.js:6 (comment names the 12 MB body limit). Test cases TC-M3-62, TC-M4-48.

## Hypothesis (unconfirmed)
Next.js 16 then throws a body-size error, so the user probably sees the error page or a generic failure instead of the field message. What exactly is shown must be recorded during execution.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-403 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: bodySizeLimit 12mb (next.config.mjs:5), size check only in the action (uploads.js:17), no browser size check; S3 wrong message kept; what the user sees to be recorded at execution |
