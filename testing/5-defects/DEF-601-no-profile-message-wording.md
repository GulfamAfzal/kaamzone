# DEF-601 · Worker without a profile sees "Complete your worker profile before applying." instead of the UC-08 A2 text

- id: DEF-601
- severity: S3
- priority: P3
- status: Reported
- module: M7
- found-by: SR-601
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Sign in as a worker account that has no worker profile.
2. Open the detail page `/jobs/<id>` of an OPEN job.
3. Read the text in the apply panel.

## Expected result
UC-08 alternate flow A2: "no profile, "Please complete your worker profile before applying."" (FR-40).

## Actual result
Found by code review and not yet confirmed by execution. components/ApplicationForm.js:9 renders "Complete your worker profile before applying." plus a "Complete profile" link when `hasProfile` is false, so the form and its server action are never reached. The server action itself returns the correct SRS text (lib/actions/application-actions.js:21), but only for a direct call.

The text differs from UC-08 A2: the leading "Please" is missing.

## Evidence
components/ApplicationForm.js:9; lib/actions/application-actions.js:21. Planned test: TC-M7-24.

## Hypothesis (unconfirmed)
The page-level message was written separately from the server message.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-601 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed at ApplicationForm.js:9. Severity raised S4 to S3: PROCESS.md classes a wrong message as S3, and UC-08 A2 quotes the exact text. |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-103, TC-M7-24: a worker without a profile sees "Complete your worker profile before applying." with a Complete profile link, not the UC-08 A2 text. Screenshot evidence/RUN-103/TC-M7-24.png |
