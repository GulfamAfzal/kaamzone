# M4 · Employer Profile

- module: M4
- owner: Muhammad Gulfam Afzal
- reviewed-by: Ahmad Hassan, 2026-12-27
- source: lib/actions/profile-actions.js, lib/validations/client.js, lib/validations/shared.js, lib/uploads.js, lib/data/payment-methods.js, components/forms/ClientProfileForm.js, components/LocationSelect.js, app/dashboard/client/setup/page.js, app/dashboard/client/page.js, prisma/schema.prisma (ClientProfile), next.config.mjs
- basis: SRS v1.1 §3 (FR-23 to FR-27), §4 (BR-02, BR-03, BR-09), §5 (VR-20 to VR-25), UC-04

An Employer (role `JOB_PROVIDER`) creates and edits one profile on /dashboard/client/setup: full name, CNIC number, mobile, payment type and account, province, district, tehsil and front and back CNIC images. The server action `saveClientProfile` validates with a schema that shares its field rules with M3 (`lib/validations/shared.js`) and the same image code (`lib/uploads.js`), so M4 repeats the M3 boundaries on the employer form rather than assuming the shared code behaves the same in both places. Identity changes set the profile back to not verified. Only the two image messages have exact SRS wording (FR-19, which VR-25 and FR-23 reuse); other errors have no fixed wording (Q-09), so cases check which field carries the error. Build under design: cf034ab. Static review findings: `2-static/review-profiles.md`.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Full name 3 to 80 characters | VR-20, FR-24 | BVA |
| CNIC exactly 13 digits, no dashes | VR-21, FR-24 | BVA, EP |
| Mobile exactly 11 digits starting with 03 | VR-22, FR-24 | BVA, EP, EG |
| Payment type from the shared list; wallet 11 digits starting 03; bank 10 to 34 letters, digits, spaces, dashes | VR-23, FR-24 | EP, BVA |
| Province, district, tehsil required | VR-24, FR-24 | EP, EG |
| CNIC images front and back, JPG or PNG, at most 5 MB, real content; create vs edit rules | VR-25, FR-23 | DT, EP, BVA, EG, SEC |
| Errors next to their fields, typed values kept | FR-24 | EG |
| Create, then edit with saved values loaded | FR-23 | UC |
| At most one profile; saving again updates; identity change resets verification | FR-25, BR-02, BR-09 | DT, ST |
| Only a signed-in Employer can save the profile | BR-02, FR-16 | SEC |
| CNIC or mobile already used by another employer is refused | FR-26, BR-03 | EP, EG |
| No profile: employer dashboard redirects to setup | FR-27 | EP |
| Script payloads stored as text, not run | NFR-07 | SEC |
| Complete employer profile end to end | UC-04 | UC |

## Equivalence partitioning (EP)

