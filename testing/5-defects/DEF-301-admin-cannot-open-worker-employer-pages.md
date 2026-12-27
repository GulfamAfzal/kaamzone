# DEF-301 · Administrator is redirected to /admin from every /dashboard/worker and /dashboard/client page

- id: DEF-301
- severity: S3
- priority: P2
- status: Reported
- module: M2
- found-by: SR-301
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. Sign in as `admin@test.kaamzone.local` / `Admin1234`.
2. Open /dashboard/worker, /dashboard/worker/profile, /dashboard/client, /dashboard/client/jobs and /dashboard/client/post-job.

(Planned confirmation: TC-M2-09, TC-M2-10.)

## Expected result
FR-12: "A Worker who opens an employer page (/dashboard/client...) shall be redirected to /dashboard/worker, and an Employer who opens a worker page (/dashboard/worker...) shall be redirected to /dashboard/client. An Administrator may open both."

## Actual result
Found by code review, not yet confirmed by execution. The proxy lets an ADMIN through (`auth.config.js:22,25`), but the pages send the Administrator away:
- `app/dashboard/worker/page.js:18-20` and `app/dashboard/client/page.js:10-12` allow ADMIN, then redirect to /admin when the account has no worker or employer profile (an Administrator account has none).
- `app/dashboard/client/jobs/page.js:10`, `post-job/page.js:9`, `setup/page.js:9`, `jobs/[id]/page.js:22`, `jobs/[id]/edit/page.js:10` call `requireUser(['JOB_PROVIDER'])` and `app/dashboard/worker/profile/page.js:10` calls `requireUser(['WORKER'])`; `lib/session.js:10` then redirects to /dashboard, which sends ADMIN to /admin (`app/dashboard/page.js:6`).

By reading, no page under /dashboard/worker or /dashboard/client can be opened by an Administrator.

## Evidence
File and line references above.

## Hypothesis (unconfirmed)
The SRS clause may mean only that the proxy must not bounce an Administrator between the two dashboards; the team should confirm the intended behaviour (Q-04 in `0-basis/srs-questions.md`; also open question 1 in `2-static/review-auth-admin.md`). If the SRS is clarified that way, this defect becomes Rejected.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found by static review SR-301 |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by reading the page guards; contradicts FR-12 as written. S3 kept. Becomes Rejected if Q-04 is answered "proxy only". |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-103, TC-M2-09, TC-M2-10: the administrator opening /dashboard/worker and /dashboard/client is sent to /admin. Screenshots evidence/RUN-103/TC-M2-09.png, TC-M2-10.png |
