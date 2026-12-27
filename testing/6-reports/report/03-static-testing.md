# 3 Static Testing

## 3.1 Approach

The work products were reviewed without executing the application, using a checklist-based review (`testing/templates/review-checklist.md`) and the tool-supported analysis available in the project.

Table: Work products reviewed

| Work product | What was checked |
|---|---|
| SRS v1.1 | Testability of each requirement, measurable criteria, contradictions, missing error messages |
| Database schema and migrations | Unique constraints against the business rules, table naming across migrations |
| Source code (server actions, validation schemas, pages, components, configuration) | Every SRS limit enforced on the server, role checks on every action, validation before side effects, error handling, personal data in logs, hard-coded paths |
| Setup documentation and scripts | README steps, smoke test, package configuration |
| Automated analysis | `npm run lint` (ESLint) and `npx prisma validate` |

The review was divided into four areas, each covering the requirements of its modules: authentication and administration (M1, M2, M11), profiles (M3, M4), jobs (M5, M6, M10) and applications (M7, M8, M9, M12).

## 3.2 Results

Table: Static review findings by area

| Area | Modules | Findings | Raised as defects |
|---|---|---|---|
| Authentication and administration | M1, M2, M11 | 16 | 8 |
| Profiles | M3, M4 | 11 | 4 |
| Jobs | M5, M6, M10 | 16 | 8 |
| Applications | M7, M8, M9, M12 | 16 | 7 |
| **Total** | | **59** | **27 findings → 26 defect reports** |

ESLint reported 0 problems and the Prisma schema validated successfully. The most frequent finding type was an input whose valid range, format or error message is not fully stated or enforced (9 findings).

Static review was effective: 26 of the 31 defect reports in this project originated from it, and execution later confirmed 15 of them. Findings that did not contradict a requirement were recorded as risks or as questions about the SRS; 31 such questions were raised and recorded in the repository.

Examples of significant static findings:

- **DEF-305** — migrations mix the table names `Job` and `job`; installation fails on Linux, where table names are case-sensitive.
- **DEF-300** — the route configuration excludes `/login` and `/register`, so a signed-in user is never redirected away from them.
- **DEF-500** — the start date is checked only against the pattern `YYYY-MM-DD`, so impossible dates such as 2026-02-30 are accepted and stored as another date.
- **DEF-605** — the assistant's rate limit for signed-out users is keyed on the client-controlled `X-Forwarded-For` header.
