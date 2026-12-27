# Kaamzone NFR Testing Log

Running log of the non-functional testing work for the CSC-422 CCP. Updated after every step, so the final
defect report can be written from it.

| Item | Value |
|---|---|
| Tester (NFR) | Muhammad Gulfam Afzal (NUM-BSCS-2023-31) |
| Teammate | Tests the functional requirements (FR) |
| System under test | Kaamzone, GitHub branch `main`, commit `cf034ab` |
| Requirements baseline | `Kaamzone_SRS_v1.2` (Section 6, NFR-01 to NFR-19) |
| Work branch | `NFR_Test` |
| Main tool | Apache JMeter 5.6.3 (load and performance) |
| Test machine | Intel Core i7-1355U (10 cores, 12 threads), 8 GB RAM, Windows 11 |

Status words used: **Done**, **In progress**, **Pending** (not started), **Blocked**.

---

## 1. Work done (in date order)

| # | Date | Work | Why | Result / evidence |
|---|---|---|---|---|
| 1 | 27-12-2026 | Checked the GitHub code against the SRS | To make sure we test the right version | `main` matches SRS v1.1 (28 routes: /jobs, /workers, applications, admin, assistant) |
| 2 | 27-12-2026 | Reviewed NFR-01 to NFR-14 for JMeter use | A load test needs exact numbers to give pass or fail | Only NFR-01 to 03 are load related, and they had no ramp-up, duration, P90, error rate or test data |
| 3 | 27-12-2026 | Wrote SRS v1.2 | Make the NFRs measurable with JMeter | NFR-01 to 03 rewritten, NFR-15 to 19 added, test conditions in Section 6. File: `Kaamzone_SRS_v1.2.docx/.pdf` |
| 4 | 27-12-2026 | Wrote the seed script `scripts/seed-perf.mjs` (`npm run seed:perf`) | Same test data for every run | 5 employers, 50 workers, 50 open jobs, password `PerfTest123`, CSV files in `perf-data/` |
| 5 | 27-12-2026 | Set up the database in Docker (MariaDB 11.4) | MySQL was not installed on the test machine | Container `kaamzone-db`, root user without password, database `kaamzone` |
| 6 | 27-12-2026 | Ran `npx prisma migrate deploy` | Create the tables | First try failed, see **DEF-NFR-01**. Passed after `--lower-case-table-names=1`: all 9 migrations applied |
| 7 | 27-12-2026 | Ran `npm run seed:perf` | Load the test data | Output: "Created 5 employers, 50 workers and 50 open jobs" |
| 8 | 27-12-2026 | Ran `npm run build` and `npm start` | SRS v1.2 says tests use the production build | Build passed (28 routes). Start gave `UntrustedHost` errors, see setup note S-01 |
| 9 | 27-12-2026 | Added `AUTH_URL` and `AUTH_TRUST_HOST=true` to `.env` | Fix S-01 | Pending: confirm the errors are gone and login works |
| 10 | 27-12-2026 | Created branch `NFR_Test` for the NFR work | Keep NFR work separate from `main` | Done: branch on GitHub at commit `93d04c8` |
| 11 | 27-12-2026 | Got Apache JMeter 5.6.3 (binary zip, no installer needed) | Main tool for NFR-01 to 03 and 15 to 19 | `jmeter.bat -v` prints version 5.6.3 on Java 8. Folder: `C:\Users\User\Downloads\apache-jmeter-5.6.3\apache-jmeter-5.6.3` |
| 12 | 27-12-2026 | Built JMeter plan `perf-tests/NFR-01_single_user_pages.jmx` | Measure NFR-01 | 60 s warm-up group (not counted) + 1 user x 50 loops over 6 pages, think time 1 to 3 s, assertion fails pages with "temporarily unavailable" / "Something went wrong". Plan loads and runs in JMeter (dry run). Real run Pending |
| 13 | 27-12-2026 | Practice run of NFR-01 in the JMeter GUI (stopped after 19 loops) | Learn the tool and check the plan works | All 6 pages: 90% Line 24 to 37 ms, Error 0.00% (114 samples). Practice only, not the official result. Screenshot: `Project/NFR/NFR01.png` |
| 14 | 27-12-2026 | First command-line run failed to start | | JMeter error: "Cannot write to ...results\NFR-01_run1_report as folder does not exist". Fix: `mkdir results` before the first run |
| 15 | 27-12-2026 | NFR-01 official run 1 (non-GUI, 15:12 to 15:24, 50 jobs data) | Official measurement | 300 samples, 0 errors. P90 per page: Home 37.8, Jobs 49.9, Search 51.9, Job detail 40.9, Workers 54.8, Worker profile 57.3 ms (limit 2000). Max 202 ms. Evidence: `perf-tests/results/NFR-01_run1_report/index.html` |
| 16 | 27-12-2026 | NFR-01 official run 2 (15:28 to 15:39) | Second measurement (started before the scope was reduced) | 300 samples, 0 errors. P90: Home 33.9, Jobs 43.0, Search 35.9, Job detail 40.9, Workers 40.7, Worker profile 44.0 ms. Max 57 ms. Evidence: `perf-tests/results/NFR-01_run2_report/index.html`. **NFR-01 result: PASS** |
| 17 | 27-12-2026 | NFR-04: read the start of every password hash in the `user` table | Check bcrypt cost 12 | All 55 hashes start with `$2b$12$` (bcrypt, cost 12). **PASS** |
| 18 | 27-12-2026 | NFR-05: opened 7 protected pages without login, then as a worker | Access control | No login: all 7 redirect (307) to /login. Worker: /dashboard/client and /post-job redirect to /dashboard/worker, /admin pages redirect to /login. Worker calling the createJob server action directly: no job created (50 before, 50 after), action has a role check (`job-actions.js` line 16). **PASS** |
| 19 | 27-12-2026 | NFR-06: requested a CNIC image route without login, as a worker, a `/secure_uploads/` URL and a `../` path | CNIC privacy | App returns 404 in all 4 cases and no CNIC files in `public/`. But 4 real CNIC images are public on GitHub, see **DEF-NFR-02**. **FAIL** |
| 20 | 27-12-2026 | NFR-08: searched tracked files and full Git history for `.env`, keys and uploads | Secrets not in repo | Only `.env.example` (placeholders) is tracked, no `.env` in history. **PASS** (the CNIC images in history are reported under NFR-06) |
| 21 | 27-12-2026 | NFR-12: `npm run test:smoke` | Unique constraints | "Smoke test passed: ... constraints, and counts" (duplicate application blocked by the database). **PASS** |
| 22 | 27-12-2026 | NFR-13: `npm run lint`, `npx prisma validate` | Code quality | Prisma schema valid. App code lint: 0 problems. Plain `npm run lint` shows 2 errors, but only inside JMeter's generated report files (see S-03). **PASS** |
| 23 | 27-12-2026 | Built JMeter plan `perf-tests/NFR-19_assistant_api.jmx` | Test NFR-19 and weak spots H-01, H-02 | A: 10 signed-in users, 15 msg/min, 2 min. B: one account, 25 fast messages (expect 429 after 20). C: 20 signed-out messages from localhost, then 3 from another IP of the PC (H-01). D: 30 signed-out messages with a new fake `X-Forwarded-For` each (H-02). Sign-in uses the `authenticate` server action (`Next-Action` header). Dry run: plan loads, all parts run. Note: `.env.local` had the n8n webhook on, it must be off for this test (SRS v1.2 run rules) |
| 24 | 27-12-2026 | NFR-11: stopped the database (`docker stop kaamzone-db`), opened /jobs and /workers, started it again | Fault tolerance | Both pages show a friendly message ("Jobs are temporarily unavailable" / "Workers are temporarily unavailable ... database service could not be reached"), no crash page. **PASS**. Evidence: `Project/NFR/nfrjob.png`, `Project/NFR/nfrworker.png` |
| 25 | 27-12-2026 | NFR-19 run (16:07 to 16:09, n8n off, `-JotherHost=172.16.15.253`) | Assistant API speed and rate limit | A: 10 users signed in (10/10 OK), 260 chat replies, P90 38 ms (limit 1000), max 630 ms, 0 errors, PASS. B: one account, 25 fast messages: 20 x 200 then 5 x 429, limit works, PASS. C: 20 signed-out messages from localhost (all 200), then 3 from 172.16.15.253: all 200, so different IPs are not blocked together, H-01 rejected. D: 30 signed-out messages from the same localhost client within 0.5 s of part C, each with a new fake `X-Forwarded-For`: all 30 got 200 (without the header the 21st would be 429, see B). H-02 confirmed, **DEF-NFR-03**. Evidence: `perf-tests/results/NFR-19.jtl`, `NFR-19_report/index.html` |
| 26 | 27-12-2026 | Built JMeter plans `NFR-03_public_load.jmx`, `NFR-17_stress.jmx`, `NFR-16_concurrent_signin.jmx` | Last 3 load tests (reduced scope) | NFR-03: 50 users, 30 s ramp-up, 3 min steady, mix 50% /jobs?page=N, 30% /jobs/[id], 20% /workers, 30 s warm-up. NFR-17: steps of 25, 50, 100, 150 users, 1 min each. NFR-16: 3 bursts of 20 sign-ins at the same moment (Synchronizing Timer) while 10 users browse /jobs. Dry run of NFR-03 (2 users, 8 s): plan works, mix correct, 0 errors |
| 27 | 27-12-2026 | NFR-03 run (16:22 to 16:26): 50 users, 30 s ramp-up, about 3 min | Public load | 4578 counted requests, 0 errors, no 5xx. P90: jobs list 209 ms, job detail 244 ms, workers 205 ms (limit 3000). Throughput 22.0 req/s (limit 10). **PASS**. Evidence: `perf-tests/results/NFR-03.jtl`, `NFR-03_report/` |
| 28 | 27-12-2026 | NFR-16 run (16:30 to 16:31): 3 bursts of 20 sign-ins at the same moment, 10 users browsing /jobs | Concurrent sign-in | All 60 sign-ins worked (60/60 reached the dashboard), but sign-in P90 11009 ms, avg 10414 ms (limit 3000). /jobs during the bursts: P90 10090 ms, max 10412 ms, 1 connection reset; outside the bursts P90 111 ms. **FAIL**, H-03 confirmed, **DEF-NFR-04**. Evidence: `perf-tests/results/NFR-16.jtl`, `NFR-16_report/` |
| 29 | 27-12-2026 | NFR-17 run (16:33 to 16:37): steps 25, 50, 100, 150 users, 1 min each | Stress, breaking point | 25 users: P90 391 ms, 10.8 req/s. 50 users: P90 1750 ms, 17.3 req/s. 100 users: P90 4976 ms, 22.2 req/s, 0% errors (just under the 5000 ms line). 150 users: P90 13586 ms, 12.0 req/s, 0.10% errors (1 connection reset). Breaking point = 150 users (first step over 5000 ms), so the rule "not below 100" is met. After the test /jobs answered in 0.08 to 0.21 s (recovered). **PASS (borderline)**: at 100 users P90 is only 24 ms under the limit, and throughput falls at 150 users. Evidence: `perf-tests/results/NFR-17.jtl`, `NFR-17_report/` |
| 30 | 27-12-2026 | Wrote the final report `Kaamzone_NFR_Test_Report_v1.0.docx/.pdf` (Project folder, 11 pages) | Final NFR test summary and defect report | Namal format, 18 tables, 2 figures (NFR-17 chart, NFR-11 screenshot), 4 defect reports, differences from the SRS run rules listed. Checked: 0 dashes, black text, page layout |
| 31 | 27-12-2026 | Checked the team Test Report against the run, design and defect files, fixed it (branch main, commit f7e9207) and wrote `Kaamzone_NFR_Test_Report_v1.1.docx/.pdf` (12 pages) | Both reports agree | Team report: E2 now says 243 unit cases, M5 says 58 pass and 2 skipped, status.md matrix shows measured NFR results (NFR-06 DEF-201, NFR-14 DEF-305), PDF rebuilt (evidence now .png, 48 pages). Our report v1.1: team defect IDs and S/P scale, NFR-02 and NFR-07 results from teammate runs, note on SRS 1.1 vs 1.2. Result: 11 pass, 4 fail, 4 not tested |

