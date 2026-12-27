# Test specification · Kaamzone

This is the consolidated ISO/IEC/IEEE 29119-3 test specification. It brings together the Test Design Specification (§7.2: feature sets and test conditions), the Test Case Specification (§7.3: coverage items and test cases) and the Test Procedure Specification (§7.4: test sets and procedures). It covers CSC-422 CCP Task 5b.

- document id: KZ-TS-001
- version: 1.0, 2026-12-27
- system under test: Kaamzone `main` @ `cf034ab`. Test basis: SRS v1.1 (`0-basis/requirements.md`, 149 IDs).
- authored-by: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- related: [Test plan](1-plan/test-plan.md) · [Test data and environment](test-data-environment.md) · [Status report and traceability matrix](6-reports/status.md)

The 731 test cases are not copied here. Each module's case tables stay in the module design file linked below, so there is a single source. Each file holds the module's test conditions first. Then comes one section and one table per technique, in the fixed order EP, BVA, DT, ST, UC, EG, SEC, SMOKE, WB. Each case row gives the ID, requirement IDs, technique, level, input or steps, the expected result (quoted from or derived from the SRS) and the automated test file, or `manual`.

## 1. Test levels: purpose and scope for Kaamzone

| Level | Purpose | Scope in Kaamzone | Test basis | Environment | Cases |
|---|---|---|---|---|---|
| Unit | Check one schema or function on its own, at every partition and boundary, quickly and repeatably | The Zod schemas in `lib/validations/` (VR-01 to VR-41), the image checks in `lib/uploads.js`, and single server actions (`registerUser`, `applyForJob`, `submitReview`, `toggleSavedJob`, `updateWorkerProfile` …) with `auth`, `db`, `next/cache`, `next/navigation` and `fs` mocked; the white-box path tests WB-201 and WB-202 | VR rules, FR messages, the code (for WB) | Vitest, no database or server | 243 |
| Integration | Check that server actions, Prisma and MariaDB work together: unique constraints, status transitions, side effects, and role checks on every action even without the UI | Server actions called with a faked session against the tester's own migrated database: duplicate e-mail, CNIC or phone, BR-10 job status, application status, verification reset, suspend, rate limit | FR, BR, NFR-05, NFR-12 | Vitest + MariaDB (`kaamzone_<name>`) | 263 |
| System | Check the whole running application, through its GUI and HTTP interface, against the functional and non-functional requirements | Pages, forms and messages, navigation and redirects per role, paging and filters, error pages, uploads, CNIC image URLs (HTTP 404), script and SQL payloads, page width 360–1920 px | FR, NFR-05 to NFR-11 | `next dev` on the tester's port; Selenium + pytest; curl; DevTools | 197 |
| Acceptance | Show that each user goal can be completed end to end as the SRS use cases describe (main flow plus alternative flows), from the user's point of view | UC-01 to UC-16. The mandatory set is UC-01, UC-02, UC-04, UC-05, UC-07 and UC-08 (plan E4) | UC tables, SRS §8 | As for system, with the seeded accounts | 28 |

Non-functional testing sits across the levels. Performance (NFR-01 to NFR-03) runs with JMeter against the running system. Security (NFR-04 to NFR-08) is tested through SEC cases at unit, integration and system level, plus a check of the repository (NFR-08) and the database (NFR-04).

## 2. Feature sets, test conditions and techniques per module

Counts come from the design files and match `6-reports/status.md` (731 cases). "Cond." is the number of test conditions in the file's *Test conditions* table.

| Module (feature set) | Design file | Requirements (covered / total) | Cond. | EP | BVA | DT | ST | UC | EG | SEC | SMOKE | WB | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| M1 Registration and authentication | [M1-registration-auth.md](3-design/M1-registration-auth.md) | 20 / 20 | 16 | 14 | 9 | 5 | 4 | 9 | 7 | 3 | – | – | 51 |
| M2 Access control | [M2-access-control.md](3-design/M2-access-control.md) | 7 / 7 | 8 | 5 | – | 23 | – | – | 2 | 14 | – | – | 44 |
| M3 Worker profile | [M3-worker-profile.md](3-design/M3-worker-profile.md), [WB-201](3-design/M3-WB-201-update-worker-profile.md) | 19 / 19 | 21 | 30 | 33 | 12 | 8 | 4 | 12 | 5 | – | 19 | 123 |
| M4 Employer profile | [M4-employer-profile.md](3-design/M4-employer-profile.md) | 15 / 15 | 14 | 19 | 24 | 12 | 7 | 4 | 10 | 5 | – | – | 81 |
| M5 Job posting and management | [M5-job-posting.md](3-design/M5-job-posting.md) | 23 / 23 | 21 | 25 | 42 | 6 | 19 | 9 | 9 | 6 | – | – | 116 |
| M6 Job browsing | [M6-job-browsing.md](3-design/M6-job-browsing.md) | 8 / 8 | 12 | 19 | 10 | – | – | 2 | 7 | 1 | – | – | 39 |
| M7 Applications, hiring, reviews | [M7-applications.md](3-design/M7-applications.md), [WB-202](3-design/M7-WB-202-apply-for-job.md) | 22 / 22 | 17 | 19 | 18 | 7 | 31 | 10 | 6 | 8 | – | 13 | 112 |
| M8 Saved jobs | [M8-saved-jobs.md](3-design/M8-saved-jobs.md) | 4 / 4 | 6 | 6 | – | – | 4 | 1 | 4 | 5 | – | – | 20 |
| M9 Worker directory | [M9-worker-directory.md](3-design/M9-worker-directory.md) | 5 / 5 | 8 | 20 | 9 | – | – | 1 | 2 | 2 | – | – | 34 |
| M10 Dashboards | [M10-dashboards.md](3-design/M10-dashboards.md) | 2 / 2 | 9 | 13 | 6 | – | – | – | 2 | – | 1 | – | 22 |
| M11 Administration | [M11-administration.md](3-design/M11-administration.md) | 11 / 11 | 10 | 8 | 9 | 5 | 12 | 5 | 7 | 4 | – | – | 50 |
| M12 Assistant and pages | [M12-assistant-pages.md](3-design/M12-assistant-pages.md) | 6 / 6 | 12 | 14 | 9 | – | – | 1 | 4 | 3 | 8 | – | 39 |
| NFR (cross-cutting) | cases inside the module files; JMeter plan in `tests/perf/` | 8 / 14 | – | see note | | | | | | | | | |
| **Total** | 14 files | **143 / 149** | 154 | 192 | 169 | 70 | 85 | 46 | 72 | 56 | 9 | 32 | **731** |

