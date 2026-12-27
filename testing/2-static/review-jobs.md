# Static review · M5 Job posting, M6 Job browsing, M10 Dashboards

- reviewer: Muhammad Gulfam Afzal
- date: 2026-12-27
- build: cf034ab
- checklist: `templates/review-checklist.md`
- basis: `0-basis/requirements.md` rows with module M5, M6 or M10 (FR, BR, VR, UC; NFRs reviewed separately)

Code read: `lib/actions/job-actions.js`, `lib/validations/job.js`, `lib/data/skills.js`, `lib/forms.js`, `lib/async.js`, `lib/format.js`, `lib/session.js`, `lib/actions/application-actions.js` (status side effects only), `components/forms/JobForm.js`, `components/LocationSelect.js`, `components/Pagination.js`, `components/ActionButton.js`, `app/dashboard/client/post-job/page.js`, `app/dashboard/client/jobs/page.js`, `app/dashboard/client/jobs/[id]/page.js`, `app/dashboard/client/jobs/[id]/edit/page.js`, `app/jobs/page.js`, `app/jobs/[id]/page.js`, `app/dashboard/client/page.js`, `app/dashboard/worker/page.js`, `app/admin/page.js`, `prisma/schema.prisma` (Job, Application).

All findings below come from reading the code. None has been confirmed by execution yet. Line numbers refer to build cf034ab.

## Findings

