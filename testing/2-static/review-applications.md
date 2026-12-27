# Static review · M7 Applications, M8 Saved Jobs, M9 Worker Directory, M12 Assistant and Information Pages

- reviewer: Ahmad Hassan
- date: 2026-12-27
- build: cf034ab
- checklist: `templates/review-checklist.md`
- basis: `0-basis/requirements.md` rows with module M7, M8, M9 or M12 (FR, BR, VR, UC; NFRs reviewed separately), SRS §8 Table 26 (UC-08)

Code reviewed: `lib/actions/application-actions.js`, `lib/actions/review-actions.js`, `lib/actions/saved-actions.js`, `components/ApplicationForm.js`, `components/ApplicantStatusForm.js`, `components/ReviewForm.js`, `components/SaveJobButton.js`, `components/ActionButton.js`, `components/Pagination.js`, `components/assistant/AssistantWidget.js`, `components/forms/ContactForm.js`, `app/jobs/[id]/page.js`, `app/dashboard/client/jobs/[id]/page.js`, `app/dashboard/worker/page.js`, `app/dashboard/saved/page.js`, `app/workers/page.js`, `app/workers/[id]/page.js`, `app/api/assistant/chat/route.js`, `lib/assistant/local-assistant.js`, `lib/assistant/routes.js`, `app/layout.js`, `app/not-found.js`, `app/error.js`, `app/loading.js`, the info pages (`app/about`, `app/contact`, `app/faq`, `app/terms`, `app/privacy`, `app/guidelines`, `app/page.js`), `prisma/schema.prisma`, `auth.config.js`, `proxy.js`, `lib/session.js`.

All findings come from reading the code. None has been confirmed by running it yet.

## Findings

