# Test plan · Kaamzone

ISO/IEC/IEEE 29119-3 §6.2 Test Plan (project level). This document covers CSC-422 CCP Task 1 and Task 5a.

- document id: KZ-TP-001
- version: 1.0 (approved for execution, 2026-12-27)
- system under test: Kaamzone, branch `main`, commit `cf034ab`. Testing work is on branch `testing`, and every run records its build. `lib/`, `app/` and `auth.js` are unchanged between `cf034ab` and the testing HEAD.
- test basis: `docs/Kaamzone_SRS_v1.1.pdf`, copied word for word into `testing/0-basis/requirements.md` (149 requirement IDs). Approved proposal: `testing/0-basis/Kaamzone_Project_Proposal_v4.pdf`.
- course: CSC-422 Software Testing, Complex Computing Problem (CCP), Namal University Mianwali. Deadline: 27 Dec 2026.
- team: Ahmad Hassan (NUM-BSCS-2023-25) and Muhammad Gulfam Afzal (NUM-BSCS-2023-31). See §11.
- authored-by: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- related documents: [Test specification](../test-specification.md) · [Test data and environment](../test-data-environment.md) · [Execution logs](../4-runs/) · [Incident reports](../5-defects/) · [Status report](../6-reports/status.md) · [Test report](../6-reports/Kaamzone_Test_Report.pdf)

## 1. Context and objectives

Kaamzone is a web marketplace for daily-wage and skilled workers in Pakistan. Workers and employers register and complete identity-verified profiles with CNIC images. They post and browse jobs, apply, hire and leave reviews. An administrator verifies identities and suspends accounts. The app uses Next.js 16 (React 19, server actions), NextAuth 5, Prisma 7 and MariaDB. The team built it in an earlier semester.

Objectives:
1. Show, requirement by requirement, whether Kaamzone meets SRS v1.1: 76 functional requirements, 13 business rules, 30 validation rules, 14 non-functional requirements and 16 use cases (149 IDs).
2. Find defects early with static testing: a checklist review of the SRS, the database schema, the migrations and the source code, plus `npm run lint` and `npx prisma validate`.
3. Design black-box cases with at least three techniques. We use seven: EP, BVA, DT, ST, UC, EG and SEC. Every case traces to a requirement ID.
4. Run white-box testing on two functions with real decision logic: `updateWorkerProfile` (WB-201) and `applyForJob` (WB-202). For each, build the control-flow graph, compute the cyclomatic complexity, list the independent paths, write path tests and measure statement and branch coverage with V8.
5. Test at four levels (unit, integration, system, acceptance). Measure two non-functional characteristics against SRS targets: performance (NFR-01 to NFR-03) and security (NFR-04 to NFR-08).
6. Record every result, defect and number in versioned files, so that the completion report and the quality evaluation (Task 4) rest on evidence.

## 2. Scope

### 2.1 Test items
| Item | Version | Where |
|---|---|---|
| Kaamzone web application (pages, layouts, components) | `cf034ab` | `app/`, `components/` |
| Server actions and validation schemas | `cf034ab` | `lib/actions/*.js`, `lib/validations/*.js`, `lib/uploads.js` |
| Authentication and route guard | `cf034ab` | `auth.js`, `auth.config.js`, `proxy.js` |
| Assistant API and admin image API | `cf034ab` | `app/api/assistant`, `app/api/admin` |
| Database schema and migrations (10) | `cf034ab` | `prisma/schema.prisma`, `prisma/migrations/` |
| Requirements and setup documents | SRS v1.1, README at `cf034ab` | `docs/`, `README.md` |

### 2.2 Features to be tested
All 12 SRS modules and all NFRs:

