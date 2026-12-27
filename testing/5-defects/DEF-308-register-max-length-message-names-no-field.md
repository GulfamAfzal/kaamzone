# DEF-308 · Registration with a 255-character e-mail or a 73-character password shows a message that names neither the field nor the rule

- id: DEF-308
- severity: S3
- priority: P3
- status: Reported
- module: M1
- found-by: TC-M1-07, TC-M1-13
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. Call `registerUser(undefined, formData)` (lib/actions/auth-actions.js) with role `WORKER`, password and confirmation `Worker123`, and an e-mail of 255 characters (64-character local part, `@`, domain labels to a total of 255).
2. Call it again with a valid e-mail, role `WORKER` and password and confirmation `Aa1` + 70 × `x` (73 characters).
(Unit level, database mocked: `testing/tests/unit/register-validation.test.js`.)

## Expected result
FR-02: "The system shall reject a registration that breaks any rule VR-01 to VR-04 and show the first error message." VR-01 caps the e-mail at 254 characters, VR-02 the password at 72; NFR-09: "Every rejected form submission shall show a specific message that names the problem". TC-M1-07 expects an error naming the e-mail, TC-M1-13 an error naming the password length.

## Actual result
Both registrations are rejected and no account is created, but the messages name no field:

- TC-M1-07: `"Too big: expected string to have <=254 characters"`
- TC-M1-13: `"Too big: expected string to have <=72 characters"`

Vitest: `AssertionError: expected 'Too big: expected string to have <=254 characters' to match /e-?mail/i` and `expected 'Too big: expected string to have <=72 characters' to match /password.*(\d+|length|characters)/i`.

The other limits in the same schema do name their field (e.g. 7-character password: "Password must be at least 8 characters").

## Evidence
evidence/RUN-301-vitest.png; lib/actions/auth-actions.js:11-12 (`.max(254)` and `.max(72)` without a message).

## Hypothesis (unconfirmed)
The two `.max()` calls were written without a custom message, so Zod 4's default English text is returned as the first error.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found in RUN-301 (TC-M1-07, TC-M1-13) |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed in code: the max limit has no custom message (see Evidence); severity S3 kept (wrong message, NFR-09) |
