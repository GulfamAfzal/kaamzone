# M3 · Worker Profile

- module: M3
- owner: Muhammad Gulfam Afzal
- reviewed-by: Ahmad Hassan, 2026-12-27
- source: lib/actions/worker-actions.js, lib/validations/worker.js, lib/validations/shared.js, lib/uploads.js, lib/data/skills.js, lib/data/payment-methods.js, components/forms/WorkerProfileForm.js, components/LocationSelect.js, app/dashboard/worker/profile/page.js, app/dashboard/worker/page.js, prisma/schema.prisma (WorkerProfile), next.config.mjs
- basis: SRS v1.1 §3 (FR-17 to FR-22, FR-76), §4 (BR-02, BR-03, BR-09), §5 (VR-10 to VR-17), UC-03

A Worker creates and later edits one profile: identity (full name, mobile, CNIC number, front and back CNIC images), location, skills, payout account and bio. One server action (`updateWorkerProfile`) does create and update; it validates with a Zod schema shared in part with M4, then checks and saves the CNIC images in a private folder, then upserts the row. Identity changes send the profile back to pending verification. The SRS gives exact messages only for the two image errors (FR-19); for every other rule the expected result is "rejected, error next to the field, typed values kept" (FR-18), with no fixed wording (Q-09), so field-rule cases check which field carries the error, not its text. Build under design: cf034ab. Static review findings: `2-static/review-profiles.md`.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Full name length 3 to 80 characters | VR-10, FR-18 | BVA |
| Mobile number exactly 11 digits, starts with 03 | VR-11, FR-18 | BVA, EP |
| CNIC number exactly 13 digits, no dashes | VR-12, FR-18 | BVA, EP |
| Province, district and tehsil are required | VR-13, FR-18 | EP, EG |
| At least one skill, only from the fixed list of 13 | VR-14, FR-18 | EP, BVA |
| Payment type from the fixed list of 6 | VR-15, FR-18 | EP |
| Account number 10 to 34; wallet = 11 digits starting 03; bank = letters, digits, spaces, dashes | VR-16, FR-18 | BVA, EP |
| Bio length 20 to 500 characters | VR-17, FR-18 | BVA, EG |
| Every error shown next to its field, typed values kept | FR-18 | EG |
| CNIC images required on create, optional on edit, both-or-none when replacing | FR-19 | DT |
| Image type JPG or PNG, at most 5 MB each, exact message | FR-19 | EP, BVA |
| Image content must have a real JPEG or PNG signature, exact message | FR-19 | EP, EG |
| Images stored privately; new images deleted if save fails; old images deleted after replace | FR-20, NFR-06 | SEC, EG |
| Verification reset on create and on name, CNIC or image change only | FR-21, BR-09 | DT |
| Verification status changes and is shown on profile page and dashboard | FR-76 | ST, EP |
| No profile: worker dashboard redirects to profile page | FR-22 | EP |
| Create and later edit; edit form opens with saved values | FR-17 | UC |
| One worker profile per account; only a signed-in Worker can save it | BR-02, FR-16 | EP, SEC |
| Mobile and CNIC unique among worker profiles | BR-03 | EP, EG |
| Script and SQL payloads stored as text, not run | NFR-07 | SEC |
| Complete worker profile end to end | UC-03 | UC |

## Equivalence partitioning (EP)

