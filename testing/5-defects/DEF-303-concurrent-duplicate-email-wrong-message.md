# DEF-303 · Concurrent registration with the same e-mail shows a generic error instead of "Email already in use."

- id: DEF-303
- severity: S3
- priority: P3
- status: Reported
- module: M1
- found-by: SR-303
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. Call the register server action twice at the same time (e.g. `Promise.all`) with the same new e-mail, a valid password and role WORKER.
2. Read both responses and count User rows with that e-mail.

(Planned confirmation: TC-M1-26.)

## Expected result
FR-03: "The system shall reject a registration whose e-mail is already registered with the message "Email already in use.""

## Actual result
Found by code review, not yet confirmed by execution. `registerUser` checks for an existing user (`lib/actions/auth-actions.js:77-78`) and then creates one (`:82-88`) without a transaction or handling of the unique-key error. When the second request passes the check before the first commits, its `create` fails on `email @unique` (`prisma/schema.prisma:45`) and the bare `catch` (`auth-actions.js:91-92`) returns "Account could not be created. Please try again." The database still holds only one account (no data damage).

## Evidence
lib/actions/auth-actions.js:76-93; prisma/schema.prisma:45.

## Hypothesis (unconfirmed)
Mapping Prisma error code P2002 in the catch to "Email already in use." would match FR-03; not verified.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found by static review SR-303 |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by reading auth-actions.js:77-92 (check-then-create, bare catch). S3 kept (wrong message, no data damage). |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-102 |
