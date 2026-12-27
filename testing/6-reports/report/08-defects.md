# 8 Defect Management

## 8.1 Process

Every failure and every static finding that contradicts a requirement was recorded as an individual incident report with a unique ID, summary, steps to reproduce, expected result (quoting the requirement), actual result, severity, priority, status, evidence and history. Observations and hypotheses about causes are kept in separate sections. Each report was reviewed by the team member who did not write it before its status was set to Reported. The reports are kept in the repository (`testing/5-defects/`).

Table: Severity and priority scales

| Severity | Meaning | Priority | Meaning |
|---|---|---|---|
| S1 | Security or personal-data exposure, data loss, crash of a core flow | P1 | Fix before release |
| S2 | Core feature broken or unusable, no workaround | P2 | Fix soon |
| S3 | Works with a workaround; wrong message or validation | P3 | Fix when convenient |
| S4 | Cosmetic | P4 | Optional |

## 8.2 Summary

30 defects were reported; one further report was closed as a duplicate. No defect was fixed during this cycle, so all 30 remain open with the status Reported.

Table: Defects by severity and priority

{{table:defects-severity}}

By module: M5 Jobs 7, M3/M4 Profiles 5, M7 Applications 4, M2 Access control 3, M1 Authentication 2, M11 Administration 2, M6 Browsing 1, M12 Assistant 1, and installation and repository 5. By origin: 26 reports came from static review and 5 from test execution; 15 of the static findings were later confirmed by execution.

## 8.3 Critical and major defects

**DEF-201 (S1, P1) — CNIC identity images remain accessible in the repository history.** NFR-06 requires that CNIC images are never reachable through a public URL. The running application protects them correctly, but images committed before the upload folder was excluded from version control are still present in the repository history. Reproduction details were shared with the developer rather than published.

**DEF-305 (S2, P1) — Installation fails on Linux.** The first migration creates the table `Job`, but later migrations alter `job`. MariaDB on Linux treats table names as case-sensitive, so `npx prisma migrate deploy` stops at migration 2 with error 1146 (NFR-14). Testing used the server option `--lower-case-table-names=1` as a workaround.

**DEF-202 (S2, P2) — Twenty simultaneous sign-ins block the server for about 10 seconds.** Every sign-in succeeds but takes 10–11 s, and all other pages slow down by the same amount during the burst.

## 8.4 Other notable defects

- **DEF-300** — a signed-in user who opens `/login` or `/register` is not redirected to the dashboard (FR-15).
- **DEF-402** — when one CNIC image fails to save, the other image stays on disk (FR-20).
- **DEF-450** — a duplicate CNIC is reported next to the mobile-number field, because the database driver no longer supplies the field name the code expects.
- **DEF-500** — impossible start dates such as 2026-02-30 are accepted and stored as a different date (VR-39).
- **DEF-506** — a worker can still withdraw an application after the job is completed (FR-70, BR-12).
- **DEF-600** — "Application submitted successfully!" is never shown after a successful application (UC-08).
- **DEF-605** — the assistant's rate limit can be bypassed by signed-out users (FR-59).

The complete defect register is given in Appendix B.

## 8.5 Retesting and regression

No fixes became available during the test cycle, so retesting did not apply. The automated unit, integration, Selenium and JMeter suites are kept in the repository as a regression suite: re-running them against a corrected build retests every failed case together with the rest of its module.
