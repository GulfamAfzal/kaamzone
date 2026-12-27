# Static review · M3 Worker Profile, M4 Employer Profile

- reviewer: Muhammad Gulfam Afzal
- date: 2026-12-27
- build: cf034ab
- checklist: templates/review-checklist.md
- files read: lib/actions/worker-actions.js, lib/actions/profile-actions.js, lib/validations/worker.js, lib/validations/client.js, lib/validations/shared.js, lib/uploads.js, lib/forms.js, lib/session.js, lib/data/skills.js, lib/data/payment-methods.js, components/forms/WorkerProfileForm.js, components/forms/ClientProfileForm.js, components/LocationSelect.js, app/dashboard/worker/profile/page.js, app/dashboard/worker/page.js, app/dashboard/client/setup/page.js, app/dashboard/client/page.js, app/api/admin/cnic/[kind]/[profileId]/[side]/route.js, prisma/schema.prisma, prisma/migrations/, next.config.mjs, .gitignore

Code reading only; nothing was executed. Every finding that names a defect was found by review and is not yet confirmed by running the app.

## Findings

| ID | Date | Build | Artifact | Location | Finding | Checklist item | Defect |
|---|---|---|---|---|---|---|---|
| SR-401 | 2026-12-27 | cf034ab | lib/validations/shared.js | lib/validations/shared.js:9 | Province, district and tehsil use `z.string().min(1)` without trim, so a value of only spaces passes the server check. VR-13 and VR-24 say "Required". Values are also not checked against the geography list and have no maximum length (only the dropdown limits them). | Every limit in the SRS is enforced on the server | DEF-401 |
| SR-402 | 2026-12-27 | cf034ab | lib/uploads.js | lib/uploads.js:33 | Both CNIC files are written with one `Promise.all`; if one write fails the other file stays on disk, and the callers' catch blocks (worker-actions.js:36, profile-actions.js:45) return without deleting it. FR-20 requires new images to be deleted when the profile cannot be saved. | Validation runs before any side effect / uploads | DEF-402 |
| SR-403 | 2026-12-27 | cf034ab | next.config.mjs | next.config.mjs:5 | Server action body limit is 12 MB and neither form checks file size in the browser. A request with images totalling more than 12 MB is refused by the framework before the action runs, so the FR-19 message "Upload JPG or PNG images up to 5 MB each." cannot be shown for it. | Uploads checked for type and size | DEF-403 |
| SR-404 | 2026-12-27 | cf034ab | lib/actions/profile-actions.js | lib/actions/profile-actions.js:27 | Image checks run only after the field schema passes (line 27 returns first), and every image error is returned under `cnicFront` (lines 39 and 46) even when the back image is the bad one. FR-24 (with VR-25) requires errors next to the fields. Same code in worker-actions.js:21, 30, 37. | Errors handled and shown to the user | DEF-404 |
| SR-405 | 2026-12-27 | cf034ab | lib/actions/worker-actions.js | lib/actions/worker-actions.js:56 | On a unique-constraint error the field is chosen by `String(error.meta?.target).includes('cnic')`, otherwise phoneNumber. With Prisma 7 and the MariaDB driver adapter the shape of `meta` may differ, which would put a duplicate-CNIC error next to the mobile field. A userId conflict (double submit) would also be reported as a duplicate phone. The general message is still shown, so FR-26 / BR-03 hold; field placement to confirm by TC-M3-91, TC-M4-64. Same in profile-actions.js:62. | Errors handled without leaking internals | – |
| SR-406 | 2026-12-27 | cf034ab | prisma/schema.prisma | prisma/schema.prisma:53 | BR-02 (one worker profile or one employer profile) is enforced by the role checks in the actions (worker-actions.js:12, profile-actions.js:14); the schema allows one User to hold both a WorkerProfile and a ClientProfile. No contradiction while roles cannot change. | Unique constraints match the business rules | – |
| SR-407 | 2026-12-27 | cf034ab | docs/Kaamzone_SRS_v1.1.pdf | lib/uploads.js:6 | SRS question: FR-19 and VR-25 say "5 MB" without defining MB. The code uses 5 × 1024 × 1024 bytes. Test design assumes the same; team to confirm. | Every input has its valid range stated | – |
| SR-408 | 2026-12-27 | cf034ab | components/forms/WorkerProfileForm.js | components/forms/WorkerProfileForm.js:37 | The status banner reads the `initial` prop loaded with the page; the action revalidates /dashboard/worker (worker-actions.js:64) but not /dashboard/worker/profile. After an identity change the banner may keep showing "Verified" until reload (FR-76). Unconfirmed; checked by TC-M3-84. | Errors handled and shown to the user | – |
| SR-409 | 2026-12-27 | cf034ab | lib/validations/worker.js | lib/validations/worker.js:10 | Skills array accepts duplicates (e.g. "Plumber,Plumber") and stores them. VR-14 does not forbid it; note only. | Format checks use the right rule | – |
| SR-410 | 2026-12-27 | cf034ab | prisma/schema.prisma | prisma/schema.prisma:97 | WorkerProfile.bio is nullable in the database although VR-17 makes it required; the server schema enforces it, so no contradiction. | Unique constraints match the business rules | – |
| SR-411 | 2026-12-27 | cf034ab | lib/uploads.js | lib/uploads.js:17 | The type check trusts the browser-declared MIME type before the signature check. A real JPEG sent with a different declared type is rejected with the type message; a fake file with a JPG MIME type is caught by the signature check (lines 21 to 23). Behaviour matches FR-19; note only. | Uploads checked for type and size | – |