| Module | Feature | Requirements |
|---|---|---|
| M1 | Registration and authentication | FR-01 to FR-10, FR-73, VR-01 to VR-04, UC-01, UC-02 |
| M2 | Role-based access control | FR-11 to FR-16, FR-72 |
| M3 | Worker profile and CNIC upload | FR-17 to FR-22, FR-76, VR-10 to VR-17, UC-03 |
| M4 | Employer profile | FR-23 to FR-27, VR-20 to VR-25, UC-04 |
| M5 | Job posting and management | FR-28 to FR-34, FR-67, FR-70, VR-30 to VR-39, BR-07, BR-10, UC-05, UC-06 |
| M6 | Job browsing | FR-35 to FR-39, FR-75, UC-07 |
| M7 | Applications, hiring and reviews | FR-40 to FR-47, FR-68, FR-69, FR-71, VR-40, VR-41, BR-04, BR-11 to BR-13, UC-08, UC-09, UC-15, UC-16 |
| M8 | Saved jobs | FR-48 to FR-50, UC-10 |
| M9 | Worker directory | FR-51, FR-52, FR-66, BR-06, UC-11 |
| M10 | Dashboards | FR-53, FR-54 |
| M11 | Administration and identity verification | FR-55 to FR-58, FR-63 to FR-65, BR-08, BR-09, UC-12, UC-14 |
| M12 | Help assistant and information pages | FR-59 to FR-62, FR-74, UC-13 |
| NFR | Performance, security, usability, reliability, maintainability, portability | NFR-01 to NFR-14 |

Measured characteristics are **performance** (NFR-01 to NFR-03, with JMeter) and **security** (NFR-04 to NFR-08). The other NFRs are checked where a case exists: usability (NFR-09, NFR-10), reliability (NFR-11, NFR-12), maintainability (NFR-13, through lint) and portability (NFR-14, through the setup findings DEF-305 to DEF-307).

### 2.3 Features not to be tested
| Feature | Reason |
|---|---|
| Online payments and escrow, password reset, e-mail verification, messaging, notifications, interview scheduling, audit logs, cloud storage, malware scanning of uploads | Out of scope in SRS §7.2. The `Payment` table exists, but no feature writes to it |
| A real n8n or Ollama assistant back end | External service. FR-60's built-in replies are tested; a stub may stand in for the 8-second timeout |
| Wording of legal pages (terms, privacy) | Placeholder text with no requirement |
| Production deployment, HTTPS, load beyond 20 users | Not in the SRS; the system runs locally |
| Fixing defects | We detect and report; fixes belong to the developer (§4.5) |

## 3. Risk register (likelihood × impact)
| ID | Area | Risk level | Why | Response (where the test effort goes) |
|---|---|---|---|---|
| R1 | Access control (M2, FR-16, NFR-05) | High | Every role and every server action must be guarded, and one gap exposes data | DT of role × route and role × action at integration and system level; SEC cases |
| R2 | Identity data (M3, M4, M11, FR-19, FR-20, FR-65, NFR-06) | High | CNIC images are personal data stored on local disk | BVA on file size, fake-file checks, HTTP 404 checks for non-admins; WB-201 |
| R3 | Applications and job status (M7, M5, BR-04, BR-10, BR-12) | High | Multi-step states with several actors; most of the business rules are here | ST of job and application status; DT and WB-202 for `applyForJob`; UC-08 |
| R4 | Validation rules (VR-01 to VR-41) | Medium | Many boundaries, so off-by-one errors are likely | EP and BVA at unit level, one test file per schema |
| R5 | Recent audit fixes (59 issues, SRS v1.1) | Medium | New changes can introduce new faults | Static review of every module the audit touched |
| R6 | Performance (NFR-01 to NFR-03) | Low | Small data volumes and a local database | One JMeter scenario per NFR, run alone |
| R7 | Environment and portability (NFR-14) | Medium | README setup uses PowerShell, and the migrations fail on Linux | Setup recorded in the environment document; NFR-14 findings (DEF-305 to DEF-307) |
| R8 | Project: one day left for execution | High | The test basis and `main` were only ready on 27 Dec | Risk-based exit criteria (§6.2); modules worked in parallel with separate test databases |
| R9 | Project: SRS ambiguities (31 open questions) | Medium | Some expected results are uncertain | Logged in `0-basis/srs-questions.md`; affected cases assert only what the SRS states |

