# Static review: authentication, access control and administration (M1, M2, M11)

- reviewer: Ahmad Hassan
- date: 2026-12-27
- build: cf034ab
- checklist: `templates/review-checklist.md`
- scope: `auth.js`, `auth.config.js`, `proxy.js`, `lib/actions/auth-actions.js`, `lib/actions/admin-actions.js`, `lib/session.js`, `lib/forms.js`, `lib/uploads.js` (path resolution only), `app/(auth)/login/page.js`, `app/(auth)/register/page.js`, `app/dashboard/**/page.js` (role guards only), `app/admin/page.js`, `app/admin/verifications/page.js`, `app/api/admin/cnic/[kind]/[profileId]/[side]/route.js`, `components/Navbar.js`, `components/ActionButton.js`, `components/VerificationReview.js`, the session and role checks at the top of every server action in `lib/actions/` (FR-16), `prisma/schema.prisma` (User model), plus the four environment observations from `testing/env/README.md` (NFR-14).

Code review only: nothing here has been confirmed by execution. Every defect below names the test case that will confirm it.

## Findings

| ID | Date | Build | Artifact | Location | Finding | Checklist item | Defect |
|---|---|---|---|---|---|---|---|
| SR-300 | 2026-12-27 | cf034ab | proxy.js, auth.config.js | proxy.js:7, auth.config.js:37-39 | FR-15: the proxy matcher excludes every path that starts with `login` or `register`, so the `authorized` callback branch that redirects a signed-in user from /login or /register to /dashboard (auth.config.js:37-39) never runs. Both pages are client components with no session check of their own (app/(auth)/login/page.js:23, app/(auth)/register/page.js:9). A signed-in user is shown the forms instead of being redirected. | Each protected route checks the role, not just "logged in" | DEF-300 |
| SR-301 | 2026-12-27 | cf034ab | app/dashboard pages | app/dashboard/worker/page.js:18-20, app/dashboard/client/page.js:10-12, app/dashboard/client/jobs/page.js:10, app/dashboard/client/post-job/page.js:9, app/dashboard/client/setup/page.js:9, app/dashboard/client/jobs/[id]/page.js:22, app/dashboard/client/jobs/[id]/edit/page.js:10, app/dashboard/worker/profile/page.js:10 | FR-12 says an Administrator may open both worker and employer pages. The proxy lets ADMIN through (auth.config.js:22,25), but the two dashboard pages redirect an ADMIN without a profile to /admin, and every sub-page calls `requireUser(['JOB_PROVIDER'])` or `requireUser(['WORKER'])`, which sends ADMIN to /dashboard and then /admin (app/dashboard/page.js:6). No /dashboard/client... or /dashboard/worker... page can be opened by an Administrator. | Each protected route checks the role, not just "logged in" | DEF-301 |
| SR-302 | 2026-12-27 | cf034ab | app/admin/verifications/page.js | app/admin/verifications/page.js:15-16, 25 | FR-63: the Verifications page fetches at most 50 pending worker profiles and 50 pending employer profiles (`take: 50`). Profiles beyond the first 50 of each kind are not listed, and the text "N profile(s) waiting" counts only the listed items, so it can differ from the "Waiting for verification" total on /admin (app/admin/page.js:20,24). | Every input has its valid range, format and error message stated | DEF-302 |
| SR-303 | 2026-12-27 | cf034ab | lib/actions/auth-actions.js | lib/actions/auth-actions.js:76-92 | FR-03: duplicate e-mail is checked with `findUnique` and then `create` (check-then-act). Two concurrent registrations with the same e-mail both pass the check; the second `create` fails on the unique key (prisma/schema.prisma:45) and the bare `catch` returns "Account could not be created. Please try again." instead of "Email already in use." | Unique constraints in the schema match the business rules | DEF-303 |
| SR-304 | 2026-12-27 | cf034ab | components/Navbar.js | components/Navbar.js:48, 55 | FR-72 names the guest links "Sign in and Join" and the signed-in action "Sign out". The navbar labels them "Join free" and "Log out". Menu contents per role otherwise match FR-72 (Navbar.js:10-14). | Errors handled without leaking internals to the user | DEF-304 |
| SR-305 | 2026-12-27 | cf034ab | lib/actions/auth-actions.js | lib/actions/auth-actions.js:17-19 | VR-04 / BR-01: `z.enum([...], { errorMap })` is the Zod 3 API. The installed Zod is 4.3.6 and its `normalizeParams` (node_modules/zod/v4/core/util.js:256-271) has no `errorMap` handling, so the custom text "Please select a valid role" is never used; a missing or forged role gets Zod's default English message. The registration is still rejected, and the SRS gives no message for VR-04, so this is not a defect against M1. Raise again against NFR-09 in the non-functional tests. | Every input has its valid range, format and error message stated | – |
| SR-306 | 2026-12-27 | cf034ab | auth.js, auth.config.js | auth.js:20-30, auth.config.js:50-55, proxy.js:4 | FR-73 / BR-08: the server-side `jwt` callback (auth.js) re-reads `isActive` on every `auth()` call and returns `null` for a suspended account, so pages, server actions and the navbar treat the user as signed out. Two observations to confirm by execution: (1) the proxy uses `authConfig`, whose `jwt` callback does not check `isActive`, so the proxy still treats the user as signed in and relies on each page's `requireUser`; (2) server components cannot delete cookies, so the session cookie may survive; if the account is later reactivated, the old cookie may become valid again without a new sign-in. Not a contradiction by reading alone; covered by TC-M1-35 and TC-M1-36. | Each server action checks the session and the role | – |
| SR-307 | 2026-12-27 | cf034ab | lib/actions/admin-actions.js | lib/actions/admin-actions.js:20-21 | FR-57: `setAccountStatus` does not check that the target account exists and has no try/catch; a well-formed but unknown UUID makes `db.user.update` throw (Prisma P2025), so the action throws instead of returning a message. Any value of `active` other than the string `true` suspends. Unreachable from the UI (hidden fields), reachable by a crafted request. No M11 requirement states the message; raise against NFR-09 in the non-functional tests. | Errors handled without leaking internals to the user | – |
| SR-308 | 2026-12-27 | cf034ab | lib/actions/admin-actions.js | lib/actions/admin-actions.js:30, 41 | FR-64: a rejection reason longer than 300 characters fails the schema and returns the generic "Invalid request." instead of naming the length limit. The request is refused as FR-64 requires; the form also caps input at 300 (components/VerificationReview.js:13). Message wording is an NFR-09 question. | Every input has its valid range, format and error message stated | – |
| SR-309 | 2026-12-27 | cf034ab | lib/actions | lib/actions/application-actions.js:60-71, lib/actions/review-actions.js:16-17 | FR-16: `updateApplicationStatus` and `submitReview` check the session and record ownership (job owner, or party to the accepted application) but not the role explicitly. Ownership implies the role today (only JOB_PROVIDER accounts own jobs), so no contradiction; every other data-changing action checks the role explicitly (admin-actions.js:8-11, job-actions.js:14-16 and 88-90, profile-actions.js:12-14, worker-actions.js:10-12, saved-actions.js:8-10, application-actions.js:15-18 and 94-95). | Each server action checks the session and the role | – |
| SR-310 | 2026-12-27 | cf034ab | lib/actions/auth-actions.js, auth.config.js | lib/actions/auth-actions.js:40, auth.config.js:10, 32-35 | Dead code: after a successful `signIn` the user always exists, so "User account not found." is unreachable; `isOnWorkerProfile` guards a `/worker` route that does not exist in `app/`. | No dead or stray files, no copy-pasted pages | – |
| SR-311 | 2026-12-27 | cf034ab | auth.js, lib/actions/auth-actions.js | auth.js:11, lib/actions/auth-actions.js:12, 80 | VR-02 allows 72 characters, but bcrypt only uses the first 72 bytes (bcryptjs `truncates()`, node_modules/bcryptjs/index.js:322-325). A 72-character password with multi-byte characters is silently truncated, so two passwords that differ only after byte 72 both sign in. Observation for error guessing (TC-M1-14); the SRS does not say characters or bytes. | Passwords hashed (bcrypt), never logged | – |
| SR-312 | 2026-12-27 | cf034ab | prisma/migrations | prisma/migrations/20260221185519_init_database/migration.sql:30, prisma/migrations/20260222075251_add_job_description/migration.sql:8, prisma/migrations/20260224180903_refine_review_and_job_logic/migration.sql:13, prisma/migrations/20260228185845_add_structured_profiles/migration.sql:25 | NFR-14: the init migration creates table `Job`; three later migrations alter `job` (lower case). On Linux MariaDB/MySQL with the default `lower_case_table_names=0`, table names are case-sensitive, so `npx prisma migrate deploy` from the README fails ("Table 'kaamzone_dev.job' doesn't exist", recorded in testing/env/README.md). | No hard-coded machine paths, secrets or URLs | DEF-305 |
| SR-313 | 2026-12-27 | cf034ab | scripts/smoke-test.mjs, package.json | scripts/smoke-test.mjs:5-9, package.json:10, README.md:35, 46 | NFR-14: `npm run test:smoke` reads `DATABASE_URL` from `.env.local` when it is not already in the environment, but the README setup creates `.env`. Following the README, the script throws ENOENT on `.env.local`. | No hard-coded machine paths, secrets or URLs | DEF-306 |
| SR-314 | 2026-12-27 | cf034ab | README.md | README.md:33-39, 43, 56, 68 | NFR-14: the setup blocks are marked `powershell` and use `Copy-Item .env.example .env`, a PowerShell cmdlet that does not exist in a Linux shell. | No hard-coded machine paths, secrets or URLs | DEF-307 |
| SR-315 | 2026-12-27 | cf034ab | prisma.config.ts, package.json | prisma.config.ts:2-3, package.json:12-29, package-lock.json:2876 | `prisma.config.ts` imports `dotenv/config`, but `dotenv` is not a dependency in package.json; it is installed only as a transitive dependency of `c12` (via `prisma`, marked devOptional in the lockfile). Installation works today, so NFR-14 is not contradicted; it breaks if `prisma` stops pulling `dotenv` in. | No dead or stray files, no copy-pasted pages | – |

