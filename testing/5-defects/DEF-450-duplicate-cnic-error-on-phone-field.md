# DEF-450 · Duplicate CNIC on the worker profile is reported next to the mobile number field (Prisma 7 P2002 has no meta.target)

- id: DEF-450
- severity: S3
- priority: P3
- status: Reported
- module: M3
- found-by: TC-M3-219
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Unit level (RUN-450): in `testing/tests/unit/wb-201-update-worker-profile.test.js`, sign in as a Worker with an existing profile and submit a valid profile; make `db.workerProfile.upsert` reject with the error shape that `@prisma/client` 7.4.1 builds for a MariaDB duplicate key: `code: 'P2002'`, `meta: { modelName: 'WorkerProfile', driverAdapterError: { cause: { originalCode: '1062', originalMessage: "Duplicate entry '3520212345671' for key 'WorkerProfile_cnicNumber_key'", kind: 'UniqueConstraintViolation', constraint: { index: 'WorkerProfile_cnicNumber_key' } } } }`.
2. Look at `fieldErrors` in the returned state.
3. System level (not yet run): worker B saves a profile with the CNIC already saved by worker A (TC-M3-91).

## Expected result
BR-03: "E-mail addresses, and the mobile and CNIC numbers inside each profile type, must be unique." FR-18: the profile is validated and every error is shown "next to its field". The rejected value is the CNIC, so the error belongs next to the CNIC number field (`fieldErrors.cnicNumber`).

## Actual result
TC-M3-219 failed:

```
AssertionError: expected { phoneNumber: 'Already registered.' } to deeply equal { cnicNumber: 'Already registered.' }
```

The general message "This CNIC or phone number is already used by another worker." is returned, but the field error is on `phoneNumber`, not `cnicNumber`. With the older error shape (`meta.target: 'WorkerProfile_cnicNumber_key'`, TC-M3-217) the field is `cnicNumber`.

## Evidence
evidence/RUN-450-vitest-output.png (TC-M3-219). Code: `lib/actions/worker-actions.js:56` reads `error.meta?.target`. Error shape: `node_modules/@prisma/client/runtime/client.js` (7.4.1) creates the known error with `meta: { driverAdapterError }` (plus `modelName`), and `node_modules/@prisma/adapter-mariadb/dist/index.mjs:156-160` maps errno 1062 to `{ kind: "UniqueConstraintViolation", constraint: { index } }`; neither sets `target`. Static finding SR-405 raised this as "to confirm".

Confirmed against the real test database (MariaDB 11.4, Prisma 7.4.1 adapter) on 2026-12-27: a duplicate `cnicNumber` insert throws `P2002` with `meta = {"modelName":"WorkerProfile","driverAdapterError":{..."constraint":{"index":"WorkerProfile_cnicNumber_key"}}}`; there is no `meta.target`, so `lib/actions/worker-actions.js:56` always picks `phoneNumber`.

## Hypothesis (unconfirmed)
With the Prisma 7 driver adapter every unique violation lands on the `else` side of line 56, so duplicate CNICs are always shown under the mobile field, and a `userId` conflict from a double submit would be too. The same code is in `lib/actions/profile-actions.js:62` (employer profile, FR-26), not tested here. To be confirmed against the real database by TC-M3-91.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in RUN-450 by TC-M3-219 (WB-201 path P19) |
| 2026-12-27 | Reported | Ahmad Hassan | Root cause verified with a real duplicate insert (no meta.target in Prisma 7 adapter errors) |