## 4. Test strategy and approach

### 4.1 Process
We follow the ISTQB test process (CTFL) as set out in `testing/PROCESS.md`: test basis → plan → static testing → analysis and design → implementation and execution → defect reporting → completion. The oracle is always the SRS, never the current code.

### 4.2 Test levels
| Level | Purpose | Scope in Kaamzone | How |
|---|---|---|---|
| Unit | Check one function or schema on its own, including every boundary | Zod schemas (`lib/validations`), `lib/uploads.js`, single server actions with `auth`, `db` and Next.js mocked; WB-201 and WB-202 | Vitest, mocked, no database |
| Integration | Check that server actions, Prisma and MariaDB work together: uniqueness, status rules, role checks on actions | Server actions against a real per-tester test database, with a faked session | Vitest against MariaDB |
| System | Check the running application end to end, through the browser and HTTP, against the SRS | Pages, forms, navigation, redirects, error pages, uploads, NFR checks | Selenium + pytest, curl, DevTools; app on its own port |
| Acceptance | Show that each main user goal can be completed as the SRS use cases describe | One flow per main use case (UC-01, UC-02, UC-04, UC-05, UC-07, UC-08); the others where time allows | Selenium or manual, with the test accounts |

### 4.3 Test types and techniques
| Type / technique | Used for | Modules |
|---|---|---|
| Static review (checklist `templates/review-checklist.md`), lint, `prisma validate` | SRS, schema, migrations, source code, README | All (`2-static/`) |
| EP, BVA | Input fields and limits (VR rules, file sizes, paging) | All modules with inputs |
| DT | Role × route, role × action, profile and verification combinations | M1, M2, M3, M4, M5, M7, M11 |
| ST | Job, application, verification and account status | M1, M3, M4, M5, M7, M8, M11 |
| UC | Main and alternative flows of UC-01 to UC-16 | All |
| EG | Empty input, spaces, unicode, double submit, concurrency | All |
| SEC | Injection, script payloads, access to images, secrets | All, NFR-04 to NFR-08 |
| WB | Statement and branch coverage of two functions | M3 (WB-201), M7 (WB-202) |
| PERF | Response time and capacity with JMeter | NFR-01 to NFR-03 |
| SMOKE | The app runs and the key pages answer | M10, M12, environment |

Each design file holds one table per technique, and the checker enforces this. The per-module details are in the [test specification](../test-specification.md).

### 4.4 Execution order
Static → unit → white-box → integration → system → acceptance → non-functional. Performance runs last and alone. The exact procedures and commands are in §4 of the test specification.

### 4.5 Retesting and regression
Fixing defects is out of scope; the developer handles them. Retesting and regression apply only where a fix becomes available. In that case the defect is retested with its original case, and the automated unit suite is rerun as regression (`cd testing && npm run coverage`). As of 27 Dec 2026 no fix is available, so no retests are planned. The completion report will state this.

### 4.6 Suspension and resumption
- Suspend a run when the environment fails: the database is down (except during the planned NFR-11 test), migrations fail or the app does not start. Record the affected cases as `blocked`, with the reason.
- Suspend performance tests while other test runs are loading the machine.
- Resume when the readiness checks in the [data and environment document](../test-data-environment.md) pass again.

## 5. Test environment and tools
Full details and versions: [test-data-environment.md](../test-data-environment.md).
- Ubuntu Linux and Node.js 24 (the SRS requires 20+). MariaDB 11.4 runs in Docker on port 3307 with `--lower-case-table-names=1`, the workaround for DEF-305. Each tester has their own test database.
- Vitest 5.1.2 with `@vitest/coverage-v8` for unit, integration and white-box tests. Selenium 4.55 with pytest 9.2 for system and acceptance tests. Apache JMeter for performance (Peer B). ESLint 9 and `prisma validate` (Prisma 7) for static checks. curl and browser DevTools for security. Chrome and Firefox for NFR-10.
- Test accounts: one WORKER, one JOB_PROVIDER and one ADMIN, created by `testing/env/seed-accounts.mjs`. Only fake CNICs and phone numbers are used.
- Tracking: Markdown files in `testing/` on branch `testing` are the source of truth, checked by `testing/tools/stlc.mjs`. GitHub Issues may mirror them.

