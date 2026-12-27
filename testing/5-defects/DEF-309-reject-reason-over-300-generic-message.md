# DEF-309 · Rejecting a profile with a 301-character reason returns the generic "Invalid request." instead of naming the length limit

- id: DEF-309
- severity: S3
- priority: P3
- status: Reported
- module: M11
- found-by: TC-M11-27
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. With an Administrator session, call `reviewVerification(undefined, formData)` (lib/actions/admin-actions.js) with kind `worker`, a profile id, decision `reject` and a reason of 301 characters (`r` × 301), without the UI.
(Unit level, auth and database mocked: `testing/tests/unit/verify-schema.test.js`.)

## Expected result
FR-64: a rejection needs "a reason of 5 to 300 characters". NFR-09: "Every rejected form submission shall show a specific message that names the problem". TC-M11-27: refused with a message that names the problem; profile unchanged.

## Actual result
The request is refused and no profile update is made, but the message is `"Invalid request."`.

Vitest: `AssertionError: expected 'Invalid request.' to match /reason/i`.

For comparison, a 4-character reason (TC-M11-22) gets "Write a short reason (at least 5 characters) so the user knows what to fix."

## Evidence
evidence/RUN-301-vitest.png; lib/actions/admin-actions.js:30 (`reason: z.string().trim().max(300).optional()`) and :41 (any schema failure returns "Invalid request."). Static finding SR-308 in 2-static/review-auth-admin.md. The UI caps the field at 300 (components/VerificationReview.js:13), so only a request sent without the UI reaches this.

## Hypothesis (unconfirmed)
The upper bound is checked by the schema, whose failure branch has one generic message for every field; the lower bound is checked after parsing with its own message.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found in RUN-301 (TC-M11-27); confirms static finding SR-308 |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed in code: the max limit has no custom message (see Evidence); severity S3 kept (wrong message, NFR-09) |