Partitions (valid classes without a case here are covered by the valid BVA and DT rows):
- CNIC (VR-21): valid 13 digits (TC-M4-08) · invalid dashes (10) · invalid letters (11).
- Mobile (VR-22): valid `03` + 9 digits (TC-M4-13) · invalid prefix (15). International format is EG TC-M4-16.
- Payment type (VR-23): valid wallet (17) · valid Bank (18) · invalid unlisted (19) · invalid empty (20).
- Account number (VR-23): valid bank with spaces (18) · invalid bank character (27) · valid wallet (17) · invalid wallet prefix (30).
- Province, district, tehsil (VR-24): valid non-empty (every valid row) · invalid empty, one case per field (31, 32, 33).
- Image type (VR-25): valid JPG and PNG (TC-M4-40) · invalid WEBP (44).
- Account state on save (FR-25, BR-02): has a profile, so the save updates it (54).
- Uniqueness (FR-26, BR-03): CNIC used by another employer (64) · mobile used by another employer (65) · values used only by a worker profile (66).
- Dashboard access (FR-27): employer without profile (69) · employer with profile (70).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M4-10 | VR-21, FR-24 | EP | Unit | cnicNumber = "42101-1234567-1" (dashes) | Rejected; error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M4-11 | VR-21, FR-24 | EP | Unit | cnicNumber = "42101abc45671" (letters) | Rejected; error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M4-15 | VR-22, FR-24 | EP | Unit | phoneNumber = "92321123456" (11 digits, no leading 03) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M4-17 | VR-23 | EP | Unit | paymentType = SadaPay with accountNumber "03211234567" (wallet class) | Accepted; no error on paymentType or accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-18 | VR-23 | EP | Unit | paymentType = Bank with accountNumber "PK36 SCBL 0000 0011 2345 6702" (IBAN with spaces) | Accepted; no error on paymentType or accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-19 | VR-23, FR-24 | EP | Unit | paymentType = "Cash" (not on the list) | Rejected; error on paymentType | tests/unit/profile-schemas.test.js |
| TC-M4-20 | VR-23, FR-24 | EP | Unit | paymentType = "" | Rejected; error on paymentType | tests/unit/profile-schemas.test.js |
| TC-M4-27 | VR-23, FR-24 | EP | Unit | Bank, accountNumber = "PK36_SCBL_000001" (underscore) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-30 | VR-23, FR-24 | EP | Unit | JazzCash, accountNumber = "12345678901" (11 digits, no 03 prefix) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-31 | VR-24, FR-24 | EP | Unit | province = "" | Rejected; error on province | tests/unit/profile-schemas.test.js |
| TC-M4-32 | VR-24, FR-24 | EP | Unit | district = "" | Rejected; error on district | tests/unit/profile-schemas.test.js |
| TC-M4-33 | VR-24, FR-24 | EP | Unit | tehsil = "" | Rejected; error on tehsil | tests/unit/profile-schemas.test.js |
| TC-M4-44 | VR-25 | EP | Unit | Front = WEBP image (image/webp), back = valid JPG | Rejected: "Upload JPG or PNG images up to 5 MB each." | tests/unit/uploads.test.js |
| TC-M4-54 | FR-25, BR-02 | EP | Integration | Same employer saves twice with different account numbers | Exactly one ClientProfile row, holding the second account number | tests/integration/client-profile-action.test.js |
| TC-M4-64 | FR-26, BR-03, FR-24 | EP | Integration | Employer B saves CNIC already saved by employer A | Not saved; an error is shown next to the CNIC field (wording pending Q-09) | tests/integration/client-profile-action.test.js |
| TC-M4-65 | FR-26, BR-03, FR-24 | EP | Integration | Employer B saves mobile already saved by employer A | Not saved; an error is shown next to the mobile field (wording pending Q-09) | tests/integration/client-profile-action.test.js |
| TC-M4-66 | FR-26, BR-03 | EP | Integration | Employer saves CNIC and mobile already used by a worker profile | Saved (FR-26 refuses only values "used by another employer") | tests/integration/client-profile-action.test.js |
| TC-M4-69 | FR-27 | EP | System | Employer without profile opens /dashboard/client | Redirected to /dashboard/client/setup | tests/e2e/test_client_profile.py |
| TC-M4-70 | FR-27 | EP | System | Employer with profile opens /dashboard/client | Employer dashboard shown, no redirect | tests/e2e/test_client_profile.py |

## Boundary value analysis (BVA)