## 6. Criteria

### 6.1 Entry criteria
- [x] The app installs and runs on Linux (with the approved workaround), migrations are applied and the test accounts exist
- [x] The system under test is frozen at `cf034ab`, and every run records it
- [x] The module's test cases are designed and reviewed (`reviewed-by` set) and `stlc.mjs check` passes (14 of 14 design files)

### 6.2 Exit criteria (risk-based, deadline 27 Dec 2026)
| # | Criterion | Measure |
|---|---|---|
| E1 | Every requirement in scope has at least one test case | `status.md` has no "no test case" rows, except where E7 and E8 supply the evidence |
| E2 | All Unit-level cases are executed | 100% of Level = Unit cases have a result |
| E3 | All integration and system cases of M1, M2, M5 and M7 that trace to a High-priority SRS requirement are executed | 100% of that subset has a result |
| E4 | One acceptance flow is executed per main use case: UC-01, UC-02, UC-04, UC-05, UC-07, UC-08 | 6 of 6 |
| E5 | Every remaining case is recorded as `not-executed` with the reason "risk-based selection, deadline" | 0 cases left without a result |
| E6 | White-box functions reach branch coverage ≥ 90% | Achieved: 100% of branches and 100% of statements for both WB-201 and WB-202 |
| E7 | Security NFR-04 to NFR-08 are measured | A result is recorded for each NFR |
| E8 | Performance NFR-01 to NFR-03 are measured with JMeter | A result is recorded against each target |
| E9 | Every `fail` names a defect, and every defect is reviewed with severity and priority | No defect is left in `New` or without a priority |

### 6.3 Completion criteria
Testing is complete when:
- E1 to E9 are met, or each criterion that is not met is waived with a written reason in the completion report;
- the test completion report (chapters 6 to 10 of `6-reports/Kaamzone_Test_Report.pdf`) is written;
- the defects are handed to the developer.

## 7. Deliverables
| ISO/IEC/IEEE 29119-3 document | File |
|---|---|
| Test plan (this document) | `testing/1-plan/test-plan.md` |
| Test specification (test design, test case and test procedure specification, traceability) | `testing/test-specification.md`, with the case tables in `testing/3-design/*.md` |
| Test data and test environment requirements and readiness | `testing/test-data-environment.md`, `testing/env/README.md` |
| Static review records | `testing/2-static/review-*.md`, `review-log.md` |
| Test execution logs | `testing/4-runs/RUN-*.md`, with evidence in `testing/evidence/` |
| Incident reports | `testing/5-defects/DEF-*.md` |
| Test status report (generated) | `testing/6-reports/status.md` |
| Test completion report | `testing/6-reports/Kaamzone_Test_Report.pdf`, chapters 6 to 10 (source in `6-reports/report/`) |
| Automated tests | `testing/tests/unit`, `integration`, `e2e`, `perf` |

## 8. How results are recorded
- Each test session is one `4-runs/RUN-<id>-<date>.md` file. It holds the build, the environment, the entry check and one row per case with the result (`pass`, `fail`, `blocked`, `skipped`, `not-executed`, `needs-update` or `flaky`), the defect ID for each fail, and notes. Tool output and screenshots go to `evidence/`, named after the run.
- Each defect is one `5-defects/DEF-<id>-<slug>.md` file: steps, expected result (quoted from the SRS), actual result, severity S1 to S4, priority P1 to P4, status, evidence and history.
- Static findings are `SR-` rows in `2-static/`.
- `node testing/tools/stlc.mjs report` computes every number (coverage, pass rate, defects, traceability) in `6-reports/status.md`. Nobody counts by hand.

