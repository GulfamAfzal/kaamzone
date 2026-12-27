# Test environment

Linux, Node.js 20+, Docker. Everything below is already done on the main checkout; repeat it only on a new machine.

```bash
docker compose -f testing/env/docker-compose.yml up -d      # MariaDB 11.4 on 127.0.0.1:3307
cp .env.example .env    # then set DATABASE_URL to mysql://kaamzone:kaamzone_local@127.0.0.1:3307/kaamzone_dev and AUTH_SECRET
npm install                                                  # app packages (once)
npx prisma migrate deploy && npx prisma generate
node --env-file=.env testing/env/seed-accounts.mjs           # 3 test accounts
(cd testing && npm install)                                  # Vitest + coverage (once)
python3 -m venv testing/.venv && testing/.venv/bin/pip install -r testing/requirements-e2e.txt   # Selenium + pytest
npx next dev                                                 # app on http://localhost:3000
```

## Test accounts (fake data, local only)

| Role | E-mail | Password |
|---|---|---|
| WORKER | worker@test.kaamzone.local | Worker123 |
| JOB_PROVIDER | employer@test.kaamzone.local | Employer123 |
| ADMIN | admin@test.kaamzone.local | Admin1234 |


## Workarounds in use (record these in the first test run's Notes)

| Date | Workaround | Why | Approved by |
|---|---|---|---|
| 2026-12-27 | MariaDB runs with `--lower-case-table-names=1` (case-insensitive table names, as on Windows) | The migrations mix `Job` and `job` (e.g. `20260224180903_refine_review_and_job_logic`), so `prisma migrate deploy` fails on Linux's default setting: "Table 'kaamzone_dev.job' doesn't exist". Likely defect against NFR-14 | Ahmad Hassan |
| 2026-12-27 | Run the smoke test as `node --env-file=.env scripts/smoke-test.mjs` | `npm run test:smoke` reads `DATABASE_URL` from `.env.local`, but the README creates `.env`. Likely defect against NFR-14 | (setup only) |

## Observations for the first static review (not yet logged as findings)

- README setup uses PowerShell (`Copy-Item`), which is unavailable on Linux (NFR-14).
- `prisma.config.ts` imports `dotenv`, which isn't in `package.json`; it works only because another package installs it.
- Baseline on `main` @ `cf034ab`: `npx prisma validate` passes; `npm run lint` passes with 0 errors (after a lint fix in our own `stlc.mjs`).
