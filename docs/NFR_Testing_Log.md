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
| 10 | 27-12-2026 | Created branch `NFR_Test` for the NFR work | Keep NFR work separate from `main` | Pending: confirm the push |

---

## 2. Defects found

| ID | NFR | Title | Severity | Status |
|---|---|---|---|---|
| DEF-NFR-01 | NFR-14 Portability | Database migrations fail on Linux MySQL/MariaDB | Major | Open |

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

---

## 4. Weak spots to check with JMeter (hypotheses, not defects yet)

Found by reading the code. Each one becomes a defect only if a test shows it.

| ID | Weak spot | Code location | Test | NFR | Status |
|---|---|---|---|---|---|
| H-01 | All signed-out users share one chat limit (20 per minute) | `app/api/assistant/chat/route.js` line 60 | 5 signed-out users chat, check if all get 429 after about 20 messages | NFR-19 | Pending |
| H-02 | Chat limit can be bypassed with a fake `X-Forwarded-For` header | same line | 30 messages with a different header each, check if none get 429 | NFR-19 | Pending |
| H-03 | Password checking (bcrypt cost 12) may block the server | `lib/actions/auth-actions.js`, `auth.js` | 20 sign-ins at once while others browse /jobs | NFR-16 | Pending |
| H-04 | Every signed-in request reads the user from the database, with only 10 DB connections | `auth.js` jwt callback, `lib/db.js` | 20 to 50 signed-in users on dashboards | NFR-15, NFR-17 | Pending |
| H-05 | Keyword search uses `LIKE '%word%'`, which gets slow with many rows | `app/jobs/page.js` | /jobs?q=plumber with 50 and 1000 jobs | NFR-01 | Pending |
| H-06 | Slow database gives HTTP 200 with an error message, so failures look like success | `app/jobs/page.js`, `app/workers/page.js` | Response Assertion on "temporarily unavailable" | NFR-03, NFR-11 | Pending |

---

## 5. NFR coverage tracker

| NFR | Topic | Tool | Status | Result |
|---|---|---|---|---|
| NFR-01 | Single-user page speed (50 and 1000 jobs) | JMeter | Pending | |
| NFR-02 | Single-user action speed (sign in, post job, apply) | JMeter | Pending | |
| NFR-03 | Public load, 50 users, 10 min | JMeter | Pending | |
| NFR-04 | Passwords hashed with bcrypt cost 12 | Code review + DB check | Pending | |
| NFR-05 | Access control on routes and actions | JMeter / browser | Pending | |
| NFR-06 | CNIC images not public (404) | JMeter / browser | Pending | |
| NFR-07 | SQL injection and script input | Manual / JMeter | Pending | |
| NFR-08 | Secrets not in the repository | Git check | Pending | |
| NFR-09 | Clear error messages on forms | Browser | Pending | |
| NFR-10 | Works from 360 px to 1920 px | Browser DevTools | Pending | |
| NFR-11 | Database down shows a message | JMeter + stop DB | Pending | |
| NFR-12 | Unique constraints in the database | DB / smoke test | Pending | |
| NFR-13 | Lint and prisma validate pass | npm | Pending | |
| NFR-14 | Install on Windows or Linux | Install test | **Failed** | DEF-NFR-01 |
| NFR-15 | Signed-in load, 20 users | JMeter | Pending | |
| NFR-16 | 20 sign-ins at the same moment | JMeter | Pending | |
| NFR-17 | Stress, 25 to 150 users | JMeter | Pending | |
| NFR-18 | Endurance, 30 users for 60 min | JMeter | Pending | |
| NFR-19 | Assistant API speed and rate limit | JMeter | Pending | |

---

## 6. Next steps

- [ ] Confirm the app starts without `UntrustedHost` and `perf-worker-01` can sign in
- [ ] Confirm the push of branch `NFR_Test`
- [ ] Install JMeter 5.6.3 and open it
- [ ] Build the JMeter test plan (`.jmx`) for NFR-01, 02, 03
- [ ] Run NFR-01 to 03 (3 runs each) and record the results here
- [ ] Build and run NFR-15 to 19
- [ ] Do the non-JMeter NFRs (04 to 13)
- [ ] Write the final NFR defect report from this log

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