Ranges:
- Full name (VR-20): 3 to 80 characters → 2, 3, 4, 79, 80, 81.
- CNIC (VR-21): exactly 13 digits → 12, 13, 14.
- Mobile (VR-22): exactly 11 digits → 10, 11, 12.
- Bank account (VR-23): 10 to 34 characters → 9, 10, 11, 33, 34, 35.
- Wallet account (VR-23): exactly 11 digits → 10, 11, 12.
- Image size (VR-25): at most 5 MB, taken as 5,242,880 bytes pending Q-06 → 5 MB − 1 byte, 5 MB, 5 MB + 1 byte. No lower bound in the SRS.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M4-01 | VR-20, FR-24 | BVA | Unit | fullName = 2 chars, other fields valid | Rejected; error on fullName | tests/unit/profile-schemas.test.js |
| TC-M4-02 | VR-20 | BVA | Unit | fullName = 3 chars | Accepted; no error on fullName | tests/unit/profile-schemas.test.js |
| TC-M4-03 | VR-20 | BVA | Unit | fullName = 4 chars | Accepted; no error on fullName | tests/unit/profile-schemas.test.js |
| TC-M4-04 | VR-20 | BVA | Unit | fullName = 79 chars | Accepted; no error on fullName | tests/unit/profile-schemas.test.js |
| TC-M4-05 | VR-20 | BVA | Unit | fullName = 80 chars | Accepted; no error on fullName | tests/unit/profile-schemas.test.js |
| TC-M4-06 | VR-20, FR-24 | BVA | Unit | fullName = 81 chars | Rejected; error on fullName | tests/unit/profile-schemas.test.js |
| TC-M4-07 | VR-21, FR-24 | BVA | Unit | cnicNumber = 12 digits | Rejected; error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M4-08 | VR-21 | BVA | Unit | cnicNumber = "4210112345671" (13 digits) | Accepted; no error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M4-09 | VR-21, FR-24 | BVA | Unit | cnicNumber = 14 digits | Rejected; error on cnicNumber | tests/unit/profile-schemas.test.js |
| TC-M4-12 | VR-22, FR-24 | BVA | Unit | phoneNumber = "0321123456" (10 digits) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M4-13 | VR-22 | BVA | Unit | phoneNumber = "03211234567" (11 digits) | Accepted; no error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M4-14 | VR-22, FR-24 | BVA | Unit | phoneNumber = "032112345678" (12 digits) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M4-21 | VR-23, FR-24 | BVA | Unit | Bank, accountNumber = 9 chars | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-22 | VR-23 | BVA | Unit | Bank, accountNumber = 10 chars | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-23 | VR-23 | BVA | Unit | Bank, accountNumber = 11 chars | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-24 | VR-23 | BVA | Unit | Bank, accountNumber = 33 chars | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-25 | VR-23 | BVA | Unit | Bank, accountNumber = 34 chars | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-26 | VR-23, FR-24 | BVA | Unit | Bank, accountNumber = 35 chars | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-28 | VR-23, FR-24 | BVA | Unit | UPaisa, accountNumber = "0321123456" (10 digits) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-73 | VR-23 | BVA | Unit | UPaisa, accountNumber = "03211234567" (11 digits) | Accepted; no error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-29 | VR-23, FR-24 | BVA | Unit | UPaisa, accountNumber = "032112345678" (12 digits) | Rejected; error on accountNumber | tests/unit/profile-schemas.test.js |
| TC-M4-45 | VR-25 | BVA | Integration | Employer form, back = real JPG of 5 MB minus 1 byte | Saved (pending Q-06: 5 MB taken as 5,242,880 bytes) | tests/integration/client-profile-action.test.js |
| TC-M4-46 | VR-25 | BVA | Integration | Employer form, back = real JPG of exactly 5 MB | Saved ("at most 5 MB"; pending Q-06) | tests/integration/client-profile-action.test.js |
| TC-M4-47 | VR-25 | BVA | Integration | Employer form, back = real JPG of 5 MB plus 1 byte | Not saved: "Upload JPG or PNG images up to 5 MB each." (pending Q-06) | tests/integration/client-profile-action.test.js |

## Decision table (DT)

### VR-25 / FR-23: CNIC images on create vs edit

| Rule | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Profile already exists | N | N | N | Y | Y | Y |
| Images uploaded | none | one side | both | none | one side | both |
| Action | reject (required) | reject (both) | check images, save | save, keep old | reject (both) | check images, save, delete old |
| Case | TC-M4-38 | TC-M4-39 | TC-M4-40 | TC-M4-41 | TC-M4-42 | TC-M4-43 |

Full table is 2³ (exists × front × back); "front only" and "back only" lead to the same action and are merged. Per-image checks (type, size, signature) follow the image-check table in M3-worker-profile.md (DT section); M4 cases: type TC-M4-44 (EP), size TC-M4-45 to 47 (BVA) and 48 (EG), signature TC-M4-37, 50 (EG) and 49 (SEC).

### FR-25 / BR-09: what resets verification

| Rule | R1 | R2 | R3 | R4 | R5 | R6 |
|---|---|---|---|---|---|---|
| New profile | Y | N | N | N | N | N |
| Full name changed | – | Y | – | – | N | N |
| CNIC number changed | – | – | Y | – | N | N |
| CNIC images replaced | – | – | – | Y | N | N |
| Other fields changed | – | – | – | – | Y | N |
| Result | not verified | not verified | not verified | not verified | status kept | status kept |
| Case | TC-M4-56 | TC-M4-57 | TC-M4-58 | TC-M4-59 | TC-M4-60 | TC-M4-74 |

