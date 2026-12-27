# DEF-404 · CNIC image errors are always shown under the front image and are hidden while other fields are invalid

- id: DEF-404
- severity: S3
- priority: P3
- status: Reported
- module: M4
- found-by: SR-404
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Sign in as an Employer without a profile and open /dashboard/client/setup.
2. Case A: fill every field validly, choose a valid PNG as CNIC front and a text file renamed back.jpg as CNIC back, submit.
3. Case B: enter mobile "0321", choose a GIF as CNIC front and a valid PNG as back, submit.

## Expected result
FR-24: "The system shall validate the profile with rules VR-20 to VR-25 and show errors next to the fields while keeping the values already typed." VR-25 covers the CNIC images. Case A: "The file is not a real JPG or PNG image." next to the CNIC back field. Case B: the mobile error next to Mobile number and "Upload JPG or PNG images up to 5 MB each." next to CNIC front, together.

## Actual result
Found by code review, not yet confirmed by execution. In `lib/actions/profile-actions.js` the action returns at line 27 when any VR-20 to VR-24 field fails, before the images are looked at (lines 36 to 48), so in Case B only the mobile error is returned. Every image error is returned under the key `cnicFront`: line 39 ("Both sides are required.") and line 46 (`fieldErrors: { cnicFront: error.message }`), which is also used when `readVerifiedImage` fails for the back file, so in Case A the message appears next to CNIC front. The worker action has the same code (`lib/actions/worker-actions.js:21`, `:30`, `:37`); for workers FR-18 lists only VR-10 to VR-17, so the worker side is noted here rather than raised separately.

## Evidence
lib/actions/profile-actions.js:27, :39, :46; lib/uploads.js:29 (both files checked in one Promise.all). Test cases TC-M4-36, TC-M4-37.

## Hypothesis (unconfirmed)
The user has to submit twice to see the image problem in Case B, and in Case A may replace the correct front image instead of the bad back image.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-404 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: early return at profile-actions.js:27 and every image error keyed cnicFront (:39, :46). Case A (back error shown at front) is a clear FR-24 breach; Case B relies on FR-24 covering VR-25 together with the other fields. S3 kept; not a duplicate of DEF-403 (different cause) |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-103. TC-M4-37 (case A): "The file is not a real JPG or PNG image." is shown under CNIC front, nothing under CNIC back. TC-M4-36 (case B): only the mobile error is shown, no image error. Screenshots evidence/RUN-103/TC-M4-37.png, TC-M4-36.png |
