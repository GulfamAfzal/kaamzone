# DEF-305 · `prisma migrate deploy` fails on Linux MariaDB: migrations mix `Job` and `job` table names

- id: DEF-305
- severity: S2
- priority: P1
- status: Reported
- module: NFR
- found-by: SR-312
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. On Linux, start MariaDB with its default settings (`lower_case_table_names=0`) and an empty database.
2. Follow the README: `npm install`, create `.env` with `DATABASE_URL`, run `npx prisma migrate deploy`.

## Expected result
NFR-14: "Portability: The system shall install and run on Linux with Node.js 20+ by following the README steps."

## Actual result
Code review of the migrations: `prisma/migrations/20260221185519_init_database/migration.sql:30` creates table `` `Job` ``, while `20260222075251_add_job_description/migration.sql:8`, `20260224180903_refine_review_and_job_logic/migration.sql:13` and `20260228185845_add_structured_profiles/migration.sql:25` run `ALTER TABLE` on `` `job` `` (lower case). On Linux, MariaDB table names are case-sensitive by default. During environment setup on 2026-12-27 (`testing/env/README.md`, Workarounds) the deploy stopped with "Table 'kaamzone_dev.job' doesn't exist". Not yet re-run as a recorded test run.

## Evidence
Migration file lines above; `testing/env/README.md`, Workarounds table, first row (workaround in use: `--lower-case-table-names=1`).

## Hypothesis (unconfirmed)
The later migrations were generated on Windows, where MySQL stores table names in lower case, so `prisma migrate dev` diffed against `job`.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found by static review SR-312 (environment observation) |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed in the four migration files and the env README. S2 kept: the README steps cannot install on default Linux MariaDB; the only workaround changes the DB server setting. |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by execution in RUN-201: a fresh install on MariaDB with default settings stops at migration 2 with error 1146 |