Note on the NFRs. The 6 NFRs without a test case yet are NFR-01 to NFR-03 (performance, JMeter scenarios by Peer B), NFR-08 (secrets in the repository, security run), NFR-13 (lint and `prisma validate`, recorded as static evidence) and NFR-14 (Linux install, recorded by the setup defects DEF-305 to DEF-307). Their evidence comes from the performance and security runs and from the static records. The completion report must close these six rows.

### 2.1 Techniques and why they fit
| Technique | Where it fits in Kaamzone | Example |
|---|---|---|
| EP | Fields with classes of values: role, category, province, shift, urgency, filters | TC-M5 category: each of the nine values vs "Welding" |
| BVA | Every length or range rule (VR-01 to VR-41), file size 5 MB, paging | Title 4/5/6 and 79/80/81 characters (VR-30) |
| DT | Combinations: role × route (FR-11 to FR-16), signed-in × role × profile × job status for applying | M2 role × route table (23 cases) |
| ST | Job status (BR-10), application status (BR-12), verification status (BR-09), account active or suspended | M7 application PENDING → ACCEPTED / REJECTED / WITHDRAWN (31 cases) |
| UC | Main and alternative flows of UC-01 to UC-16 | UC-08 A1 to A5 |
| EG | Spaces only, unicode, double submit, concurrent duplicate, impossible dates | DEF-500 "2026-02-30" |
| SEC | Script and SQL payloads (NFR-07), CNIC URLs (NFR-06), role bypass on actions (NFR-05), bcrypt (NFR-04) | TC-M2 direct server-action calls as the wrong role |
| WB | Control flow of `updateWorkerProfile` (V(G) = 26, 19 feasible paths) and `applyForJob` (V(G) = 13, 13 paths) | 100% statement and branch coverage |

## 3. Test coverage items and white-box specification
- Black-box coverage items are the test conditions (partitions, boundaries, table columns, transitions and flows) listed in each design file. Each one is covered by at least one case of the matching technique.
- White-box coverage items are statements and branches of the two selected functions. The analyses (numbered code, control-flow graph, V(G) worked two ways, independent paths and coverage) are in [WB-201](3-design/M3-WB-201-update-worker-profile.md) and [WB-202](3-design/M7-WB-202-apply-for-job.md). Results: WB-201 reaches 43/43 statements and 40/40 branches (RUN-450). WB-202 reaches 29/29 statements and 22/22 branches of `applyForJob` (RUN-650).

## 4. Test procedure specification

### 4.1 Test sets and execution order
| Order | Test set | Content | Procedure |
|---|---|---|---|
| 1 | Static | Checklist review of the SRS, schema, migrations, code and README; lint; `prisma validate` | P-01 |
| 2 | Unit | All Level = Unit cases (EP, BVA, EG, DT, SEC) | P-02 |
| 3 | White-box | WB-201, WB-202 path tests with coverage | P-03 |
| 4 | Integration | Level = Integration cases against a database (High-priority M1, M2, M5, M7 first) | P-04 |
| 5 | System | Level = System cases through the browser and HTTP | P-05 |
| 6 | Acceptance | UC-01, UC-02, UC-04, UC-05, UC-07, UC-08 flows, then the other UCs if time allows | P-06 |
| 7 | Non-functional | Security NFR-04 to NFR-08, then performance NFR-01 to NFR-03 run alone | P-07, P-08 |

Lower levels run first, so that a failure is found where it is cheapest to diagnose. The system and acceptance sets need a running app, so they follow integration. Performance goes last, run alone, so that other work does not distort the timings.