FR-25 lists only the reset triggers; "status kept" for R5 and R6 follows from BR-09 naming only those fields.

### Decision table cases (DT)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M4-38 | VR-25, FR-23 | DT | Integration | C1: new profile, no images | Not saved; an error says the images are required (SRS gives no wording) | tests/integration/client-profile-action.test.js |
| TC-M4-39 | VR-25, FR-23 | DT | Integration | C2: new profile, back image only | Not saved; an error says both sides are required | tests/integration/client-profile-action.test.js |
| TC-M4-40 | VR-25, FR-23 | DT | Integration | C3: new profile, valid fields, valid JPG front and PNG back | Saved; one ClientProfile row with both image paths | tests/integration/client-profile-action.test.js |
| TC-M4-41 | VR-25, FR-23 | DT | Integration | C4: existing profile, change account number, no images | Saved; stored images unchanged | tests/integration/client-profile-action.test.js |
| TC-M4-42 | VR-25, FR-23 | DT | Integration | C5: existing profile, front image only | Not saved; an error says both sides must be uploaded; stored images unchanged | tests/integration/client-profile-action.test.js |
| TC-M4-43 | VR-25, FR-23, FR-20 | DT | Integration | C6: existing profile, both new valid images | Saved; new paths stored; old files deleted from disk | tests/integration/client-profile-action.test.js |
| TC-M4-56 | FR-25, BR-09 | DT | Integration | R1: create a new profile | Saved as not verified, no rejection reason | tests/integration/client-profile-action.test.js |
| TC-M4-57 | FR-25, BR-09 | DT | Integration | R2: verified profile; change only fullName | Saved; not verified | tests/integration/client-profile-action.test.js |
| TC-M4-58 | FR-25, BR-09 | DT | Integration | R3: verified profile; change only cnicNumber | Saved; not verified | tests/integration/client-profile-action.test.js |
| TC-M4-59 | FR-25, BR-09 | DT | Integration | R4: verified profile; replace both images | Saved; not verified | tests/integration/client-profile-action.test.js |
| TC-M4-60 | FR-25, BR-09 | DT | Integration | R5: verified profile; change mobile, payment type, account number and location only | Saved; still verified | tests/integration/client-profile-action.test.js |
| TC-M4-74 | FR-25, BR-09 | DT | Integration | R6: verified profile; save with no change at all | Saved; still verified | tests/integration/client-profile-action.test.js |

## State transition (ST)

States: Not verified (pending), Verified, Rejected (with reason). Start: no profile. Admin approve and reject are M11 (FR-64) and only used as setup here.

| From | Event | To | Case |
|---|---|---|---|
| no profile | employer creates | Not verified | TC-M4-56 (DT) |
| Not verified | employer edits any field | Not verified | TC-M4-77 |
| Not verified | admin approves | Verified | TC-M4-75 |
| Not verified | admin rejects with reason | Rejected | TC-M4-76 |
| Verified | name, CNIC or images changed | Not verified | TC-M4-57 to 59 (DT) |
| Verified | other fields changed | Verified | TC-M4-60 (DT) |
| Rejected | identity changed | Not verified | TC-M4-61 |
| Rejected | other fields only | Rejected | TC-M4-62 |
| Rejected | admin approves directly | Verified? (pending Q-08) | TC-M4-78 |
| Not verified | employer tries to self-verify (invalid) | Not verified | TC-M4-63 |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M4-61 | FR-25, BR-09 | ST | Integration | Rejected profile (reason set by admin); change cnicNumber | Rejected → Not verified (pending): reason cleared | tests/integration/client-profile-action.test.js |
| TC-M4-62 | FR-25, BR-09 | ST | Integration | Rejected profile; change only account number | Status stays Rejected with the same reason (not an identity change) | tests/integration/client-profile-action.test.js |
| TC-M4-63 | BR-09, FR-16 | ST | Integration | Invalid transition: not verified profile; employer posts extra field isVerified=true | Status stays not verified (only an administrator approves) | tests/integration/client-profile-action.test.js |
| TC-M4-75 | BR-09, FR-64 | ST | Integration | Not verified profile; administrator approves | Not verified → Verified; no rejection reason | tests/integration/client-profile-action.test.js |
| TC-M4-76 | FR-64 | ST | Integration | Not verified profile; administrator rejects with reason "CNIC back is missing" | Not verified → Rejected; reason "CNIC back is missing" stored | tests/integration/client-profile-action.test.js |
| TC-M4-77 | FR-25, BR-09 | ST | Integration | Not verified profile; employer changes only the account number | Status stays not verified, no reason | tests/integration/client-profile-action.test.js |
| TC-M4-78 | FR-64 | ST | Integration | Rejected profile; administrator approves without the employer editing | Pending Q-08: if allowed, Rejected → Verified with the reason cleared; if not, approve refused with a message and status stays Rejected | tests/integration/client-profile-action.test.js |

