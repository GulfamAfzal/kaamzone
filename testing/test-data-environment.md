# Test data and test environment · Kaamzone

ISO/IEC/IEEE 29119-3 §7.5 Test Data Requirements, §7.6 Test Environment Requirements, §7.7 Test Data Readiness Report and §7.8 Test Environment Readiness Report, combined into one document (CSC-422 CCP Task 5c).

- document id: KZ-TDE-001
- version: 1.0, 2026-12-27
- system under test: Kaamzone `main` @ `cf034ab`
- authored-by: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- related: [Test plan](1-plan/test-plan.md) · [Test specification](test-specification.md) · [Setup steps](env/README.md)

## 1. Test data requirements

All data is synthetic. No real person, CNIC, phone number or bank account is used (§4).

### 1.1 Accounts
| Role | E-mail | Created by | Used for |
|---|---|---|---|
| WORKER | worker@test.kaamzone.local | `testing/env/seed-accounts.mjs` (bcrypt cost 12) | M2, M3, M6–M10, UC-02, UC-03, UC-08, UC-10, UC-15 |
| JOB_PROVIDER | employer@test.kaamzone.local | same | M4, M5, M7, UC-04, UC-05, UC-06, UC-09 |
| ADMIN | admin@test.kaamzone.local | same; role set in the database as SRS §2.6 requires | M11, UC-12, UC-14, FR-12, FR-13 |
| Throw-away accounts | unique e-mails such as `u-<uuid>@test.local` | the tests themselves | registration (M1), uniqueness, suspension |

The passwords are in `env/README.md`. They are local test values that follow VR-02 and are not secrets.

### 1.2 Profiles
- Worker and employer profiles are created by the test that needs them, through the form or the server action. Each profile gets a fake 13-digit CNIC (e.g. `3520212345671`), a fake mobile in `03XXXXXXXXX` format (e.g. `03001112233`) and a location from the app's province, district and tehsil list.
- Verification states (PENDING, VERIFIED, REJECTED) are set through the admin actions (M11) or directly in the per-tester database for setup only. When a case's precondition says "verified worker", the run notes record how that state was reached.

### 1.3 Jobs and applications
- Jobs are posted by the employer account with values inside VR-30 to VR-39, for example title "Fix kitchen tap", category from the nine values, salary 1500 PKR/day, 3 days. Status-transition cases (BR-10) create one job per starting state: OPEN, IN_PROGRESS, CLOSED, COMPLETED.
- Applications are created by the worker for those jobs (PENDING, ACCEPTED, REJECTED, WITHDRAWN) to cover the ST tables of M7.

### 1.4 CNIC images and boundary data
| Data | Values | Requirement |
|---|---|---|
| Valid images | small JPEG, PNG and WebP files with correct magic bytes | FR-19, VR-15, VR-25 |
| Size boundaries | 5,242,879 / 5,242,880 / 5,242,881 bytes (5 MB = 5,242,880, Q-06); a pair over 12 MB in total (DEF-403) | FR-19 |
| Fake files | a `.jpg` name with PDF or text content; zero-byte file; wrong MIME type | FR-19, EG |
| Text boundaries | strings of min−1, min, min+1, max−1, max and max+1 characters for each VR length rule (e.g. job title 4/5/6/79/80/81, description 19/20/1000/1001, reject reason 300/301) | VR-01 to VR-41 |
| Number boundaries | work hours 0/1/24/25, total days 0/1/365/366, salary 499/500/100000/100001, start time 00:00/23:59/24:00 | VR-33 to VR-36 |
| Dates | today, yesterday, impossible dates 2026-02-30 and 2026-13-01 | VR-39, DEF-500, DEF-501 |
| Other EG data | spaces only, unicode (Urdu text), 255-character e-mail, 73-character password, LIKE wildcards `%` and `_` | EG cases |

Test images are generated at run time by the tests (`tests/unit/uploads.test.js` builds buffers with the right magic bytes and sizes), so no image file with personal data is stored in the repository.