---

## 2. Defects found

ID map to the team defect register (used in report v1.1): DEF-NFR-01 = DEF-305 (S2, P1), DEF-NFR-02 = DEF-201 (S1, P1), DEF-NFR-03 = DEF-605 (S3, P2), DEF-NFR-04 = DEF-202 (S2, P2).

| ID | NFR | Title | Severity | Status |
|---|---|---|---|---|
| DEF-NFR-01 | NFR-14 Portability | Database migrations fail on Linux MySQL/MariaDB | Major | Open |
| DEF-NFR-02 | NFR-06 Security (confidentiality) | Real CNIC images are publicly downloadable from the GitHub repository | Critical | Open |
| DEF-NFR-03 | NFR-19 Security (rate limit) | Chat rate limit can be bypassed with a fake X-Forwarded-For header | Major | Open |
| DEF-NFR-04 | NFR-16 Performance (concurrent sign-in) | 20 sign-ins at once take about 10 s each and slow every other page to about 10 s | Major | Open |

### DEF-NFR-02: Real CNIC images are publicly downloadable from the GitHub repository

- **Requirement:** NFR-06, "Uploaded CNIC images shall not be reachable through any public URL (request returns HTTP 404)."
- **Environment:** public GitHub repository `GulfamAfzal/kaamzone`, branch `dev` (and older commits of `main` history).
- **Steps:** 1) Run `git log --all --name-only` and look for `secure_uploads/`. 2) Request `https://raw.githubusercontent.com/GulfamAfzal/kaamzone/dev/secure_uploads/446b1915-5da4-46d4-9d14-77202d54b0c0-front.jpg` without login.
- **Expected:** HTTP 404, CNIC images are never public.
- **Actual:** HTTP 200, `image/jpeg`, 118960 bytes. 4 files are in the history: `secure_uploads/446b...-front.jpg`, `-back.jpg`, `446b.../front.jpg`, `446b.../back.jpg`. (The tester checked only the response code and size and did not open the image.)
- **Note:** the running application itself is safe: its CNIC route returns 404 for anyone who is not an admin, and `secure_uploads/` is now in `.gitignore`. The leak is in the repository history.
- **Severity:** Critical (personal identity documents of a real person are public).
- **Suggested fix:** remove the files from all branches and history (for example `git filter-repo`), force-push, and ask GitHub support to clear cached views.