## 9. Assumptions, constraints and dependencies
- Assumptions: SRS v1.1 is the oracle. Where it is silent or ambiguous, the question is logged in `0-basis/srs-questions.md`, and the case asserts only what the SRS states. "5 MB" is taken as 5,242,880 bytes (Q-06).
- Constraints: one calendar day for execution, two people, and one laptop for all databases (so performance tests run alone).
- Dependencies: Docker and MariaDB must be available; fixes depend on the developer (none expected before the deadline); JMeter runs on Peer B's machine.

## 10. Schedule
The plan against what happened. Dates come from this plan's change log and the git history.

| Date (Dec 2026) | Activity | Output | Actual |
|---|---|---|---|
| 10 | Proposal submitted and approved | `0-basis/Kaamzone_Project_Proposal_v4.pdf` | Done |
| 17 | Test plan v0.1 drafted from the proposal | plan v0.1 | Done |
| 18 | SUT snapshot frozen; developer makes the audit fixes | commits of 18 Dec | Done |
| 19–26 | Planned: SRS update, environment, static review, design | – | Deviation: SRS v1.1 and `main` @ `cf034ab` were only available on 27 Dec, so all remaining work moved to 27 Dec |
| 27 (morning) | Test basis (149 IDs); environment and test tooling; static review and design of 12 modules; peer review of every design | `0-basis/`, `env/`, `2-static/`, `3-design/` | Done: 59 findings, 731 cases, 14 of 14 files reviewed |
| 27 (midday) | Unit test automation of all modules; WB-201 and WB-202 | RUN-301, 401, 450, 501, 601, 650 | Done: 100% branch coverage on both WB functions |
| 27 (afternoon) | Integration, system and acceptance testing (High-priority M1, M2, M5, M7 cases; six UC flows); security NFR-04 to NFR-08 | RUN-101, RUN-102, RUN-103, defects | Done |
| 27 (afternoon) | Performance and reliability testing with JMeter on a production build (Muhammad Gulfam Afzal); corroborating measurement on Linux | RUN-201, RUN-104, `tests/perf/` | Done: NFR-01 to NFR-03 pass; two defects found (DEF-201, DEF-202) |
| 27 (evening) | Defect review and priorities; documentation package; test report with completion and quality evaluation | `5-defects/`, this package, `6-reports/` | Done |

## 11. Staffing, roles and communication

### 11.1 Roles
| Role | Person | Responsibilities | ID range |
|---|---|---|---|
| Peer A: functional and security testing, documentation | Ahmad Hassan (NUM-BSCS-2023-25) | Static review; functional test design and execution for M1 to M12; security NFR-04 to NFR-08; defect review; the 29119-3 documentation package | 100–199 |
| Peer B: performance testing | Muhammad Gulfam Afzal (NUM-BSCS-2023-31) | JMeter scenarios and runs for NFR-01 to NFR-03; the 50-record data set; performance evidence | 200–299 |
| Shared | Both | NFR-09 to NFR-14; reviewing each other's work; sign-off on the exit criteria | – |
| Module test runs | Owner of the module | Unit and white-box runs per module | 300 and up |

### 11.2 Communication
Work is merged into branch `testing` after each test session. The status report is regenerated after every merge and compared with this plan (monitoring and control). Plan changes are logged below.

### 11.3 Training
No hiring is needed. Peer B needs to know JMeter; both peers follow `testing/PROCESS.md`.

## Change log
| Date | Change | Why |
|---|---|---|
| 2026-12-27 | v1.0: roles fixed (Peer A Ahmad Hassan, Peer B Muhammad Gulfam Afzal); risk-based exit criteria E1 to E9 and completion criteria; actual schedule 17 to 27 Dec; test items, features not tested, levels, suspension and resumption, retest policy, recording, assumptions added; 29119-3 deliverables mapped | Deadline 27 Dec: running all 731 cases is not feasible, so execution is selected by risk |
| 2026-12-27 | v0.2: rewritten on SRS v1.1 and `main` @ `cf034ab`; all 12 modules in scope | `main` now contains the full system the SRS describes |
| 2026-12-17 | v0.1 drafted from the proposal | Superseded |