Partitions (one representative each; valid classes not listed with a case here are covered by the valid BVA or DT rows):
- Mobile (VR-11): valid `03` + 9 digits (TC-M3-08) · invalid wrong prefix (10) · invalid non-digit (11) · invalid separator (12).
- CNIC (VR-12): valid 13 digits (TC-M3-14) · invalid dashes (16) · invalid letter (17).
- Province, district, tehsil (VR-13): valid non-empty (every valid row) · invalid empty, one case per field (18, 19, 20).
- Skills (VR-14): valid one or more listed skills (23, 24) · invalid unlisted skill (25) · invalid mix of listed and unlisted (26).
- Payment type (VR-15): valid each of the six (28) · invalid unlisted (29) · invalid empty (30).
- Account number (VR-16): valid bank (32 to 35) · invalid bank character (37) · valid wallet (28, 38) · invalid wallet in bank format (41) · invalid wallet prefix (42).
- Image type and content (FR-19): valid real JPG and PNG (58) · invalid type GIF (56) · invalid type PDF (57) · invalid content with an image type (63).
- Verification status shown (FR-76): Pending (81) · Verified (82) · Rejected (83).
- Dashboard access (FR-22): worker without profile (85) · worker with profile (86).
- Account state on save (BR-02): has a profile, so the save updates it (89); no profile is the create case TC-M3-52.
- Uniqueness (BR-03): CNIC used by another worker (91) · mobile used by another worker (92) · values used only by an employer profile (93).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M3-10 | VR-11, FR-18 | EP | Unit | phoneNumber = "04001234567" (11 digits, wrong prefix) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M3-11 | VR-11, FR-18 | EP | Unit | phoneNumber = "0300123456a" (letter) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M3-12 | VR-11, FR-18 | EP | Unit | phoneNumber = "0300-1234567" (dash) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M3-16 | VR-12, FR-18 | EP | Unit | cnicNumber = "35202-1234567-1" (dashes) | Rejected; error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M3-17 | VR-12, FR-18 | EP | Unit | cnicNumber = "352021234567X" (13 chars, one letter) | Rejected; error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M3-18 | VR-13, FR-18 | EP | Unit | province = "" | Rejected; error on province | tests/unit/profile-schemas.test.js |
| TC-M3-19 | VR-13, FR-18 | EP | Unit | district = "" | Rejected; error on district | tests/unit/profile-schemas.test.js |
| TC-M3-20 | VR-13, FR-18 | EP | Unit | tehsil = "" | Rejected; error on tehsil | tests/unit/profile-schemas.test.js |
| TC-M3-24 | VR-14 | EP | Unit | skills = all 13 skills of VR-14 | Accepted; no error on skills | tests/unit/profile-schemas.test.js |
| TC-M3-25 | VR-14, FR-18 | EP | Unit | skills = ["Hacker"] (not on the list) | Rejected; error on skills | tests/unit/profile-schemas.test.js |
| TC-M3-26 | VR-14, FR-18 | EP | Unit | skills = ["Plumber", "Pilot"] (one valid, one not) | Rejected; error on skills | tests/unit/profile-schemas.test.js |
| TC-M3-28 | VR-15, VR-16 | EP | Unit | paymentType = each of JazzCash, EasyPaisa, UPaisa, SadaPay, NayaPay (accountNumber "03001234567") and Bank (accountNumber "PK36SCBL0000001123456702") | Accepted for all six; no error on paymentType or accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-29 | VR-15, FR-18 | EP | Unit | paymentType = "PayPal" | Rejected; error on paymentType | tests/unit/profile-schemas.test.js |
| TC-M3-30 | VR-15, FR-18 | EP | Unit | paymentType = "" | Rejected; error on paymentType | tests/unit/profile-schemas.test.js |
| TC-M3-37 | VR-16, FR-18 | EP | Unit | Bank, accountNumber = "PK36SCBL#0000011234" (contains #) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-41 | VR-16, FR-18 | EP | Unit | EasyPaisa, accountNumber = "PK36SCBL0000001123456702" (bank format for a wallet) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-42 | VR-16, FR-18 | EP | Unit | NayaPay, accountNumber = "05001234567" (11 digits, wrong prefix) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-56 | FR-19 | EP | Unit | Front = GIF image (type image/gif, 10 KB), back = valid PNG | Rejected: "Upload JPG or PNG images up to 5 MB each." | tests/unit/uploads.test.js |
| TC-M3-57 | FR-19 | EP | Unit | Front = PDF file (application/pdf, 50 KB), back = valid PNG | Rejected: "Upload JPG or PNG images up to 5 MB each." | tests/unit/uploads.test.js |
| TC-M3-58 | FR-19 | EP | Unit | Front = real JPG, back = real PNG, both 200 KB | Accepted; no image message | tests/unit/uploads.test.js |
| TC-M3-63 | FR-19 | EP | Unit | Front = text file renamed cnic.jpg (type image/jpeg) | Rejected: "The file is not a real JPG or PNG image." | tests/unit/uploads.test.js |
| TC-M3-81 | FR-76 | EP | System | Pending profile; open /dashboard/worker and /dashboard/worker/profile | Both pages show "Pending review" | tests/e2e/test_worker_profile.py |
| TC-M3-82 | FR-76 | EP | System | Verified profile; open both pages | Both pages show "Verified" | tests/e2e/test_worker_profile.py |
| TC-M3-83 | FR-76 | EP | System | Rejected profile with reason "CNIC photo is blurred"; open both pages | Both pages show "Rejected" with the reason "CNIC photo is blurred" | tests/e2e/test_worker_profile.py |
| TC-M3-85 | FR-22 | EP | System | Worker account without profile opens /dashboard/worker | Redirected to the profile page /dashboard/worker/profile | tests/e2e/test_worker_profile.py |
| TC-M3-86 | FR-22 | EP | System | Worker account with profile opens /dashboard/worker | Worker dashboard shown, no redirect | tests/e2e/test_worker_profile.py |
| TC-M3-89 | BR-02, FR-17 | EP | Integration | Same worker saves the profile twice with different bio | Still exactly one WorkerProfile row for the user, holding the second bio | tests/integration/worker-profile-action.test.js |
| TC-M3-91 | BR-03, FR-18 | EP | Integration | Worker B saves CNIC already saved by worker A | Not saved; an error is shown next to the CNIC field (wording pending Q-09) | tests/integration/worker-profile-action.test.js |
| TC-M3-92 | BR-03, FR-18 | EP | Integration | Worker B saves mobile number already saved by worker A | Not saved; an error is shown next to the mobile field (wording pending Q-09) | tests/integration/worker-profile-action.test.js |
| TC-M3-93 | BR-03 | EP | Integration | Worker saves a CNIC and mobile already used by an employer profile (other profile type) | Saved (BR-03: unique "inside each profile type") | tests/integration/worker-profile-action.test.js |

## Boundary value analysis (BVA)

Ranges:
- Full name (VR-10): 3 to 80 characters → 2, 3, 4, 79, 80, 81.
- Mobile (VR-11): exactly 11 digits → 10, 11, 12.
- CNIC (VR-12): exactly 13 digits → 12, 13, 14.
- Skills count (VR-14): at least 1 → 0, 1, 2. The SRS gives no upper bound (the list has 13; all 13 is EP TC-M3-24).
- Bank account (VR-16): 10 to 34 characters → 9, 10, 11, 33, 34, 35.
- Wallet account (VR-16): exactly 11 digits → 10, 11, 12.
- Bio (VR-17): 20 to 500 characters → 19, 20, 21, 499, 500, 501 (no surrounding spaces; spaces are EG TC-M3-101, pending Q-07).
- Image size (FR-19): at most 5 MB, taken as 5,242,880 bytes pending Q-06 → 5 MB − 1 byte, 5 MB, 5 MB + 1 byte. No lower bound in the SRS (an empty file counts as no file).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M3-01 | VR-10, FR-18 | BVA | Unit | fullName = "Al" (2 chars), all other fields valid | Rejected; error on fullName | tests/unit/profile-schemas.test.js |
| TC-M3-02 | VR-10 | BVA | Unit | fullName = "Ali" (3 chars) | Accepted; no error on fullName | tests/unit/profile-schemas.test.js |
| TC-M3-03 | VR-10 | BVA | Unit | fullName = 4 chars | Accepted; no error on fullName | tests/unit/profile-schemas.test.js |
| TC-M3-04 | VR-10 | BVA | Unit | fullName = 79 chars | Accepted; no error on fullName | tests/unit/profile-schemas.test.js |
| TC-M3-05 | VR-10 | BVA | Unit | fullName = 80 chars | Accepted; no error on fullName | tests/unit/profile-schemas.test.js |
| TC-M3-06 | VR-10, FR-18 | BVA | Unit | fullName = 81 chars (sent without the form's maxLength) | Rejected; error on fullName | tests/unit/profile-schemas.test.js |
| TC-M3-07 | VR-11, FR-18 | BVA | Unit | phoneNumber = "0300123456" (10 digits) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M3-08 | VR-11 | BVA | Unit | phoneNumber = "03001234567" (11 digits) | Accepted; no error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M3-09 | VR-11, FR-18 | BVA | Unit | phoneNumber = "030012345678" (12 digits) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M3-13 | VR-12, FR-18 | BVA | Unit | cnicNumber = 12 digits | Rejected; error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M3-14 | VR-12 | BVA | Unit | cnicNumber = "3520212345671" (13 digits) | Accepted; no error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M3-15 | VR-12, FR-18 | BVA | Unit | cnicNumber = 14 digits | Rejected; error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M3-22 | VR-14, FR-18 | BVA | Unit | skills = [] (none selected) | Rejected; error on skills | tests/unit/profile-schemas.test.js |
| TC-M3-23 | VR-14 | BVA | Unit | skills = ["Plumber"] (exactly one) | Accepted; no error on skills | tests/unit/profile-schemas.test.js |
| TC-M3-102 | VR-14 | BVA | Unit | skills = ["Plumber", "Electrician"] (two) | Accepted; no error on skills | tests/unit/profile-schemas.test.js |
| TC-M3-31 | VR-16, FR-18 | BVA | Unit | paymentType Bank, accountNumber = 9 chars "123456789" | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-32 | VR-16 | BVA | Unit | Bank, accountNumber = 10 chars "1234567890" | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-33 | VR-16 | BVA | Unit | Bank, accountNumber = 11 chars | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-34 | VR-16 | BVA | Unit | Bank, accountNumber = 33 chars (letters, digits, spaces, dashes) | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-35 | VR-16 | BVA | Unit | Bank, accountNumber = 34 chars | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-36 | VR-16, FR-18 | BVA | Unit | Bank, accountNumber = 35 chars | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-38 | VR-16 | BVA | Unit | JazzCash, accountNumber = "03001234567" (11 digits) | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-39 | VR-16, FR-18 | BVA | Unit | JazzCash, accountNumber = "0300123456" (10 digits) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-40 | VR-16, FR-18 | BVA | Unit | JazzCash, accountNumber = "030012345678" (12 digits) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M3-43 | VR-17, FR-18 | BVA | Unit | bio = 19 chars | Rejected; error on bio | tests/unit/profile-schemas.test.js |
| TC-M3-44 | VR-17 | BVA | Unit | bio = 20 chars | Accepted; no error on bio | tests/unit/profile-schemas.test.js |
| TC-M3-45 | VR-17 | BVA | Unit | bio = 21 chars | Accepted; no error on bio | tests/unit/profile-schemas.test.js |
| TC-M3-46 | VR-17 | BVA | Unit | bio = 499 chars | Accepted; no error on bio | tests/unit/profile-schemas.test.js |
| TC-M3-47 | VR-17 | BVA | Unit | bio = 500 chars | Accepted; no error on bio | tests/unit/profile-schemas.test.js |
| TC-M3-48 | VR-17, FR-18 | BVA | Unit | bio = 501 chars (sent without the form's maxLength) | Rejected; error on bio | tests/unit/profile-schemas.test.js |
| TC-M3-59 | FR-19 | BVA | Unit | Front = real PNG of 5 MB minus 1 byte | Accepted (pending Q-06: 5 MB taken as 5,242,880 bytes) | tests/unit/uploads.test.js |
| TC-M3-60 | FR-19 | BVA | Unit | Front = real PNG of exactly 5 MB | Accepted ("at most 5 MB"; pending Q-06) | tests/unit/uploads.test.js |
| TC-M3-61 | FR-19 | BVA | Unit | Front = real PNG of 5 MB plus 1 byte | Rejected: "Upload JPG or PNG images up to 5 MB each." (pending Q-06) | tests/unit/uploads.test.js |

## Decision table (DT)

### FR-19: CNIC images on create vs edit

| Rule | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Profile already exists | N | N | N | Y | Y | Y |
| Images uploaded | none | one side | both | none | one side | both |
| Action | reject (required) | reject (both) | check images, save | save, keep old images | reject (both) | check images, save, delete old |
| Case | TC-M3-50 | TC-M3-51 | TC-M3-52 | TC-M3-53 | TC-M3-54 | TC-M3-55 |

The 2³ table (exists × front × back) has 8 columns; "front only" and "back only" give the same action, so they are merged into "one side" (TC-M3-51 uses front only, TC-M3-54 back only). For C3 and C6 each image is then checked by a second table; its rules are single-input checks, so their cases sit in the EP, BVA and EG sections:

| Image check | I1 | I2 | I3 | I4 |
|---|---|---|---|---|
| Declared type JPG or PNG | N | Y | Y | Y |
| Size at most 5 MB | – | N | Y | Y |
| Real JPEG or PNG signature | – | – | N | Y |
| Result | "Upload JPG or PNG images up to 5 MB each." | "Upload JPG or PNG images up to 5 MB each." | "The file is not a real JPG or PNG image." | accepted |
| Cases | TC-M3-56, 57 (EP) | TC-M3-61 (BVA), 62 (EG) | TC-M3-63 (EP), 64, 65 (EG) | TC-M3-58 (EP), 59, 60 (BVA) |

### FR-21 / BR-09: what resets verification

| Rule | R1 | R2 | R3 | R4 | R5 | R6 |
|---|---|---|---|---|---|---|
| New profile | Y | N | N | N | N | N |
| Full name changed | – | Y | – | – | N | N |
| CNIC number changed | – | – | Y | – | N | N |
| CNIC images replaced | – | – | – | Y | N | N |
| Other fields changed | – | – | – | – | Y | N |
| Result | pending | pending | pending | pending | status kept | status kept |
| Case | TC-M3-70 | TC-M3-71 | TC-M3-72 | TC-M3-73 | TC-M3-74 | TC-M3-75 |

### Decision table cases (DT)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M3-50 | FR-19 | DT | Integration | C1: new profile (no saved row), valid fields, no CNIC images | Not saved; an error says the images are required (SRS gives no wording) | tests/integration/worker-profile-action.test.js |
| TC-M3-51 | FR-19 | DT | Integration | C2: new profile, only the front image (valid PNG) | Not saved; an error says both images are required | tests/integration/worker-profile-action.test.js |
| TC-M3-52 | FR-19, FR-17 | DT | Integration | C3: new profile, valid fields, valid JPG front and valid PNG back | Saved; one WorkerProfile row with both image paths | tests/integration/worker-profile-action.test.js |
| TC-M3-53 | FR-19 | DT | Integration | C4: existing profile, edit bio, no images uploaded | Saved; stored image paths unchanged | tests/integration/worker-profile-action.test.js |
| TC-M3-54 | FR-19 | DT | Integration | C5: existing profile, only the back image uploaded | Not saved; an error says both sides must be uploaded; stored images unchanged | tests/integration/worker-profile-action.test.js |
| TC-M3-55 | FR-19, FR-20 | DT | Integration | C6: existing profile, both new valid images uploaded | Saved; new image paths stored; old files no longer on disk | tests/integration/worker-profile-action.test.js |
| TC-M3-70 | FR-21, BR-09 | DT | Integration | R1: create a new profile | Saved with status pending (not verified, no rejection reason) | tests/integration/worker-profile-action.test.js |
| TC-M3-71 | FR-21, BR-09 | DT | Integration | R2: verified profile; change only fullName | Saved; status back to not verified (pending) | tests/integration/worker-profile-action.test.js |
| TC-M3-72 | FR-21, BR-09 | DT | Integration | R3: verified profile; change only cnicNumber | Saved; status back to not verified (pending) | tests/integration/worker-profile-action.test.js |
| TC-M3-73 | FR-21, BR-09 | DT | Integration | R4: verified profile; replace both CNIC images, other fields same | Saved; status back to not verified (pending) | tests/integration/worker-profile-action.test.js |
| TC-M3-74 | FR-21 | DT | Integration | R5: verified profile; change mobile, location, skills, payment type, account number and bio, keep name, CNIC, images | Saved; status stays Verified ("Changing other fields keeps the status") | tests/integration/worker-profile-action.test.js |
| TC-M3-75 | FR-21 | DT | Integration | R6: verified profile; submit with no change at all | Saved; status stays Verified | tests/integration/worker-profile-action.test.js |

## State transition (ST)

States: Pending (not verified, no reason), Verified, Rejected (not verified, reason). Start: no profile. Approve and reject are administrator actions from M11 (FR-64), used here to drive the transitions.

| From | Event | To | Case |
|---|---|---|---|
| no profile | worker creates profile | Pending | TC-M3-70 (DT) |
| Pending | worker edits any field | Pending | TC-M3-103 |
| Pending | admin approves | Verified | TC-M3-78 |
| Pending | admin rejects with reason | Rejected | TC-M3-79 |
| Verified | worker changes name, CNIC or images | Pending | TC-M3-71 to 73 (DT), TC-M3-84 |
| Verified | worker changes other fields | Verified | TC-M3-74 (DT) |
| Rejected | worker changes name, CNIC or images | Pending | TC-M3-76 |
| Rejected | worker changes other fields only | Rejected | TC-M3-77 |
| Rejected | admin approves directly | Verified? (pending Q-08) | TC-M3-104 |
| any | worker tries to set Verified directly (invalid) | unchanged | TC-M3-80 |

Display of each state is EP TC-M3-81 to 83.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M3-76 | FR-76, FR-21, BR-09 | ST | Integration | Rejected profile (reason set by admin); worker changes fullName | Rejected → Pending: not verified, rejection reason cleared | tests/integration/worker-profile-action.test.js |
| TC-M3-77 | FR-76, FR-21 | ST | Integration | Rejected profile; worker changes only bio | Status stays Rejected with the same reason (FR-21: "Changing other fields keeps the status") | tests/integration/worker-profile-action.test.js |
| TC-M3-78 | FR-76, FR-64, BR-09 | ST | Integration | Pending profile; administrator approves (setup via admin action) | Pending → Verified: profile stored as verified, no rejection reason | tests/integration/worker-profile-action.test.js |
| TC-M3-79 | FR-76, FR-64, BR-09 | ST | Integration | Pending profile; administrator rejects with reason "CNIC photo is blurred" | Pending → Rejected: not verified, reason "CNIC photo is blurred" stored | tests/integration/worker-profile-action.test.js |
| TC-M3-80 | FR-76, BR-09, FR-16 | ST | Integration | Invalid transition: pending profile; worker posts the form with extra fields isVerified=true and rejectionReason="" | Status stays Pending (only an administrator approves) | tests/integration/worker-profile-action.test.js |
| TC-M3-84 | FR-76, FR-21 | ST | System | Verified profile; change fullName on the profile page and save; look at the status banner without reloading, then reload | Status shown is "Pending review" (not "Verified") both before and after reload | tests/e2e/test_worker_profile.py |
| TC-M3-103 | FR-21, FR-76 | ST | Integration | Pending profile; worker changes only bio | Status stays Pending (not verified, no reason) | tests/integration/worker-profile-action.test.js |
| TC-M3-104 | FR-76, FR-64 | ST | Integration | Rejected profile; administrator approves without the worker editing | Pending Q-08: if allowed, Rejected → Verified with the reason cleared; if not, approve refused with a message and status stays Rejected | tests/integration/worker-profile-action.test.js |

## Use case (UC)

UC-03 has no detailed flows in the SRS (Q-10); the main flow and one exception flow are derived from FR-17 to FR-22.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M3-87 | FR-17, FR-19 | UC | System | Worker with a saved profile opens /dashboard/worker/profile | Form shows saved full name, mobile, CNIC, province, district, tehsil, selected skills, payment type, account number and bio; image fields are optional | tests/e2e/test_worker_profile.py |
| TC-M3-88 | FR-17 | UC | System | Edit only the district and tehsil, save, reload the page | New district and tehsil shown after reload; all other fields unchanged | tests/e2e/test_worker_profile.py |
| TC-M3-96 | UC-03, FR-17, FR-21, FR-22, FR-76 | UC | Acceptance | Main flow: new worker signs in, opens the worker dashboard and is sent to the profile page, fills every field validly, uploads both CNIC images, submits, opens the dashboard again | Profile saved; status "Pending review" shown; the worker dashboard opens without a redirect to the profile page | manual |
| TC-M3-97 | UC-03, FR-18, FR-19 | UC | Acceptance | Exception flow (pending Q-10): new worker submits with an invalid mobile and a GIF as CNIC front, corrects both and resubmits | Profile not saved until both are corrected; an error is shown next to Mobile number and "Upload JPG or PNG images up to 5 MB each." is shown for the image; typed values kept; the corrected submit saves the profile as pending | manual |

## Error guessing (EG)

Guesses: blank-but-not-empty values, wrong letter case, several errors at once, request bigger than the framework limit, other image formats disguised, a fake file in the second image, partial writes and failed saves leaving files, repeated replacement, own values flagged as duplicates, double submit, surrounding spaces counted in a length.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M3-21 | VR-13, FR-18 | EG | Unit | province = "   " (spaces only, sent without the UI) | Rejected; error on province (a blank value is not a supplied value) | tests/unit/profile-schemas.test.js |
| TC-M3-27 | VR-14, FR-18 | EG | Unit | skills = ["plumber"] (wrong case) | Rejected; error on skills | tests/unit/profile-schemas.test.js |
| TC-M3-49 | FR-18 | EG | System | In the browser, submit with fullName "Al", phone "123", bio "short", other fields valid | Profile not saved; an error is shown next to Full name, Mobile number and Bio each; every value typed (including the other fields) is still in the form | tests/e2e/test_worker_profile.py |
| TC-M3-62 | FR-19 | EG | System | In the browser, front = 8 MB JPG, back = 5 MB JPG (request over 12 MB) | Not saved; "Upload JPG or PNG images up to 5 MB each." is shown on the form | tests/e2e/test_worker_profile.py |
| TC-M3-64 | FR-19 | EG | Unit | Front = GIF file renamed cnic.png (type image/png) | Rejected: "The file is not a real JPG or PNG image." | tests/unit/uploads.test.js |
| TC-M3-65 | FR-19, FR-20 | EG | Integration | Front = real PNG, back = HTML file renamed back.png | Not saved; "The file is not a real JPG or PNG image." shown; no image file written | tests/integration/worker-profile-action.test.js |
| TC-M3-67 | FR-20, BR-03 | EG | Integration | Valid images, CNIC already used by another worker (DB save fails) | Not saved; no new image file for this user is left in the private folder | tests/integration/worker-profile-action.test.js |
| TC-M3-68 | FR-20 | EG | Integration | Simulate the second image write failing (disk error on back image) | Not saved; error shown; the front image written in the same request is deleted | tests/integration/worker-profile-action.test.js |
| TC-M3-69 | FR-20 | EG | Integration | Existing profile with images A; replace with images B; then replace with images C | After each save only the latest pair is on disk for this user | tests/integration/worker-profile-action.test.js |
| TC-M3-94 | BR-03 | EG | Integration | Worker edits own profile keeping own CNIC and mobile | Saved; not reported as duplicate | tests/integration/worker-profile-action.test.js |
| TC-M3-95 | BR-02, BR-03 | EG | Integration | Two concurrent first-time saves for the same worker (double submit) | At most one WorkerProfile row; no orphan image files from the losing request | tests/integration/worker-profile-action.test.js |
| TC-M3-101 | VR-17 | EG | Unit | bio = 19 visible characters with one space before and one after (21 raw characters) | Pending Q-07: rejected on bio if surrounding spaces do not count, accepted if they do | tests/unit/profile-schemas.test.js |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M3-66 | FR-20, NFR-06 | SEC | System | Save a profile with images, then request the stored file name under the public site root (e.g. /secure_uploads/<user>/front-*.png and /<file>) as a guest and as the worker | HTTP 404 for every public URL; files exist only in the private folder outside public/ | manual |
| TC-M3-90 | BR-02, FR-16, NFR-05 | SEC | Integration | Employer account (and admin account) calls updateWorkerProfile with valid data | Refused with an error; no WorkerProfile row created | tests/integration/worker-profile-action.test.js |
| TC-M3-98 | FR-16, NFR-05 | SEC | Integration | No session (guest) calls updateWorkerProfile with valid data and images | Refused with an error; no WorkerProfile row and no image file created | tests/integration/worker-profile-action.test.js |
| TC-M3-99 | NFR-07 | SEC | System | Save bio = "<script>alert(1)</script> I repair wiring." and fullName = "<b>Ali</b>"; open the profile page and the public worker card | Values shown as plain text; no script runs and no bold markup is rendered | tests/e2e/test_worker_profile.py |
| TC-M3-100 | NFR-07 | SEC | Integration | Save fullName = "Ali'); DROP TABLE User;--" (25 chars) | Saved as that literal text; no other row or table changed | tests/integration/worker-profile-action.test.js |

## Notes

### Assumptions and open questions
- 5 MB is taken as 5 × 1024 × 1024 = 5,242,880 bytes for the BVA cases (Q-06, SR-407). If the team decides 5,000,000 bytes, TC-M3-59 to 61 move to that value.
- VR-17 says "characters"; whether leading and trailing spaces count is Q-07. BVA cases use bios without surrounding spaces; TC-M3-101 covers the open point.
- The SRS gives no wording for VR-10 to VR-17 errors or the duplicate error (Q-09), so those cases check that the error is next to the right field, not its text.
- Geography values are not limited by the SRS to the dropdown list; only "Required" is tested (Q-17 asks the same for jobs).
- Admin approve and reject (FR-64) belong to M11; here they are only used to set up states.
- Known defects these cases are expected to show: DEF-401 (TC-M3-21), DEF-402 (TC-M3-68), DEF-403 (TC-M3-62), DEF-404 (worker side of the same code, TC-M3-97).

## Review notes

- Date: 2026-12-27, Ahmad Hassan.
- Cases: 97 before, 104 after (7 added, none deleted).
- Per technique after review: EP 30, BVA 33, DT 12, ST 8, UC 4, EG 12, SEC 5.
- Restructured the single table into one section per technique; moved the two decision tables and the state table out of Notes into DT and ST.
- Technique corrections: TC-M3-38 EP → BVA (it is the 11-digit on-point of the wallet range); TC-M3-63 EG → EP (invalid content class of FR-19); TC-M3-64 SEC → EG (a disguised image format is an error guess, not an attack); TC-M3-80 SEC → ST (the invalid "self-verify" transition); TC-M3-81 to 83 ST → EP (one display case per status class, not transitions); TC-M3-91, 92 EG → EP (invalid classes stated by BR-03).
- Req corrections: added FR-64 to TC-M3-78, 79 (admin approve/reject); FR-19 to TC-M3-87 (images optional on edit); FR-20 to TC-M3-65; NFR-06 to TC-M3-66; FR-16 and NFR-05 to TC-M3-90; FR-17 to TC-M3-89; FR-18 to every rejecting field case.
- Expected corrections: valid cases now say which field has no error; image size cases marked pending Q-06; duplicate-value wording pending Q-09; TC-M3-77 no longer called an "invalid transition" (FR-21 says other edits keep the status); TC-M3-78 checks the stored state (display is TC-M3-82); TC-M3-96 no longer expects "matching jobs" (FR-53, M10, outside UC-03) and now checks the status and FR-22; TC-M3-97 marked pending Q-10 and no longer claims both errors in the first response (FR-18 covers VR-10 to VR-17 only).
- Added: TC-M3-102 (skills count 2, completing the 0/1/2 set), TC-M3-103 (Pending self-loop on edit, a missing valid transition), TC-M3-104 (Rejected → Verified by admin, pending Q-08), TC-M3-101 (bio surrounding spaces, pending Q-07), TC-M3-98 (guest call, FR-16), TC-M3-99 and 100 (NFR-07 script and SQL payloads).
- Overlap kept on purpose: TC-M3-28 and TC-M3-38 both use a wallet "03001234567"; 28 covers the payment type classes, 38 is the named BVA on-point.