### DEF-NFR-03: Chat rate limit can be bypassed with a fake X-Forwarded-For header

- **Requirement:** NFR-19, "... sending a different X-Forwarded-For header value shall not reset the limit."
- **Environment:** production build on localhost:3000, n8n off, JMeter plan `perf-tests/NFR-19_assistant_api.jmx` (part D).
- **Steps:** 1) Without signing in, send 20 messages to `POST /api/assistant/chat` (part C, all answered). 2) Right after (within 1 second), send 30 more messages from the same client, each with a different header `X-Forwarded-For: 203.0.113.N`.
- **Expected:** the limit of 20 messages per minute still applies, so these messages get HTTP 429.
- **Actual:** all 30 messages get HTTP 200. For comparison, a signed-in account is blocked correctly after 20 (part B: 20 x 200, then 5 x 429).
- **Cause:** `app/api/assistant/chat/route.js` line 60 builds the limit key from the first value of the `X-Forwarded-For` header, which the client controls. Next.js only fills this header from the real socket address when the client did not send one (`node_modules/next/dist/server/base-server.js` line 556, `??=`).
- **Impact:** a signed-out user can send unlimited messages, so the limit does not protect the server or the n8n service from spam.
- **Severity:** Major.
- **Suggested fix:** do not trust a client-sent `X-Forwarded-For`; use the real remote address, or only trust the header from a known proxy.

