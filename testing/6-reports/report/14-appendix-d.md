# Appendix D Test Environment, Data and Procedures

## D.1 Test data

Table: Test data

| Data | Content |
|---|---|
| Base accounts | One Worker, one Employer and one Administrator account per test database (administrator role assigned in the database, SRS §2.6); passwords meet VR-02 |
| Profiles and jobs | Created by each test as needed, with unique fake CNIC and mobile numbers |
| Boundary data | Values at, below and above every limit of VR-01 to VR-41 (e.g. 4/5/80/81-character titles, 499/500/100000/100001 PKR salaries, CNIC images of 5 MB ± 1 byte) |
| Images | Small valid JPEG and PNG files, and files with a false image extension |
| Injection payloads | SQL fragments (`' OR '1'='1`, `"; DROP TABLE User; --`) and script tags (`<script>alert(1)</script>`) |
| Performance data | 50 open jobs, 50 verified workers and 5 employers |

Only fictitious personal data was used. Credentials are kept in environment files that are not committed.

## D.2 Environment readiness

Before execution: the production and development builds started successfully, all nine database migrations were applied (with the case-insensitive table-name setting), the smoke test passed, ESLint reported 0 problems and `npx prisma validate` succeeded.

## D.3 Test procedures

Table: Test procedures

| Procedure | Command or method |
|---|---|
| Static analysis | `npm run lint`; `npx prisma validate` |
| Unit and white-box tests | `cd testing && npx vitest run tests/unit --coverage` |
| Integration tests | `cd testing && npx vitest run tests/integration` (against a migrated test database) |
| System and acceptance tests | Start the application, then `testing/.venv/bin/pytest testing/tests/e2e` |
| Performance (JMeter) | Seed the data set with `testing/tests/perf/jmeter/seed-perf.mjs`, start the production build, then `jmeter -n -t testing/tests/perf/jmeter/<plan>.jmx -l results.jtl -e -o report` |
| Performance (server actions) | `cd testing && npx vitest run --config tests/perf/vitest.perf.config.mjs` |
| Security checks | HTTP requests with curl for each role and route; database queries; payload submission through the user interface |

Each run is recorded with its date, tester, code baseline and one result per test case; evidence (test output, coverage reports, screenshots, JMeter reports) is stored with the run.