### 4.2 Common preconditions (every procedure from P-04 on)
1. Run the readiness checks in [test-data-environment.md §3](test-data-environment.md#3-readiness): the database container is healthy, migrations are applied and the three test accounts are seeded.
2. Use your own test database `kaamzone_<name>` and app port (see `test-data-environment.md` §2.4).
3. Record the build (`git rev-parse --short HEAD`) and open `4-runs/RUN-<id>-<date>.md` from `templates/run.md`.
4. Test data that a case needs (profiles, jobs, applications) is created by the test itself or by its setup steps (see the data document §1). Accounts come from `seed-accounts.mjs`.

### 4.3 Procedures
All commands run from the repository root unless stated otherwise.

**P-01 Static.** Review each work product against `templates/review-checklist.md`. Write findings as `SR-` rows in `2-static/review-<area>.md`. Turn real defects into `DEF-` files.
```bash
npm run lint
npx prisma validate
```

**P-02 Unit.** No database is needed.
```bash
cd testing && npm run test:unit                 # all files in tests/unit
cd testing && npx vitest run tests/unit/job-schema.test.js --reporter=verbose   # one file
```
Save the output as a terminal screenshot `evidence/RUN-<id>-vitest.png` and write one result row per case in the run file.

**P-03 White-box.**
```bash
cd testing && npx vitest run tests/unit/wb-201-update-worker-profile.test.js --coverage \
  --coverage.reportOnFailure --coverage.include='../lib/actions/worker-actions.js' --reporter=verbose
cd testing && npx vitest run tests/unit/wb-202-apply-for-job.test.js --coverage \
  --coverage.reportOnFailure --coverage.include='../lib/actions/application-actions.js' --reporter=verbose
```
Record statement and branch coverage in the WB file's *Coverage achieved* section, and keep the summary in `evidence/`.

**P-04 Integration.** The suite reads `DATABASE_URL` from the repository's `.env`.
```bash
set -a; . ./.env; set +a
cd testing && npm run test:integration
```
Tests create their own rows with unique e-mails and fake CNICs, and remove them afterwards (or the run notes what was left).

**P-05 System.** Start the app on your own port. Then run the Selenium suite, using the base URL from the run file.
```bash
npx next dev -p <port>                          # terminal 1
testing/.venv/bin/pytest testing/tests/e2e -v   # terminal 2
```
For manual cases, follow the case's *Input / steps* column in Chrome (and Firefox for NFR-10), and save screenshots as `evidence/RUN-<id>_TC-<id>.png`.

**P-06 Acceptance.** Sign in with the seeded accounts and walk through each use case's main flow, then its alternative flows, as the UC section of the design file lists them. For UC-08 these are the UC rows of `M7-applications.md`; UC-09, UC-15 and UC-16 are TC-M7-81 to TC-M7-83. After each saved step, reload the page to confirm the data persisted.

**P-07 Security (NFR-04 to NFR-08).** Use the SEC cases of each module. Check password hashes in the database (`$2b$12$` prefix, NFR-04). Run the role-bypass calls (NFR-05). Request CNIC image paths with curl as a guest, a worker and an employer, expecting HTTP 404 (NFR-06). Submit the injection and script payloads from the data document §1.5 (NFR-07). Confirm with `git ls-files` that `.env` is untracked (NFR-08).

**P-08 Performance (NFR-01 to NFR-03, Peer B).** Load the 50-record data set (data document §1.6). Stop other servers and test runs. Run the JMeter plans in `testing/tests/perf/` in non-GUI mode, for example `jmeter -n -t testing/tests/perf/<plan>.jmx -l testing/evidence/RUN-<id>-results.jtl -e -o testing/evidence/RUN-<id>-report`. Compare each result with its SRS target: 3 s page load for 50 records, 2 s submit, and 20 users with an average under 3 s and no 5xx errors.

### 4.4 After every procedure
1. One result row per case. Every `fail` names a `DEF-`; a case not run in this cycle is `not-executed` with the reason "risk-based selection, deadline".
2. Run `node testing/tools/stlc.mjs check` and then `node testing/tools/stlc.mjs report`.
3. Commit the run file, the evidence and any new defects.

## 5. Requirements-to-test traceability
- **Full matrix (generated):** [6-reports/status.md › Traceability matrix](6-reports/status.md#traceability-matrix). It has one row per requirement (149) with its test cases, latest results and linked defects. `stlc.mjs report` regenerates it from the design and run files, so it is never edited by hand.
- **Backward traceability:** every case row names its requirement IDs in the `Req` column, and the checker rejects unknown IDs and `TBD`.
- **Defect traceability:** each defect names the case or static finding that found it (`found-by`), and the matrix shows the defects per requirement.
- **Per-module summary:** see the table in §2. 143 of 149 requirements have at least one case. The six without one are the NFRs listed in the note under that table.

## Change log
| Date | Change | Why |
|---|---|---|
| 2026-12-27 | v1.0 created: levels, feature sets, technique counts, procedures P-01 to P-08, traceability | CCP Task 5b |