### DEF-NFR-04: 20 sign-ins at the same time take about 10 seconds and freeze other pages

- **Requirement:** NFR-16, 20 users sign in at the same moment, sign-in P90 <= 3 s, and /jobs stays within its time limit for other users.
- **Environment:** production build on localhost:3000, JMeter plan `perf-tests/NFR-16_concurrent_signin.jmx` (Synchronizing Timer releases 20 sign-ins together, 3 bursts, 10 more users browse /jobs).
- **Steps:** run the plan; compare sign-in times and /jobs times during and outside the bursts.
- **Expected:** sign-in P90 <= 3000 ms; /jobs not slowed down by the sign-ins.
- **Actual:** all 60 sign-ins succeeded, but sign-in P90 = 11009 ms (avg 10414 ms). /jobs requests made during a burst: P90 10090 ms (max 10412 ms), versus 111 ms outside the bursts. One /jobs request got "Connection reset".
- **Likely cause:** `auth.js` line 41 checks the password with `bcryptjs` (pure JavaScript, cost 12). This work runs on the single Node.js thread, so 20 checks at once queue up and block every other request until they finish.
- **Impact:** at busy times (for example many workers signing in in the morning) the whole site freezes for about 10 seconds, not only the sign-in page.
- **Severity:** Major.
- **Suggested fix:** use the native `bcrypt` package (runs in a worker thread) or `argon2`, or move hashing off the main thread, and add a limit on sign-in attempts.