| ID | Date | Build | Artifact | Location | Finding | Checklist item | Defect |
|---|---|---|---|---|---|---|---|
| SR-500 | 2026-12-27 | cf034ab | lib/validations/job.js | lib/validations/job.js:16, lib/actions/job-actions.js:30 | Start date is checked only against the pattern `\d{4}-\d{2}-\d{2}`, not as a real calendar date. `2026-02-30` passes and `new Date()` turns it into 2026-03-02; `2026-13-01` passes, becomes an Invalid Date and fails at the database, so the user gets the general save error and no field message (VR-39, FR-30). | Format checks use the right rule | DEF-500 |
| SR-501 | 2026-12-27 | cf034ab | components/forms/JobForm.js | components/forms/JobForm.js:17, components/forms/JobForm.js:77 | The earliest selectable start date is `new Date().toISOString().slice(0, 10)`, which is today in UTC. In Pakistan (UTC+5) between 00:00 and 04:59 this is yesterday, so the new-job form offers a past date (VR-39). | Every input has its valid range | DEF-501 |
| SR-502 | 2026-12-27 | cf034ab | lib/actions/job-actions.js | lib/actions/job-actions.js:102 | `updateJobStatus` writes the new status without try/catch. A database error makes the action throw instead of returning an error message (FR-33 "Every change shows a success or error message"). `createJob` and `updateJob` do catch (lines 46, 69). | Errors handled without leaking internals | DEF-502 |
| SR-503 | 2026-12-27 | cf034ab | app/dashboard/client/jobs/[id]/page.js | app/dashboard/client/jobs/[id]/page.js:52-54, components/ActionButton.js:16 | The success text of Close, Reopen and Mark completed lives in the state of the ActionButton that sent it. Each button is rendered only while the job has the matching status, and the action revalidates the page, so after a successful change the button that holds the message is no longer rendered. Likely result: no success message (FR-33). Needs execution to confirm. | Errors handled without leaking internals | DEF-503 |
| SR-504 | 2026-12-27 | cf034ab | app/admin/page.js, app/dashboard/client/jobs/[id]/page.js | app/dashboard/client/jobs/[id]/page.js:22, app/admin/page.js:18-19 | The server action lets an Administrator set any job status (job-actions.js:97), but no page offers it: the only status buttons are on the manage-job page, which admits only JOB_PROVIDER, and the admin page shows job counts only (BR-10, FR-34). | Each protected route checks the role | DEF-504 |
| SR-505 | 2026-12-27 | cf034ab | app/dashboard/client/jobs/[id]/page.js | app/dashboard/client/jobs/[id]/page.js:52-54 | For an IN_PROGRESS job the owner sees only "Mark completed". BR-10 also allows the owner IN_PROGRESS to OPEN; the action permits it (job-actions.js:82) but there is no control for it. | Every requirement is testable | DEF-505 |
| SR-506 | 2026-12-27 | cf034ab | lib/actions/application-actions.js | lib/actions/application-actions.js:99-103 | `withdrawApplication` checks only the application status, not the job status. A PENDING application on a COMPLETED job can still be withdrawn, so a COMPLETED job's applications still change (FR-70). `updateApplicationStatus` does block this (line 73). | Users can only change their own records (business-rule guard) | DEF-506 |
| SR-507 | 2026-12-27 | cf034ab | app/jobs/page.js | app/jobs/page.js:15, app/jobs/page.js:80-88 | A page number above the last page (e.g. `?page=99` with 13 jobs) returns no rows. The page then shows "No jobs found ... no open jobs matching your search", hides the total and the Previous link, although jobs exist (FR-35). | Every input has its valid range | DEF-507 |
| SR-508 | 2026-12-27 | cf034ab | lib/validations/job.js | lib/validations/job.js:10-12 | Province, district and tehsil are checked with `min(1)` without trim and are not checked against `pakistan-geography.json`. A single space or a district from another province is accepted when posted without the UI. VR-32 says only "Required", so this is a question for the team, not a defect yet. | Every limit enforced on the server | – |
| SR-509 | 2026-12-27 | cf034ab | lib/actions/job-actions.js | lib/actions/job-actions.js:32 | Budget is computed with JS floating point (`totalDays * salaryPerDay`). VR-36 allows non-whole salaries, so e.g. 3 x 500.1 gives 1500.3000000000002 stored in a Decimal column. Display rounds it. Budget is server-calculated as BR-07 requires; logged as a risk for a BVA case. | Values the client calculates are recalculated on the server | – |
| SR-510 | 2026-12-27 | cf034ab | components/forms/JobForm.js | components/forms/JobForm.js:99, lib/validations/job.js:19 | The salary input has `step=1` (whole PKR only) while the server accepts any number 500 to 100000. VR-36 says "Number", not "whole number". Form and server disagree; no requirement broken. | Every limit enforced on the server | – |
| SR-511 | 2026-12-27 | cf034ab | lib/actions/job-actions.js | lib/actions/job-actions.js:97-100 | An Administrator may move a COMPLETED job to any status. BR-10 says both "COMPLETED is final" and "An administrator may set any status". SRS ambiguity, open question Q-12. | No two requirements contradict each other | – |
| SR-512 | 2026-12-27 | cf034ab | lib/validations/job.js | lib/validations/job.js:16 | The server accepts a past start date for a new job. VR-39 only says the form does not offer past dates. SRS ambiguity, open question Q-11. | Every limit enforced on the server | – |
| SR-513 | 2026-12-27 | cf034ab | lib/actions/job-actions.js | lib/actions/job-actions.js:82, lib/actions/job-actions.js:102 | Moving an IN_PROGRESS job back to OPEN changes only the job; the ACCEPTED application stays ACCEPTED (phone numbers stay shared) and the job is listed publicly again. SRS does not say what happens to the accepted application. Open question Q-13. | Every requirement is testable | – |
| SR-514 | 2026-12-27 | cf034ab | app/dashboard/client/page.js | app/dashboard/client/page.js:16, app/jobs/page.js:34, app/jobs/[id]/page.js:14 | Applicant counts use `_count.applications`, which includes WITHDRAWN and REJECTED applications. FR-37, FR-54 say "number of applicants" without defining it. Open question Q-14. | Every requirement is testable | – |
| SR-515 | 2026-12-27 | cf034ab | lib/validations/job.js | lib/validations/job.js:15, lib/validations/job.js:18-19 | Number fields use `z.coerce.number()`. Non-numeric text (sent without the UI) becomes NaN and gets Zod's default English message instead of a field-specific one; an empty value becomes 0 and gets the "Minimum ..." message. The SRS gives no per-field messages, so not a defect. | Every input has its valid range, format and error message stated | – |

