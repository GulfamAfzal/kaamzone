# 2 Test Plan

The complete test plan is maintained in the repository (`testing/1-plan/test-plan.md`). This chapter summarises it.

## 2.1 Objectives

- Determine, requirement by requirement, whether Kaamzone meets SRS v1.1.
- Apply static testing, black-box test design (at least three techniques) and white-box testing of two modules with meaningful decision logic.
- Test at unit, integration, system and acceptance level, and evaluate performance and security against measurable criteria.
- Record every result and defect with evidence, and evaluate the overall quality of the system.

## 2.2 Test strategy

Testing follows the ISTQB fundamental test process: test basis, planning, static testing, analysis and design, implementation and execution, defect reporting and completion. The SRS is the only test oracle: expected results are taken from the requirement text, never from the behaviour of the code. Every test case traces to at least one requirement ID.

Table: Test levels and their purpose

| Level | Purpose | Approach and tools |
|---|---|---|
| Unit | Verify each validation rule and each server-action decision in isolation | Vitest; database, session and framework calls replaced by test doubles |
| Integration | Verify that server actions, Prisma and MariaDB work together: constraints, state changes, role checks | Vitest against a dedicated MariaDB test database |
| System | Verify the complete application through its user interface and HTTP interface | Selenium WebDriver with pytest in Chrome; curl |
| Acceptance | Confirm that each main use case can be completed end to end by its actor | Selenium flows for UC-01, UC-02, UC-04, UC-05, UC-07 and UC-08 |
| Non-functional | Measure performance and security against the SRS targets | Apache JMeter, Node.js load script, curl, database queries |

Execution was selected by risk. All unit-level cases were executed; at integration and system level, the cases tracing to High-priority requirements of the four highest-risk modules (M1, M2, M5 and M7) were executed together with one acceptance flow per main use case. The remaining cases are recorded as not executed.

## 2.3 Risks

Table: Main product and project risks

| Risk | Level | Response |
|---|---|---|
| Access control gaps expose other users' data (FR-16, NFR-05) | High | Decision tables of role × route and role × action; security testing on the running system |
| Identity data (CNIC images) leaks (FR-19, FR-20, FR-65, NFR-06) | High | Boundary and error-guessing cases on uploads; HTTP checks for non-administrators |
| Application and job status rules break (BR-04, BR-10, BR-12) | High | State-transition testing; white-box testing of `applyForJob` |
| Validation boundaries are off by one (VR-01 to VR-41) | Medium | Equivalence partitioning and three-value boundary analysis at unit level |
| Performance under load (NFR-01 to NFR-03) | Medium | Load, stress and concurrency tests with JMeter on a production build |
| Limited time for execution | High | Risk-based selection of execution; automated suites so that the remaining cases can be run later |

## 2.4 Test environment and tools

Table: Test environment

| Item | Details |
|---|---|
| Operating systems | Ubuntu 26.04 LTS (functional and security testing); Windows 11 laptop, Intel Core i7-1355U, 8 GB RAM (performance testing) |
| Runtime and database | Node.js 24; MariaDB 11.4 in Docker, started with `--lower-case-table-names=1` (workaround for DEF-305) |
| Test databases | A separate database per test suite, migrated with Prisma and seeded with worker, employer and administrator accounts; a performance data set of 50 open jobs and 50 verified workers |
| Tools | Vitest 5.1 with V8 coverage; Selenium 4.55 with pytest 9.2; Google Chrome 159; Apache JMeter 5.6.3; ESLint 9; Prisma CLI; curl |

## 2.5 Entry and exit criteria

Testing of a module started when the application ran on a migrated test database, the code baseline was frozen at commit `cf034ab`, and the module's test cases had been designed and reviewed.

Table: Exit criteria

| ID | Criterion |
|---|---|
| E1 | Every requirement has at least one test case or measured evidence |
| E2 | All unit-level test cases are executed |
| E3 | All High-priority integration and system cases of M1, M2, M5 and M7 are executed |
| E4 | One acceptance flow is executed for each main use case (UC-01, UC-02, UC-04, UC-05, UC-07, UC-08) |
| E5 | Every remaining test case is recorded as not executed, with the reason |
| E6 | Both white-box functions reach at least 90% branch coverage |
| E7 | Security requirements NFR-04 to NFR-08 are measured |
| E8 | Performance requirements NFR-01 to NFR-03 are measured with JMeter |
| E9 | Every failure is linked to a defect, and every defect is reviewed with severity and priority |

The status of each criterion at the end of testing is given in Chapter 10.

## 2.6 Schedule

Table: Schedule

| Date | Activity |
|---|---|
| 17 Dec 2026 | Test planning |
| 18–26 Dec 2026 | Test basis, environment preparation and review of the SRS |
| 27 Dec 2026 | Static review and test design of all modules; peer review; unit and white-box testing; integration, system and acceptance testing; security and performance testing; reporting |