### DEF-NFR-01: Database migrations fail on Linux MySQL/MariaDB

- **Requirement:** NFR-14, "The system shall install and run on Windows 11 or Linux with Node.js 20+ by following the README steps."
- **Environment:** MariaDB 11.4 in Docker (Linux), default settings, empty database `kaamzone`.
- **Steps:** 1) Start a fresh MariaDB/MySQL server on Linux. 2) Run `npx prisma migrate deploy`.
- **Expected:** All 9 migrations apply.
- **Actual:** Migration 2 fails: `Error: P3018 ... Database error code: 1146 ... Table 'kaamzone.job' doesn't exist`.
- **Cause:** The first migration creates tables with capital letters (`Job`, `WorkerProfile`), but later migrations use small letters (`job`, `workerprofile`). Windows MySQL ignores letter case, Linux does not.
- **Affected files:** `prisma/migrations/20260222075251_add_job_description`, `20260224180903_refine_review_and_job_logic`, `20260228185845_add_structured_profiles`, `20260228210605_sync_client_finance`.
- **Workaround used for testing:** start the database with `--lower-case-table-names=1`.
- **Severity:** Major (fresh install on Linux, the usual server OS, is not possible without a workaround).

---

## 3. Setup notes (not product defects)

| ID | Problem | Cause | Fix |
|---|---|---|---|
| S-01 | `npm start` prints `[auth][error] UntrustedHost` | Our local `.env` had no `AUTH_URL`. `.env.example` and the README do list it | Added `AUTH_URL="http://localhost:3000"` and `AUTH_TRUST_HOST=true` to `.env` |
| S-02 | `.env` and `.env.local` had different database passwords | Old WampServer settings | Both now use `mysql://root@localhost:3306/kaamzone` |
| S-03 | `npm run lint` reports 2 errors after the JMeter runs | ESLint also scans the JMeter HTML report (its jQuery file) in `perf-tests/results/` | Lint the app with `npx eslint . --ignore-pattern "perf-tests/results/**"` |