### 1.5 Injection and script payloads (NFR-07)
| Payload | Where it is used |
|---|---|
| `' OR 1=1 --@x` | e-mail on registration (TC-M1-47) |
| `Ali'); DROP TABLE User;--` | worker full name (TC-M3-100) |
| `Fix pipe'); DROP TABLE Job;--` | job title (TC-M5-70) |
| `<script>alert(1)</script>`, `<b>Ali</b>` | worker bio and name, job description, cover note (TC-M3-99, TC-M5-70, TC-M7-100) |
| `%`, `'`, upper-case e-mail | admin user search (TC-M11-09) |
| `' OR 1=1 --`, `<script>alert(1)</script>`, `%` | job keyword and worker name filters (TC-M6-38, TC-M9-17) |

Expected for every payload: the text is stored and shown as literal text, nothing runs in the browser, and no other row or table changes.

### 1.6 Performance data set (NFR-01 to NFR-03)
- 50 OPEN jobs and 50 verified worker profiles in the performance database, as NFR-01 requires ("with 50 records in the database"). Each record has a distinct fake title or name, a fake CNIC and a fake mobile number.
- Peer B creates the data set with a seed script or with JMeter setup requests before measuring, and records the record counts in the performance run file.
- 20 concurrent virtual users browse `/jobs` for NFR-03. Single-user submits of an application and a job post for NFR-02.

## 2. Test environment requirements

### 2.1 Hardware and operating system
One developer laptop: Ubuntu 26.04.1 LTS (Linux kernel 7.0), x86-64. Every database, app instance and browser runs locally. The SRS requires Linux (NFR-14).

### 2.2 Software and versions
| Component | Version | Source |
|---|---|---|
| Node.js / npm | 24.13.0 / 11.6.2 (SRS: Node.js 20+) | `node --version` |
| Next.js | 16.1.6 | app `package.json` |
| React / React DOM | 19.2.3 | app `package.json` |
| NextAuth | 5.0.0-beta.30 | app `package.json` |
| Prisma / @prisma/client / @prisma/adapter-mariadb | 7.4.1 | app `package.json`, `npx prisma --version` |
| mariadb (driver) | 3.5.1 | app `package.json` |
| Zod | 4.3.6 | app `package.json` |
| bcryptjs | 3.0.3 | app `package.json` |
| ESLint / eslint-config-next | 9.39.3 / 16.1.6 | app `package.json` |
| MariaDB server | 11.4 (Docker image `mariadb:11.4`; SRS: MariaDB 10.6+) | `testing/env/docker-compose.yml` |
| Docker | 29.9.0 | `docker --version` |
| Vitest / @vitest/coverage-v8 | 5.1.2 / 5.1.2 | `testing/package.json` |
| Python | 3.14.4 (venv `testing/.venv`) | `python3 --version` |
| Selenium / pytest | 4.55.0 / 9.2.0 | `testing/requirements-e2e.txt` |
| Browsers | Google Chrome 159, Mozilla Firefox 158 (geckodriver from snap). Edge is not installed, so NFR-10 on Edge is recorded as not executed | `--version` |
| Apache JMeter | Peer B's installation; the version is recorded in the performance run file | – |
| curl, browser DevTools | system versions | security checks |

### 2.3 Database configuration
- One container `kaamzone-test-db` (`testing/env/docker-compose.yml`), bound to `127.0.0.1:3307` so that it does not clash with any other local MySQL or MariaDB. User `kaamzone` has the rights to create per-tester databases (`env/db-init.sql`).
- **Workaround `--lower-case-table-names=1`.** The migrations mix the table names `Job` and `job`: `init_database` creates `Job`, and three later migrations alter `job`. On Linux, MariaDB table names are case-sensitive by default, so `npx prisma migrate deploy` fails with "Table 'kaamzone_dev.job' doesn't exist". With the setting, table names are case-insensitive (as on Windows, where the migrations were written), so the app can be installed and tested. The defect is still reported as DEF-305 (S2, P1, NFR-14). The workaround was approved by Ahmad Hassan on 2026-12-27 and is recorded in `env/README.md`.
- The smoke test reads `.env.local` (DEF-306), so it is run as `node --env-file=.env scripts/smoke-test.mjs`.