## Requirement check

Every M3 and M4 row of `0-basis/requirements.md` read against the code.

| Req | Verdict | Evidence |
|---|---|---|
| FR-17 | ok | worker-actions.js:9 upsert; profile/page.js:12 loads saved values into the form |
| FR-18 | ok (fields) | worker.js:5 schema, forms.js fieldErrorsOf, form keeps values (WorkerProfileForm.js:20); see SR-404 for images |
| FR-19 | contradiction | SR-403 (over 12 MB); type, size, signature and create/edit rules otherwise as specified (uploads.js:16, worker-actions.js:30) |
| FR-20 | contradiction | private folder ok (uploads.js:5, .gitignore); cleanup gap SR-402 |
| FR-21 | ok | worker-actions.js:43 |
| FR-22 | ok | dashboard/worker/page.js:20 |
| FR-23 | ok | profile-actions.js upsert; setup/page.js:12 loads values |
| FR-24 | contradiction | SR-404 |
| FR-25 | ok | profile-actions.js:50 and :58 |
| FR-26 | ok (to confirm) | unique indexes in migrations; SR-405 |
| FR-27 | ok | dashboard/client/page.js:12 |
| FR-76 | ok (to confirm) | dashboard/worker/page.js:40, WorkerProfileForm.js:39; SR-408 |
| BR-02 | ok | userId @unique, role checks; SR-406 |
| BR-03 | ok | phoneNumber and cnicNumber @unique per profile table |
| BR-09 | ok | both actions reset isVerified and rejectionReason on identity change |
| VR-10, VR-20 | ok | shared.js:5 |
| VR-11, VR-22 | ok | shared.js:6 |
| VR-12, VR-21 | ok | shared.js:7 |
| VR-13, VR-24 | contradiction | SR-401 |
| VR-14 | ok | worker.js:10, skills.js list equals VR-14 |
| VR-15 | ok | payment-methods.js list equals VR-15 |
| VR-16, VR-23 | ok | shared.js:15 and :18 |
| VR-17 | ok | worker.js:12 |
| VR-25 | contradiction | SR-403, SR-404 |
| UC-03, UC-04 | covered by the rows above | – |
