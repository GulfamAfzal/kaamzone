# DEF-306 · `npm run test:smoke` reads DATABASE_URL from `.env.local`, but the README creates `.env`

- id: DEF-306
- severity: S3
- priority: P3
- status: Reported
- module: NFR
- found-by: SR-313
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. Follow the README setup on Linux, which creates `.env` (README.md:35).
2. Without exporting DATABASE_URL in the shell, run `npm run test:smoke` (README.md:46).

## Expected result
NFR-14: "Portability: The system shall install and run on Linux with Node.js 20+ by following the README steps."

## Actual result
Code review: `scripts/smoke-test.mjs:5-9` reads `../.env.local` with `readFileSync` when `process.env.DATABASE_URL` is unset; `package.json:10` runs the script with plain `node` (no `--env-file`). Following the README there is no `.env.local`, so by reading `readFileSync` throws ENOENT. Recorded during environment setup (`testing/env/README.md`, Workarounds, second row: run `node --env-file=.env scripts/smoke-test.mjs` instead). Not yet re-run as a recorded test run.

## Evidence
scripts/smoke-test.mjs:5-9; package.json:10; README.md:35, 46.

## Hypothesis (unconfirmed)
The script predates the switch from `.env.local` to `.env`.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found by static review SR-313 (environment observation) |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by reading smoke-test.mjs:5-9, package.json:10, README.md:35, 46. S3 kept (workaround: export DATABASE_URL). Separate root cause from DEF-305 and DEF-307. |