---

## 4. Weak spots to check with JMeter (hypotheses, not defects yet)

Found by reading the code. Each one becomes a defect only if a test shows it.

| ID | Weak spot | Code location | Test | NFR | Status |
|---|---|---|---|---|---|
| H-01 | All signed-out users share one chat limit (20 per minute) | `app/api/assistant/chat/route.js` line 60 | 20 messages from localhost, then 3 from another IP | NFR-19 | **Rejected**: other IP not blocked (Next.js fills X-Forwarded-For with the real address) |
| H-02 | Chat limit can be bypassed with a fake `X-Forwarded-For` header | same line | 30 messages with a different header each, check if none get 429 | NFR-19 | **Confirmed**: DEF-NFR-03 |
| H-03 | Password checking (bcrypt cost 12) may block the server | `lib/actions/auth-actions.js`, `auth.js` | 20 sign-ins at once while others browse /jobs | NFR-16 | **Confirmed**: DEF-NFR-04 |
| H-04 | Every signed-in request reads the user from the database, with only 10 DB connections | `auth.js` jwt callback, `lib/db.js` | 20 to 50 signed-in users on dashboards | NFR-15, NFR-17 | Partly seen: slowdown from 50 users (P90 1.75 s) and at 150 (13.6 s), but cause not proven, no separate defect |
| H-05 | Keyword search uses `LIKE '%word%'`, which gets slow with many rows | `app/jobs/page.js` | /jobs?q=plumber with 50 and 1000 jobs | NFR-01 | Pending |
| H-06 | Slow database gives HTTP 200 with an error message, so failures look like success | `app/jobs/page.js`, `app/workers/page.js` | Response Assertion on "temporarily unavailable" | NFR-03, NFR-11 | Pending |

---

## 5. NFR coverage tracker

| NFR | Topic | Tool | Status | Result |
|---|---|---|---|---|
| NFR-01 | Single-user page speed (50 jobs) | JMeter | **Passed** | 2 runs, 600 samples: all P90 under 60 ms (limit 2000), 0% errors. 1000-job case not tested (time) |
| NFR-02 | Single-user action speed (sign in, post job, apply) | JMeter | Pending | |
| NFR-03 | Public load, 50 users, 10 min | JMeter | **Passed** | P90 max 244 ms, 22 req/s, 0 errors |
| NFR-04 | Passwords hashed with bcrypt cost 12 | DB check | **Passed** | 55 of 55 hashes `$2b$12$` |
| NFR-05 | Access control on routes and actions | curl | **Passed** | 7 pages + role redirects + direct action call |
| NFR-06 | CNIC images not public (404) | curl + Git | **Failed** | DEF-NFR-02 (app returns 404, but images public on GitHub) |
| NFR-07 | SQL injection and script input | Manual / JMeter | Pending | |
| NFR-08 | Secrets not in the repository | Git check | **Passed** | only `.env.example` |
| NFR-09 | Clear error messages on forms | Browser | Pending | |
| NFR-10 | Works from 360 px to 1920 px | Browser DevTools | Pending | |
| NFR-11 | Database down shows a message | Browser + stop DB | **Passed** | friendly message on /jobs and /workers |
| NFR-12 | Unique constraints in the database | smoke test | **Passed** | smoke test passed |
| NFR-13 | Lint and prisma validate pass | npm | **Passed** | 0 app lint problems, schema valid |
| NFR-14 | Install on Windows or Linux | Install test | **Failed** | DEF-NFR-01 |
| NFR-15 | Signed-in load, 20 users | JMeter | Pending | |
| NFR-16 | 20 sign-ins at the same moment | JMeter | **Failed** | sign-in P90 11 s, /jobs 10 s during bursts: DEF-NFR-04 |
| NFR-17 | Stress, 25 to 150 users | JMeter | **Passed (borderline)** | breaking point 150 users; 100 users P90 4976 ms |
| NFR-18 | Endurance, 30 users for 60 min | JMeter | Pending | |
| NFR-19 | Assistant API speed and rate limit | JMeter | **Failed** | speed PASS (P90 38 ms), limit works per account, but bypass with fake X-Forwarded-For: DEF-NFR-03 |

