# DEF-302 · Verifications page lists at most 50 pending profiles of each kind

- id: DEF-302
- severity: S3
- priority: P2
- status: Reported
- module: M11
- found-by: SR-302
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. Create 51 worker profiles with CNIC images, none verified or rejected.
2. Sign in as admin and open /admin, then /admin/verifications.

(Planned confirmation: TC-M11-18.)

## Expected result
FR-63: "The Verifications page (/admin/verifications) shall list worker and employer profiles waiting for review with name, CNIC number, mobile number, e- mail, location and both CNIC images."

## Actual result
Found by code review, not yet confirmed by execution. `app/admin/verifications/page.js:15-16` query pending worker and employer profiles with `take: 50` each and no paging. With 51 pending worker profiles, one is not listed. The heading "N profile(s) waiting" (`page.js:25`) counts only the listed items, so by reading it shows 50 while the /admin card (`app/admin/page.js:20,24`, no limit) shows 51.

## Evidence
app/admin/verifications/page.js:15-16, 25; app/admin/page.js:20, 24.

## Hypothesis (unconfirmed)
Whether a cap or paging is allowed is Q-05 in `0-basis/srs-questions.md`. The cap may have been added as a performance guard. The oldest profiles come first (`orderBy createdAt asc`), so the hidden ones appear once earlier ones are handled; that is the workaround.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found by static review SR-302 |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by reading verifications/page.js:15-16, 25 (take: 50, count of listed items). S3 kept (older profiles can be handled first). Depends on Q-05. |
