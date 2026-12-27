# DEF-201 · CNIC identity images remain accessible in the repository history

- id: DEF-201
- severity: S1
- priority: P1
- status: Reported
- module: NFR
- found-by: RUN-201
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
Reproduction details (locations and access method) are withheld from this public record to avoid pointing to personal data. They were shared directly with the developer.

## Expected result
NFR-06: "Uploaded CNIC images shall not be reachable through any public URL (request returns HTTP 404)."

## Actual result
CNIC identity images that were committed before the upload folder was excluded from version control are still present in the repository history and remain publicly accessible.

The running application is not affected: its CNIC route returns HTTP 404 for every non-administrator (RUN-101, RUN-201), and the upload folder is now listed in `.gitignore`.

## Evidence
RUN-201, NFR-06 row. Details withheld from the public record.

## Hypothesis (unconfirmed)
The upload folder was committed before it was added to `.gitignore`, so the files remain in the history of the branches created at that time.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in RUN-201 (NFR-06) |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed and reported to the developer |