## Use case (UC)

UC-04 has no detailed flows in the SRS (Q-10); flows are derived from FR-23 to FR-27.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M4-53 | FR-23 | UC | System | Employer with a saved profile opens /dashboard/client/setup | Form shows saved full name, CNIC, mobile, payment type, account number, province, district, tehsil; image fields optional | tests/e2e/test_client_profile.py |
| TC-M4-71 | UC-04, FR-23, FR-25, FR-27 | UC | Acceptance | Main flow: new employer signs in, opens the employer dashboard and is sent to setup, fills every field validly with both images, saves, opens the dashboard again | Profile saved as not verified; the employer dashboard opens without a redirect to setup | manual |
| TC-M4-72 | UC-04, FR-24, FR-26 | UC | Acceptance | Exception flow (pending Q-10): new employer enters a CNIC already used by another employer, then a fresh CNIC | First save refused with an error next to CNIC (wording pending Q-09) and other values kept; second save succeeds | manual |
| TC-M4-81 | FR-23 | UC | System | Edit flow: employer edits only district and tehsil, saves, reloads /dashboard/client/setup | New district and tehsil shown after reload; all other fields unchanged | tests/e2e/test_client_profile.py |

## Error guessing (EG)

Guesses: international mobile format, blank-but-not-empty values, several errors at once, a bad back image, a request over the framework limit, a file that only starts with the JPEG signature, a failed save leaving files, own values flagged as duplicates, two employers racing for the same CNIC.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M4-16 | VR-22, FR-24 | EG | Unit | phoneNumber = "+923211234567" (international format) | Rejected; error on phoneNumber | tests/unit/profile-schemas.test.js |
| TC-M4-34 | VR-24, FR-24 | EG | Unit | district = "   " and tehsil = "\t" (blank, sent without the UI) | Rejected; errors on district and tehsil | tests/unit/profile-schemas.test.js |
| TC-M4-35 | FR-24 | EG | System | In the browser, submit with fullName "Al", CNIC "123", account "abc", other fields valid | Not saved; an error next to Full name, CNIC number and Account number each; all typed values still in the form | tests/e2e/test_client_profile.py |
| TC-M4-36 | FR-24, VR-25, VR-22 | EG | System | New profile: mobile "0321" and CNIC front = GIF, back = valid PNG | Not saved; mobile error next to Mobile number and "Upload JPG or PNG images up to 5 MB each." next to the CNIC front field (FR-24: errors next to the fields for VR-20 to VR-25) | tests/e2e/test_client_profile.py |
| TC-M4-37 | FR-24, VR-25 | EG | System | All fields valid; CNIC front = valid PNG, back = text file renamed back.jpg | Not saved; "The file is not a real JPG or PNG image." shown next to the CNIC back field | tests/e2e/test_client_profile.py |
| TC-M4-48 | VR-25 | EG | System | In the browser, front = 10 MB PNG, back = 4 MB PNG (request over 12 MB) | Not saved; "Upload JPG or PNG images up to 5 MB each." shown on the form | tests/e2e/test_client_profile.py |
| TC-M4-50 | VR-25 | EG | Unit | Front = file with the JPEG signature bytes FF D8 FF followed by text (type image/jpeg) | Accepted: FR-19 defines the content check as the file signature, and this file has the JPEG signature (records the limit of the rule; raise an SRS question if the team wants a stricter check) | tests/unit/uploads.test.js |
| TC-M4-51 | FR-23, FR-20 | EG | Integration | Duplicate CNIC (another employer) with valid new images | Not saved; no new image file for this user remains in the private folder | tests/integration/client-profile-action.test.js |
| TC-M4-67 | FR-26 | EG | Integration | Employer edits own profile, CNIC and mobile unchanged | Saved; not reported as duplicate | tests/integration/client-profile-action.test.js |
| TC-M4-68 | FR-26, BR-03, NFR-12 | EG | Integration | Two employers save the same new CNIC at the same moment | Exactly one is saved; the other is refused with the duplicate error | tests/integration/client-profile-action.test.js |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M4-49 | VR-25 | SEC | Integration | Front = Windows executable renamed front.png (type image/png) | Not saved: "The file is not a real JPG or PNG image."; no file written | tests/integration/client-profile-action.test.js |
| TC-M4-52 | FR-23, FR-20, NFR-06 | SEC | System | After saving, look for the CNIC image under public/ and request it by file name as guest and as the employer | Not in public/; every public URL gives HTTP 404 | manual |
| TC-M4-55 | BR-02, FR-16, NFR-05 | SEC | Integration | Worker account (and admin account) calls saveClientProfile with valid data | Refused with an error; no ClientProfile row created | tests/integration/client-profile-action.test.js |
| TC-M4-79 | FR-16, NFR-05 | SEC | Integration | No session (guest) calls saveClientProfile with valid data and images | Refused with an error; no ClientProfile row and no image file created | tests/integration/client-profile-action.test.js |
| TC-M4-80 | NFR-07 | SEC | System | Save fullName = "<img src=x onerror=alert(1)>" (28 chars); open the setup page and a job detail page posted by this employer | Name shown as plain text; no script runs | tests/e2e/test_client_profile.py |