## Requirement check

Every M5, M6 and M10 requirement row was compared with the code.

| Requirement | Code | Result |
|---|---|---|
| FR-28 | job-actions.js:13-20; post-job/page.js:9-11 | Conforms in the action (guest, worker, admin and employer without profile get messages). The page redirects instead of showing a message; acceptable reading. |
| FR-29 | job-actions.js:11, 22-36; JobForm.js:103-105 | Conforms; budget shown in form and recomputed on server. See SR-509, SR-510. |
| FR-30 | job-actions.js:25; JobForm.js:20-26 | Conforms for schema errors; broken for impossible dates, SR-500. |
| FR-31 | job-actions.js:45, 52; client/jobs/page.js:23 | Conforms (OPEN, shift columns, redirect with "Your job is published."). |
| FR-32 | client/jobs/page.js:11, 29-31 | Conforms (newest first, status, applications, location, budget). |
| FR-33 | job-actions.js:79-108; client/jobs/[id]/page.js:52-53 | Transitions conform; messages: SR-502, SR-503. |
| FR-34 | job-actions.js:87-100 | Conforms in the action; admin has no UI, SR-504. |
| FR-67 | job-actions.js:56-76; edit/page.js:12-13 | Conforms. |
| FR-70 | client/jobs/[id]/page.js:54; application-actions.js:73 | Confirmation asked; applications still changeable by withdraw, SR-506. |
| BR-07 | job-actions.js:32; job.js:19 | Conforms; SR-509. |
| BR-10 | job-actions.js:79-84; application-actions.js:77-78 | Rules conform; SR-504, SR-505, SR-511, SR-513. |
| VR-30 | job.js:5-7 | Conforms (trimmed). |
| VR-31 | job.js:8; skills.js:3-6 | Conforms. |
| VR-32 | job.js:10-12 | See SR-508. |
| VR-33 | job.js:15 | Conforms. |
| VR-34 | job.js:17 | Conforms. |
| VR-35 | job.js:18 | Conforms. |
| VR-36 | job.js:19 | Conforms; SR-510. |
| VR-37 | job-actions.js:11, 32; job.js:21 | Conforms (budget not read from the form). |
| VR-38 | job.js:22-24 | Conforms. |
| VR-39 | job.js:16; JobForm.js:17, 77 | SR-500, SR-501, SR-512. |
| UC-05 | as FR-28 to FR-31 | See those rows. |
| UC-06 | as FR-32 to FR-34, FR-67, BR-10 | See those rows. |
| FR-35 | jobs/page.js:11, 18-44, 88, 107; Pagination.js | Conforms; SR-507. |
| FR-36 | jobs/page.js:18-25, 107; Pagination.js:7 | Conforms (filters kept across pages). |
| FR-37 | jobs/[id]/page.js:12-15, 45-85 | Conforms; SR-514. |
| FR-38 | jobs/[id]/page.js:80 | Conforms. |
| FR-39 | jobs/page.js:30-43, 78-79; async.js | Conforms (2500 ms timeout, message instead of crash). |
| FR-75 | jobs/[id]/page.js:9-19, 30 | Conforms (bad ID or DB error gives notFound). |
| BR-05 | jobs/page.js:19; worker/page.js:24 | Conforms for lists. |
| UC-07 | as FR-35 to FR-39, FR-75 | See those rows. |
| FR-53 | worker/page.js:23-28, 40, 54-56; skills.js:28-32 | Conforms (20 newest, province and district, Other and Moving for everyone, real count, links). |
| FR-54 | client/page.js:15-24, 42-45 | Conforms (6 recent, OPEN, IN_PROGRESS, PENDING counts, verification); SR-514. |