## Requirement check (M1, M2, M11)

Every requirement row of the three modules, checked against the code. "OK" means no contradiction was found by reading; it still needs the test cases in `3-design/`.

| Req | Result | Evidence |
|---|---|---|
| FR-01 | OK | register/page.js:41-101; auth-actions.js:10-20, 60-94 |
| FR-02 | OK | auth-actions.js:68-71 returns the first field error in field order email, password, confirmPassword, role |
| FR-03 | SR-303 | auth-actions.js:77-78 (sequential case OK; concurrent case not) |
| FR-04 | OK | auth-actions.js:80 `bcrypt.hash(..., 12)` |
| FR-05 | OK | auth-actions.js:90; register/page.js:26-29 (message, then /login after 2 s) |
| FR-06 | OK | auth.js:10 and auth-actions.js:24 lower-case the e-mail; auth-actions.js:43-44 and login/page.js:28-34 redirect by role |
| FR-07 | OK | auth-actions.js:49-50; auth.js:40-44 returns null for both unknown e-mail and wrong password |
| FR-08 | OK | auth.js:40 refuses inactive accounts (same message as FR-07) |
| FR-09 | OK, wording SR-304 | Navbar.js:47-49 (one menu for desktop and mobile); auth-actions.js:97-99 redirects to /login |
| FR-10 | OK | register/page.js:83-85; server enum auth-actions.js:17 |
| FR-73 | OK, see SR-306 | auth.js:25-27; lib/session.js:9 |
| BR-01 | OK, see SR-305 | schema.prisma:47 has no default; register/page.js:80 starts empty; auth-actions.js:17 |
| BR-03 | OK (e-mail part), see SR-303 | schema.prisma:45 `@unique` |
| BR-08 | OK | auth.js:27, 40; admin-actions.js:19; admin/page.js:63 |
| VR-01 | OK | auth-actions.js:11 trim, lower case, e-mail format, max 254 |
| VR-02 | OK, see SR-311 | auth-actions.js:12-15 |
| VR-03 | OK | auth-actions.js:20 "Passwords do not match" |
| VR-04 | OK, see SR-305 | auth-actions.js:17 |
| UC-01 | OK | covered by FR-01 to FR-05 rows |
| UC-02 | OK except SR-304 | covered by FR-06 to FR-09, FR-14, FR-72 rows |
| FR-11 | OK | auth.config.js:20-21 returns false, NextAuth redirects to pages.signIn /login |
| FR-12 | SR-301 | worker and employer redirects OK (auth.config.js:22-27); Administrator part contradicted |
| FR-13 | OK | auth.config.js:15-18; admin/page.js:12; admin/verifications/page.js:13 |
| FR-14 | OK | app/dashboard/page.js:5-8 |
| FR-15 | SR-300 | proxy.js:7 |
| FR-16 | OK, see SR-309 | every exported action in lib/actions/ |
| FR-72 | SR-304 | Navbar.js:10-14, 35-64 |
| FR-55 | OK | admin/page.js:18-24, 35-39 |
| FR-56 | OK | admin/page.js:9, 15, 22, 46-77 (contains search; collation utf8mb4_unicode_ci is case-insensitive) |
| FR-57 | OK, see SR-307 | admin-actions.js:14-24; admin/page.js:64 |
| FR-58 | OK | admin-actions.js:19; admin/page.js:63 |
| FR-63 | SR-302 | admin/verifications/page.js:9-49 (fields all shown) |
| FR-64 | OK, see SR-308 | admin-actions.js:43-45; reason shown at dashboard/worker/page.js:61-62 and dashboard/client/page.js:22-24 |
| FR-65 | OK | api/admin/cnic route.js:8-9, 12, 16-17; uploads.js:51-55 rejects paths outside the upload root |
| BR-09 | OK | worker-actions.js:47, profile-actions.js:54 reset isVerified and rejectionReason; admin-actions.js:45 |
| UC-12 | OK | covered by FR-55 to FR-58, FR-73 rows |
| UC-14 | SR-302 | covered by FR-63 to FR-65, FR-76, BR-09 rows |

## Open questions for the team (SRS)

1. FR-12 "An Administrator may open both": does this mean every /dashboard/client... and /dashboard/worker... page, or only that the proxy must not redirect the Administrator? An Administrator has no worker or employer profile, so most of those pages have nothing to show (DEF-301).
2. FR-08 does not say which message a suspended account sees. The code shows "Invalid email or password." (the FR-07 message). Is a specific "account suspended" message wanted?
3. VR-02 says 8 to 72 "characters"; bcrypt limits bytes (SR-311). Which is meant?
4. FR-63 does not say whether the queue may be paged or capped (DEF-302).
5. FR-73 "signed out": is it enough that the old session is refused, or must a later reactivation still require a new sign-in (SR-306)?