## Notes

### Assumptions
- 5 MB = 5,242,880 bytes, as in M3 (Q-06, SR-407).
- FR-26 does not give the error wording (Q-09), so cases check only that the save is refused and an error is shown next to the duplicated field.
- The SRS has no employer equivalent of FR-76; the employer status display is not tested here (FR-54 dashboard is M10).
- SQL payloads are covered once for the shared code in TC-M3-100; M4 adds only a script payload.
- Known defects these cases are expected to show: DEF-401 (TC-M4-34), DEF-402 (shared upload code, M3 case TC-M3-68), DEF-403 (TC-M4-48), DEF-404 (TC-M4-36, TC-M4-37).

## Review notes

- Date: 2026-12-27, Ahmad Hassan.
- Cases: 72 before, 81 after (9 added, none deleted).
- Per technique after review: EP 19, BVA 24, DT 12, ST 7, UC 4, EG 10, SEC 5.
- Restructured the single table into one section per technique; moved both decision tables and the state table out of Notes into DT and ST.
- Technique corrections: TC-M4-16 EP → EG (international format; the old value was also wrong length, two faults in one EP case); TC-M4-51 SEC → EG (file clean-up after a failed save is FR-20 behaviour, not an attack); TC-M4-64, 65 EG → EP (invalid classes stated by FR-26).
- Input correction: TC-M4-30 used "1234567890123" (13 digits and no 03 prefix, two invalid classes at once); now "12345678901" so only the prefix is wrong.
- Expected corrections: TC-M4-50 said "Rejected", which goes beyond FR-19 (the check is defined as the file signature, which the file has); now "Accepted" with a note. Valid cases now say which field has no error; size cases pending Q-06; duplicate wording pending Q-09; TC-M4-62 no longer called an "invalid transition"; TC-M4-71 no longer expects "can post a job" (FR-28, M5) and checks FR-27 instead; TC-M4-72 marked pending Q-10.
- Req corrections: FR-16 and NFR-05 on TC-M4-55; NFR-06 on TC-M4-52; NFR-12 on TC-M4-68; FR-24 on every rejecting field case.
- Added: TC-M4-73 (wallet 11-digit on-point, completing 10/11/12), TC-M4-74 (DT rule R6, no change), TC-M4-75 to 77 (missing valid transitions: approve, reject, Not verified self-loop), TC-M4-78 (Rejected → Verified, pending Q-08), TC-M4-79 (guest call), TC-M4-80 (NFR-07 script payload), TC-M4-81 (edit flow of FR-23).
