# DEF-401 · Province, district and tehsil accept a value of only spaces on the server (worker and employer profiles)

- id: DEF-401
- severity: S3
- priority: P2
- status: Reported
- module: M3
- found-by: SR-401
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Sign in as a Worker (or an Employer) with no profile.
2. Send the profile server action without the UI (e.g. a crafted form post) with every field valid, valid CNIC images, and `province` = "   " (three spaces). Repeat with `district` and `tehsil`.
3. Look at the response and the saved row.

## Expected result
VR-13 (worker) and VR-24 (employer): "Province, district, tehsil: Required." FR-18 / FR-24: the profile is validated and an error is shown next to the field. A value of only spaces is not a supplied province, so the save should be refused with an error next to Province (District, Tehsil).

## Actual result
Found by code review, not yet confirmed by execution. `lib/validations/shared.js:9` to `:11` define the three fields as `z.string().min(1, '... is required.')` with no `.trim()`, unlike full name, mobile and CNIC (`shared.js:5` to `:7`). A string of spaces has length 3, so the schema accepts it, and `lib/actions/worker-actions.js:51` / `lib/actions/profile-actions.js:58` would store it. The same schema fragment is used by both modules (`lib/validations/worker.js:9`, `lib/validations/client.js:10`).

## Evidence
lib/validations/shared.js:8-12. Test cases TC-M3-21, TC-M4-34.

## Hypothesis (unconfirmed)
The browser dropdowns (components/LocationSelect.js) only offer real names, so the gap is reachable only by posting the action directly. The values are also not checked against lib/data/pakistan-geography.json, so any text would be stored; the SRS does not require that check, so it is not part of this defect.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-401 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by reading shared.js:9-11 (no trim) and forms.js text() (no trim); S3 wrong validation kept; affects M3 and M4 |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by execution in RUN-401, TC-M3-21 and TC-M4-34: WorkerProfileSchema accepted province "   " and ClientProfileSchema accepted district "   " / tehsil "\t" (safeParse success = true; evidence/RUN-401-vitest.png) |