| ID | Date | Build | Artifact | Location | Finding | Checklist item | Defect |
|---|---|---|---|---|---|---|---|
| SR-600 | 2026-12-27 | cf034ab | components/ApplicationForm.js | components/ApplicationForm.js:10 | When `applyForJob` succeeds, the form swaps to the "Your application: pending" panel and never renders `state.success`, so the worker never sees "Application submitted successfully!" (UC-08 main flow step 7). | Errors handled without leaking internals (user messages match the SRS) | DEF-600 |
| SR-601 | 2026-12-27 | cf034ab | components/ApplicationForm.js | components/ApplicationForm.js:9 | A worker with no profile sees "Complete your worker profile before applying." on the job page. UC-08 A2 requires "Please complete your worker profile before applying." The server action (application-actions.js:21) uses the right text, but the UI never reaches it. | Every input has its valid range, format and error message stated | DEF-601 |
| SR-602 | 2026-12-27 | cf034ab | lib/actions/application-actions.js | lib/actions/application-actions.js:38 | A second apply after a withdrawal returns "You withdrew your application for this job earlier." FR-43 says a second attempt shows "You have already applied to this job." | Every input has its valid range, format and error message stated | DEF-602 |
| SR-603 | 2026-12-27 | cf034ab | lib/actions/application-actions.js | lib/actions/application-actions.js:99-103 | `withdrawApplication` checks only the application's own status and never the job's status. A PENDING/REVIEWING/SHORTLISTED/INTERVIEW application on a COMPLETED job can still become WITHDRAWN, but FR-70 says a COMPLETED job's applications can no longer change. The worker dashboard also shows the Withdraw button in that case (app/dashboard/worker/page.js:114). | Validation runs before any side effect | DEF-603 |
| SR-604 | 2026-12-27 | cf034ab | app/dashboard/worker/page.js | app/dashboard/worker/page.js:29-34, 106-111 | The worker sees the employer's mobile number (FR-69) and the review form (FR-71) only inside the "10 most recent applications" list. No other worker page lists older applications, and the job detail page (app/jobs/[id]/page.js:79) shows neither. A worker with 10 or more newer applications cannot see the hired employer's number or rate them. | Users can only read and change their own records (and can reach them) | DEF-604 |
| SR-605 | 2026-12-27 | cf034ab | app/api/assistant/chat/route.js | app/api/assistant/chat/route.js:60 | For guests, the rate-limit key is the client-supplied `X-Forwarded-For` header, or the constant `'anonymous'` when the header is missing. A guest who sends a new header value each time is never limited. Without a proxy, every guest shares one bucket, so one guest's 21st question blocks all other guests. FR-59 limits 20 questions per minute "from one user". | Each server action checks the session and the role (identity taken from the server) | DEF-605 |
| SR-606 | 2026-12-27 | cf034ab | app/api/assistant/chat/route.js | app/api/assistant/chat/route.js:20 | Once more than 5000 keys are stored, `hits.clear()` wipes every user's counter, including users who are already over the limit. With real users this needs over 5000 distinct senders a minute, which is unlikely for this app. Combined with SR-605 (header spoofing), one guest could reset everyone's limit. Not filed as a separate defect; it should be retested together with DEF-605. | Values the client controls are not trusted | – |
| SR-607 | 2026-12-27 | cf034ab | lib/actions/application-actions.js | lib/actions/application-actions.js:99-106 | `withdrawApplication` has no try/catch around its DB calls. The other actions in this file catch and return a message. A DB error here goes to the global "Something went wrong" page instead of a message next to the button. No requirement names a message for this, so it is a code-quality note. | Errors handled without leaking internals to the user | – |
| SR-608 | 2026-12-27 | cf034ab | prisma/schema.prisma | prisma/schema.prisma:175 | `Application.message` is nullable and commented "Optional cover letter", but FR-41 and VR-40 make the cover note mandatory (10–500). Today only the server action enforces it. Anything that writes applications without the action (seed, admin script) could store an application with no cover note. Schema/rule mismatch, not a user-visible defect today. | Unique constraints in the schema match the business rules | – |
| SR-609 | 2026-12-27 | cf034ab | lib/actions/application-actions.js | lib/actions/application-actions.js:11 | The cover note is trimmed before its length is checked, so leading and trailing spaces do not count toward 10–500. VR-40 does not say whether spaces count. Raised as SRS question Q1; the BVA cases use notes without outer spaces so they do not depend on the answer. | Every input has its valid range, format and error message stated | – |
| SR-610 | 2026-12-27 | cf034ab | lib/actions/application-actions.js | lib/actions/application-actions.js:66-80; prisma/schema.prisma:212 | The employer can set ACCEPTED on more than one application of the same job: after the first, the job is IN_PROGRESS and further ACCEPTED values are still allowed. The Review key is (job, reviewer, target), so an employer with two accepted workers can write two reviews for one job. BR-13 says "once per person per job" and FR-71 speaks of "the accepted Worker" (singular). Raised as SRS question Q2. | No two requirements contradict each other | – |
| SR-611 | 2026-12-27 | cf034ab | lib/actions/application-actions.js | lib/actions/application-actions.js:66-80 | On an IN_PROGRESS job the employer can move the ACCEPTED application back to PENDING or REJECTED. The job stays IN_PROGRESS with no accepted worker, mobile numbers disappear again (FR-69), and after COMPLETED nobody can review. FR-47 lists the allowed values but not whether ACCEPTED is final. Raised as SRS question Q3. | No two requirements contradict each other | – |
| SR-612 | 2026-12-27 | cf034ab | app/jobs/[id]/page.js | app/jobs/[id]/page.js:14, 66 | The applicant count is `_count.applications` over all statuses, so withdrawn applications still count. FR-44 only says the count goes up by one on a new application. Whether a withdrawal lowers it is not stated (SRS question Q4). | Every requirement is testable | – |
| SR-613 | 2026-12-27 | cf034ab | app/workers/page.js | app/workers/page.js:14, 45, 81-86 | `?page=` past the last page returns an empty list with the text "No workers found" and no pagination back. FR-51 does not cover out-of-range pages, so this is a note for exploratory testing. | Every input has its valid range, format and error message stated | – |
| SR-614 | 2026-12-27 | cf034ab | components/forms/ContactForm.js | components/forms/ContactForm.js:20 | The name field relies on the HTML `required` attribute only, which accepts a name made only of spaces. FR-62 requires a name. Client-only form with no server side, so this is low risk. Covered by an EG case (TC-M12-23); a defect will be filed if execution confirms it. | Every limit in the SRS is enforced (here: client-only form) | – |
| SR-615 | 2026-12-27 | cf034ab | lib/actions/review-actions.js | lib/actions/review-actions.js:10 | A non-integer rating such as 3.5 fails `.int()` with Zod's default English text, not the custom "Choose 1 to 5 stars." VR-41 names no message, so this is a consistency note only. | Every input has its valid range, format and error message stated | – |

## Requirement check (every M7, M8, M9, M12 row)