---

## 5a. Reduced test scope (decision 27-12-2026)

Because of limited time we test the NFRs that are most important and can run quickly, with 1 run each.
The others are reported as "Not tested (time)" in the final report. This is a test-scope decision, the
requirements in SRS v1.2 stay the same.

| NFR | Decision | How (short version) | Est. time |
|---|---|---|---|
| NFR-01 | Keep, done | 1 official run (run 1) accepted | Done |
| NFR-03 | Keep | 50 users, 30 s ramp-up, 3 min steady, 1 run | 5 min |
| NFR-17 | Keep (short) | 25, 50, 100, 150 users, 1 min each | 5 min |
| NFR-16 | Keep | 20 sign-ins at once + 10 users on /jobs | 3 min |
| NFR-19 | Keep | Chat API speed + rate limit checks (H-01, H-02) | 3 min |
| NFR-04 | Keep | Check password hashes in the DB start with `$2b$12$` | 2 min |
| NFR-05 | Keep | Open protected pages without login / with wrong role | 5 min |
| NFR-06 | Keep | CNIC image URL without admin login must give 404 | 2 min |
| NFR-08 | Keep | Search Git for committed secrets and CNIC files | 3 min |
| NFR-11 | Keep | Stop the database, open /jobs and /workers | 3 min |
| NFR-12 | Keep | `npm run test:smoke` (duplicate checks) | 2 min |
| NFR-13 | Keep | `npm run lint` and `npx prisma validate` | 2 min |
| NFR-14 | Keep, done | Fresh install on Linux DB | Done (DEF-NFR-01) |
| NFR-02 | Not tested (time) | Single-user action speed | |
| NFR-07 | Not tested (time) | SQL injection / XSS | |
| NFR-09 | Not tested (time) | Form error messages (overlaps teammate's FR tests) | |
| NFR-10 | Not tested (time) | Screen sizes 360 to 1920 px | |
| NFR-15 | Not tested (time) | Signed-in load 10 min | |
| NFR-18 | Not tested (time) | Endurance 60 min | |

Total estimated time left: about 1.5 to 2 hours.

## 6. Next steps

- [x] App starts without `UntrustedHost`; perf users can sign in (seen in NFR-16 and NFR-19)
- [x] Push of branch `NFR_Test` (commit `93d04c8`)
- [x] Install JMeter 5.6.3 and build plans for NFR-01, 03, 16, 17, 19
- [x] Run NFR-01, 03, 16, 17, 19 (1 run each, reduced scope, see 5a)
- [x] Quick checks: NFR-04, 05, 06, 08, 11, 12, 13
- [ ] Commit the new plans and the log to branch `NFR_Test` (user runs the git commands)
- [ ] Turn n8n back on in `.env.local` if wanted (remove the `#`)
- [x] Write the final NFR defect report from this log (4 defects): `Kaamzone_NFR_Test_Report_v1.0`

---

## 7. Commands used (for the report appendix)

```powershell
# database (once)
docker run -d --name kaamzone-db -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 -e MARIADB_DATABASE=kaamzone -p 3306:3306 -v kaamzone-data:/var/lib/mysql mariadb:11.4 --lower-case-table-names=1
# after a PC restart
docker start kaamzone-db
# app
npx prisma migrate deploy
npm run seed:perf
npm run build
npm start
```
