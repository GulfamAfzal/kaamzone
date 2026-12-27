# Testing Kaamzone: a local jobs and skilled workers marketplace

CSC-422 Software Testing, Complex Computing Problem (CCP), Namal University Mianwali, 2026. Our test documentation follows ISO/IEC/IEEE 29119-3.

The application's own README is [`../README.md`](../README.md). This file is the README for the test project.

## System summary

Kaamzone is a web marketplace that connects households, shops and small contractors in Pakistan with daily-wage and skilled workers. Guests register as a Worker or an Employer. Workers complete an identity-verified profile (CNIC images, skills, location) and browse and apply for jobs. Employers post jobs, review applicants, hire and leave reviews. An Administrator verifies identities and suspends accounts. A help assistant answers common questions. The system has 12 modules (M1 to M12) specified in SRS v1.1 with 149 requirement IDs. It is built with Next.js 16, React 19, NextAuth 5, Prisma 7 and MariaDB.

- GitHub repository: [https://github.com/GulfamAfzal/kaamzone](https://github.com/GulfamAfzal/kaamzone) (test project in the [`testing/`](https://github.com/GulfamAfzal/kaamzone/tree/main/testing) folder)
- System under test: commit `cf034ab` (the application code, unchanged during testing). The testing work is on branch `main` and mirrored on branch `testing`.
- Requirements: [`../docs/Kaamzone_SRS_v1.1.pdf`](../docs/Kaamzone_SRS_v1.1.pdf), extracted to [`0-basis/requirements.md`](0-basis/requirements.md)
- Approved proposal: [`0-basis/Kaamzone_Project_Proposal_v4.pdf`](0-basis/Kaamzone_Project_Proposal_v4.pdf)

## Group members

| Name | Registration no. | Role |
|---|---|---|
| Ahmad Hassan | NUM-BSCS-2023-25 | Peer A: functional and security testing, documentation |
| Muhammad Gulfam Afzal | NUM-BSCS-2023-31 | Peer B: performance testing with JMeter (NFR-01 to NFR-03) |

## Setup and run

The full steps are in [`env/README.md`](env/README.md). Environment and data details are in [`test-data-environment.md`](test-data-environment.md). In short (Linux, Node.js 20+, Docker):

```bash
docker compose -f testing/env/docker-compose.yml up -d        # MariaDB 11.4 on 127.0.0.1:3307
cp .env.example .env                                           # set DATABASE_URL and AUTH_SECRET
npm install && npx prisma migrate deploy && npx prisma generate
node --env-file=.env testing/env/seed-accounts.mjs             # 3 test accounts
(cd testing && npm install)                                    # Vitest + coverage
python3 -m venv testing/.venv && testing/.venv/bin/pip install -r testing/requirements-e2e.txt
npx next dev                                                   # http://localhost:3000
(cd testing && npm run test:unit)                              # run the unit suite
```

## Testing tools

| Tool | Purpose |
|---|---|
| Vitest 5.1 + @vitest/coverage-v8 | Unit, integration and white-box tests; statement and branch coverage |
| Selenium 4.55 + pytest 9.2 | System and acceptance tests in Chrome and Firefox |
| Apache JMeter | Performance (NFR-01 to NFR-03) |
| ESLint 9, `npx prisma validate` | Static analysis (NFR-13) |
| curl, browser DevTools | Security checks (NFR-04 to NFR-08) |
| Docker, MariaDB 11.4 | Isolated test databases |
| `tools/stlc.mjs` | Checks every testing file; generates the status report and traceability matrix |
| Git (Markdown files) | Defect tracking and test records (source of truth) |

## Documentation index (ISO/IEC/IEEE 29119-3)

| Document | File |
|---|---|
| Test plan | [`1-plan/test-plan.md`](1-plan/test-plan.md) |
| Test specification (design, case and procedure specifications, traceability) | [`test-specification.md`](test-specification.md), with the case tables in [`3-design/`](3-design/) |
| Test data and test environment (requirements and readiness) | [`test-data-environment.md`](test-data-environment.md), [`env/README.md`](env/README.md) |
| Static testing records (checklist reviews, findings) | [`2-static/`](2-static/), checklist [`templates/review-checklist.md`](templates/review-checklist.md) |
| White-box analyses | [`3-design/M3-WB-201-update-worker-profile.md`](3-design/M3-WB-201-update-worker-profile.md), [`3-design/M7-WB-202-apply-for-job.md`](3-design/M7-WB-202-apply-for-job.md) |
| Test execution logs | [`4-runs/`](4-runs/) (one `RUN-` file per session), evidence in [`evidence/`](evidence/) |
| Incident reports | [`5-defects/`](5-defects/) (one `DEF-` file per defect) |
| Test status report and requirements-to-test traceability matrix | [`6-reports/status.md`](6-reports/status.md) (generated) |
| Test report (consolidated, including the test completion report and quality evaluation) | [`6-reports/Kaamzone_Test_Report.pdf`](6-reports/Kaamzone_Test_Report.pdf) |
| Open SRS questions | [`0-basis/srs-questions.md`](0-basis/srs-questions.md) |
| Test process manual | [`PROCESS.md`](PROCESS.md) |

## Repository structure

```
.                      Kaamzone application (app/, components/, lib/, prisma/, docs/ with the SRS)
testing/
  0-basis/             requirements.md (149 IDs), srs-questions.md, approved proposal
  1-plan/              test-plan.md
  2-static/            static review findings (SR-) per area, lint runs
  3-design/            one design file per module (test conditions + one table per technique), WB analyses
  4-runs/              execution logs RUN-<id>-<date>.md
  5-defects/           incident reports DEF-<id>-<slug>.md
  6-reports/           Kaamzone_Test_Report.pdf, report/ (chapter sources), status.md (generated)
  env/                 docker-compose, DB init, account seeding, setup README
  evidence/            tool output, coverage summaries, screenshots, JMeter results
  templates/           templates for designs, runs, defects, reviews, white-box, closure
  tests/               unit/, integration/ (Vitest), e2e/ (Selenium + pytest), perf/ (JMeter)
  tools/               stlc.mjs (checker and report), build-report.mjs (PDF report)
  test-specification.md, test-data-environment.md
```

---

## Workflow

Our whole test process lives in this folder as Markdown, versioned with Git, and no external tool is needed. The full rules are in **[PROCESS.md](PROCESS.md)**.

### The loop

```
0-basis  →  1-plan  →  2-static  →  3-design  →  4-runs  →  5-defects  →  6-reports
 (SRS)     (plan)     (reviews)    (test cases)  (results)  (bugs)        (status, completion)
```

1. **Design:** copy `templates/test-design.md` into `3-design/`, then write the test cases (`TC-M1-01` …), each traced to a requirement, one table per technique.
2. **Run:** copy `templates/run.md` into `4-runs/RUN-xxx-date.md` (use your ID range) and record one row per case: `pass`, `fail`, `blocked`, `not-executed` …
3. **Defects:** every `fail` names a `DEF-xxx`. If the defect is new, copy `templates/defect.md` into `5-defects/`. We **detect and report** defects; we don't fix them.
4. **Check and report:** `node testing/tools/stlc.mjs report` validates everything and regenerates `6-reports/status.md` (coverage, pass rate, defects, traceability).
5. **Commit.**

### Commands

```bash
node testing/tools/stlc.mjs check     # validate all testing files (run before every commit)
node testing/tools/stlc.mjs report    # regenerate testing/6-reports/status.md
npm run lint                          # static analysis
(cd testing && npm run coverage)      # unit + integration tests with V8 coverage
testing/.venv/bin/pytest testing/tests/e2e   # Selenium system tests (app must be running)
node testing/tools/build-report.mjs   # rebuild the final PDF report
```

### ID ranges

Numbered IDs (`DEF-`, `RUN-`, `SR-`, `WB-`) use ranges, so that branches merge without collisions: Peer A 100–199, Peer B 200–299, per-module test runs 300 and up. Test case IDs (`TC-<module>-<nn>`) need no range, because each module file has one owner.

