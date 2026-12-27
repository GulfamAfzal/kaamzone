# 7 Non-Functional Testing

## 7.1 Approach

Two characteristics were evaluated against the measurable criteria of SRS v1.1 §6: **performance efficiency** (time behaviour and capacity) and **security** (confidentiality, integrity and access control). Reliability, maintainability and portability requirements were also checked. Performance was measured by Muhammad Gulfam Afzal with Apache JMeter 5.6.3 on a production build (RUN-201) and corroborated with a Node.js load script on Linux (RUN-104). Security was tested on the running system with HTTP requests, database queries and injection payloads (RUN-101 and RUN-201).

The JMeter plans use random think times of 1–3 seconds, a warm-up phase that is not counted, and a response assertion that fails any page returning an error text with HTTP 200. Performance data: 50 open jobs, 50 verified workers and 5 employers.

## 7.2 Results against the SRS criteria

Table: Non-functional requirements — results

| NFR | Characteristic | Criterion (SRS v1.1) | Measured | Verdict |
|---|---|---|---|---|
| NFR-01 | Time behaviour | `/jobs` and `/workers` load in under 3 s with 50 records | JMeter, one user, 600 requests: slowest page P90 57.3 ms (`/jobs` 49.9 ms, `/workers` 54.8 ms), 0 errors | Pass |
| NFR-02 | Time behaviour | Posting a job and applying complete in under 2 s for one user | Server actions timed 10 times each: posting 25.4 ms average (max 86.7 ms), applying 22.5 ms (max 38.5 ms) | Pass |
| NFR-03 | Capacity | 20 concurrent users on `/jobs`: average under 3 s, no HTTP 5xx | JMeter, 50 concurrent users for about 3 min: 4,578 requests, average 104–133 ms, P90 ≤ 244 ms, 0 errors, 22.0 requests/s | Pass |
| NFR-04 | Confidentiality | Passwords stored only as bcrypt hashes with cost 12, never logged | 55 of 55 stored hashes are `$2b$12$`; no password or hash in the server log | Pass |
| NFR-05 | Access control | 100% of protected routes and actions refuse the wrong role | 32 of 32 protected route checks and 25 of 25 direct action calls refused; no data changed | Pass |
| NFR-06 | Confidentiality | CNIC images not reachable through any public URL | The application returns HTTP 404 to every non-administrator, but CNIC images remain accessible in the repository history | **Fail** (DEF-201) |
| NFR-07 | Integrity | SQL injection and script payloads change nothing and do not execute | Payloads in registration, job and profile fields: all tables intact, payloads stored as text and escaped in 13 pages | Pass |
| NFR-08 | Secrets | Credentials only in environment files that are not committed | `.env` is ignored and absent from the history; only `.env.example` with placeholders is tracked | Pass |
| NFR-09 | Usability | Every rejected form shows a specific message | Covered by the functional message cases; message defects are reported in Chapter 8 | Not executed separately |
| NFR-10 | Compatibility | Usable from 360 px to 1920 px in Chrome, Edge and Firefox | Designed, not executed in this cycle | Not executed |
| NFR-11 | Fault tolerance | Public pages show an error message when the database is down | Database stopped: `/jobs` and `/workers` show "temporarily unavailable" instead of a crash page | Pass |
| NFR-12 | Data integrity | Duplicates blocked by unique constraints even if the application check is bypassed | Smoke test and parallel integration tests: duplicates rejected by the database | Pass |
| NFR-13 | Maintainability | `npm run lint` has zero errors and `npx prisma validate` succeeds | 0 lint problems; schema valid | Pass |
| NFR-14 | Portability | Installs and runs on Linux by following the README | Fresh install stops at migration 2 with error 1146 | **Fail** (DEF-305) |

Of the 14 non-functional requirements, 10 pass, 2 fail and 2 were not executed separately.

## 7.3 Additional load, stress and concurrency checks

These checks go beyond the SRS targets and show where the limits of the system lie.

Table: Stress test (steps of one minute, NFR-03 page mix)

| Users | Requests | Throughput (req/s) | Average (ms) | P90 (ms) | Errors |
|---|---|---|---|---|---|
| 25 | 648 | 10.8 | 163 | 391 | 0% |
| 50 | 1,040 | 17.3 | 833 | 1,750 | 0% |
| 100 | 1,332 | 22.2 | 2,627 | 4,976 | 0% |
| 150 | 962 | 12.0 | 7,047 | 13,586 | 0.10% |

Throughput peaks at about 100 concurrent users and falls at 150, where response times exceed 5 seconds; the site recovered without a restart.

**Concurrent sign-in:** when 20 users sign in at the same moment (three bursts while 10 other users browse), every sign-in succeeds but takes about 10–11 seconds (P90 11,009 ms), and `/jobs` slows from a P90 of 111 ms to 10,090 ms during each burst (DEF-202). Password hashing with a pure-JavaScript bcrypt library on the single Node.js thread is the likely cause.

**Assistant API (FR-59, FR-60):** 10 signed-in users sending a message every 4 seconds received 260 replies with a P90 of 38 ms and no errors. The rate limit of 20 messages per minute works for a signed-in account (HTTP 429 after 20 messages) but can be bypassed by a signed-out user who sends a new `X-Forwarded-For` value with each message (DEF-605).

## 7.4 Limitations

Each JMeter test ran once; the steady phase of the load test was about 3 minutes and each stress step 1 minute. JMeter ran on the same laptop as the application and database, so the measured times are slightly pessimistic. NFR-10 (screen sizes and browsers) was not executed because Edge was not available in the test environment.