| Req | Verdict from code reading | Where |
|---|---|---|
| FR-40 | Matches: session, role WORKER and profile existence are checked before anything else. A profile can only be created with all required fields, so "exists" is taken to mean "completed". | application-actions.js:15-21 |
| FR-41 | Matches on the server (min 10, max 500 after trim; see SR-609). | application-actions.js:11 |
| FR-42 | Matches: non-OPEN returns the SRS message. | application-actions.js:32 |
| FR-43 | Partly: the duplicate check and the P2002 race use the SRS message, but a re-apply after withdrawal does not (SR-602). | application-actions.js:37-39, 49 |
| FR-44 | Matches: status PENDING. The count is derived from rows (`_count`), so it goes up by one. | application-actions.js:42; app/jobs/[id]/page.js:66 |
| FR-45 | Matches: 10 newest by appliedAt with title, employer, budget, status, plus the total count. | app/dashboard/worker/page.js:29-35, 67 |
| FR-46 | Matches: owner check, then name, tehsil/district, skills, verification, cover note, date, status. | app/dashboard/client/jobs/[id]/page.js:22-32, 68-85 |
| FR-47 | Matches: allowed list, owner check, withdrawn refused, COMPLETED/CANCELLED refused, ACCEPTED on OPEN sets IN_PROGRESS in one transaction. Open questions SR-610 and SR-611. | application-actions.js:55-80 |
| FR-48 | Matches: toggle with "Saved to your dashboard." / "Removed from saved jobs." | saved-actions.js; SaveJobButton.js |
| FR-49 | Matches: newest first by createdAt, with job status. | app/dashboard/saved/page.js:8 |
| FR-50 | Matches: button only when role is WORKER; server refuses other roles; page requires WORKER. | app/jobs/[id]/page.js:84; saved-actions.js:10 |
| FR-51 | Matches: isVerified and user.isActive, 12 per page, filters by name/skill/province/district/tehsil. | app/workers/page.js:10-25 |
| FR-52 | Matches: only id, name, skills, tehsil, district and bio are selected; 3 skills plus "+N more". | app/workers/page.js:35, 103-107 |
| FR-59 | Partly: 500-character limit, role from session, current page sent, links not auto-followed. The per-user limit can be bypassed or shared for guests (SR-605, SR-606). | route.js; AssistantWidget.js |
| FR-60 | Matches: no URL means local replies; fetch errors, non-OK responses and the 8000 ms AbortSignal fall back to local replies; read-aloud defaults to off. | route.js:64-85; AssistantWidget.js:14 |
| FR-61 | Matches: all seven pages exist. | app/page.js, app/about, contact, faq, terms, privacy, guidelines |
| FR-62 | Matches except for the whitespace-only name note (SR-614). | ContactForm.js |
| FR-66 | Matches: unverified, suspended or unknown ids go to notFound; no contact or payment fields selected. | app/workers/[id]/page.js:19-29 |
| FR-68 | Matches for statuses and no re-submit. Problem with COMPLETED jobs (SR-603) and wrong re-apply message (SR-602). | application-actions.js:93-107 |
| FR-69 | Employer side matches. Worker side only reachable within the 10-row list (SR-604). | client/jobs/[id]/page.js:84; worker/page.js:106 |
| FR-71 | Rules match (ACCEPTED, COMPLETED, parties only, unique key, 1–5, ≤500). Reachability problem for the worker (SR-604); open question SR-610. | review-actions.js |
| FR-74 | Matches: not-found.js, error.js with "Try again", loading.js. | app/not-found.js, app/error.js, app/loading.js |
| BR-04 | Matches: `@@unique([jobId, workerId])` plus the duplicate check. | schema.prisma:179 |
| BR-05 | Matches for applications (the M7 part). The public-list part belongs to M6. | application-actions.js:32 |
| BR-06 | Matches. | app/workers/page.js:18 |
| BR-11 | Matches on both sides (phone rendered only when ACCEPTED). | as FR-69 |
| BR-12 | Matches for owner and statuses (SR-603 aside). | application-actions.js:95-101 |
| BR-13 | Matches, open question SR-610. | review-actions.js:29-35 |
| VR-40 | Matches (UUID and 10–500). | application-actions.js:9-12 |
| VR-41 | Matches (int 1–5, comment optional ≤500). | review-actions.js:8-12 |
| UC-08 | Main flow order matches Table 26. Step 7 message not shown (SR-600). A2 wording on the page differs (SR-601). | application-actions.js; ApplicationForm.js |
| UC-09 | Matches, apart from the open questions. | client/jobs/[id]/page.js |
| UC-10 | Matches. | saved-actions.js |
| UC-11 | Matches. | app/workers |
| UC-13 | As FR-59 and FR-60. | route.js |
| UC-15 | As FR-68. | worker/page.js:114 |
| UC-16 | As FR-71 (FR-33 and FR-70 are M5). | client/jobs/[id]/page.js:54, 87 |

## SRS questions raised

- Q1 (VR-40): Do leading and trailing spaces count toward the 10–500 characters of a cover note?
- Q2 (FR-47, FR-71, BR-13): May an employer accept more than one worker for a job? If so, is "once per person per job" one review per reviewer, or one per reviewer and target?
- Q3 (FR-47, FR-69): Is ACCEPTED final while the job is IN_PROGRESS, or may the employer move it back?
- Q4 (FR-44): Should a withdrawn application still count in the job's applicant count?
- Q5 (FR-68, FR-70, FR-47): May a worker withdraw a still-open application after the employer closes (CANCELLED) the job? FR-47 freezes such applications for the employer but FR-68 does not mention job status.
- Q6 (FR-42, UC-08 A1, A4): UC-08 says only "an error is shown" for A1 and A4 and gives no exact text. Test cases check that an error is shown and nothing is saved.