### 2.4 Test databases
| Database | App port | Used by |
|---|---|---|
| `kaamzone_dev` | 3000 | merged work and manual checks |
| `kaamzone_<name>` (e.g. `kaamzone_integ`, `kaamzone_sys`, `kaamzone_sec`, `kaamzone_perf`) | 3041 and up | one per test suite or tester, migrated and seeded |

Each test database is created with `CREATE DATABASE`, migrated with `npx prisma migrate deploy` and seeded with `testing/env/seed-accounts.mjs`. Performance tests run with no other test run active.

### 2.5 Configuration files
- `.env`: `DATABASE_URL`, `AUTH_SECRET` and `PORT`. Created from `.env.example` and gitignored.
- `testing/vitest.config.mjs`: Node environment, `@/` alias as in the app, V8 coverage over `lib/`, `app/`, `auth*.js` and `proxy.js`.

## 3. Readiness

### 3.1 Environment readiness
| Check | Command | Result (2026-12-27) | Evidence |
|---|---|---|---|
| Database container healthy | `docker ps` | `kaamzone-test-db` up on 127.0.0.1:3307 | this check |
| Migrations applied | `npx prisma migrate status` | "Database schema is up to date!" (10 migrations), with the workaround | this check (`wt/docs`, database `kaamzone_docs`) |
| Schema valid | `npx prisma validate` | "The schema at prisma/schema.prisma is valid" | this check; `env/README.md` baseline |
| Lint clean (NFR-13) | `npm run lint` | 0 errors, 0 warnings | this check; `env/README.md` baseline |
| Test accounts exist | `node --env-file=.env testing/env/seed-accounts.mjs` | 3 accounts created or reset | run before each test cycle |
| Unit test tooling works | `cd testing && npm run test:unit` | runs; results in RUN-301, 401, 450, 501, 601, 650 | `evidence/RUN-*-vitest.png` |
| Smoke test | `node --env-file=.env scripts/smoke-test.mjs` | run during setup (only with `--env-file`, DEF-306); no output was saved. Record it in the entry check of the first integration or system run | open item |
| Selenium venv | `testing/.venv/bin/pip list` | selenium 4.55.0, pytest 9.2.0 installed | this check |

### 3.2 Data readiness
| Data | Status |
|---|---|
| Base accounts (§1.1) | Ready: seeded in every test database |
| Profiles, jobs, applications (§1.2, §1.3) | Created per test at run time; not pre-loaded |
| Boundary and payload data (§1.4, §1.5) | Defined in the case rows of the design files; generated by the tests |
| 50-record performance set (§1.6) | Peer B prepares it before the JMeter run and records it in that run |

## 4. Data-handling rules
- Fake data only: CNICs, mobile numbers, names, bank and wallet numbers are invented (e.g. `3520212345671`, `03001112233`). No real identity document is ever uploaded.
- Secrets stay out of the repository. `.env` and `.env.local` are in `.gitignore` (NFR-08). Testing files never contain database passwords or `AUTH_SECRET`. The local Docker passwords in `docker-compose.yml` protect only a throw-away local test database.
- Uploaded CNIC images go to the app's private upload folder `secure_uploads/`, which is gitignored (commit "stop tracking CNIC uploads"). They are not committed as evidence. Screenshots must not show a CNIC image.
- Tests clean up the rows they create, or the run notes say what was left. Per-tester databases are dropped after the test cycle.

## Change log
| Date | Change | Why |
|---|---|---|
| 2026-12-27 | v1.0 created | CCP Task 5c |
