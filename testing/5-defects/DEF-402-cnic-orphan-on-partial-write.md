# DEF-402 · A CNIC image stays on disk when the other image of the pair fails to save

- id: DEF-402
- severity: S3
- priority: P2
- status: Reported
- module: M3
- found-by: SR-402
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Sign in as a Worker (or Employer) and submit the profile with valid fields and two valid CNIC images.
2. Make the write of one image fail while the other succeeds (e.g. integration test that stubs `fs/promises.writeFile` to reject for the `back-` path, or a full disk).
3. List the user's folder under `secure_uploads/`.

## Expected result
FR-20: "CNIC images shall be saved in a private server folder outside the public web folder. If the profile cannot be saved, the new images shall be deleted, and old images shall be deleted after they are replaced." The front image written in the failed request should not remain.

## Actual result
Found by code review, not yet confirmed by execution. `lib/uploads.js:33` to `:36` writes both files with one `Promise.all`; when one write rejects, the function throws and the file already written is not removed. The callers catch the error and return "Images could not be saved. Please try again." without deleting anything (`lib/actions/worker-actions.js:36` to `:40`, `lib/actions/profile-actions.js:45` to `:48`). Clean-up with `deleteImages` happens only when the database save fails (`worker-actions.js:54`, `profile-actions.js:60`), and at that point the paths are known; here `newImages` is still null.

## Evidence
lib/uploads.js:28-37, lib/actions/worker-actions.js:33-40, lib/actions/profile-actions.js:42-48. Test case TC-M3-68.

## Hypothesis (unconfirmed)
Hard to trigger in normal use (needs an I/O error), but each occurrence leaves an unreferenced CNIC image (personal data) in the private folder.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-402 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: uploads.js:33-36 writes both files in one Promise.all and the catch at worker-actions.js:36-40 / profile-actions.js:45-48 deletes nothing; S3 kept (file stays private, needs an I/O error) |
