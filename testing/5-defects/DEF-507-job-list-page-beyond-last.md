# DEF-507 · Job list page number past the last page shows "No jobs found" and hides the total

- id: DEF-507
- severity: S4
- priority: P4
- status: Reported
- module: M6
- found-by: SR-507
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27
## Steps to reproduce
1. Have 13 OPEN jobs in the database.
2. As a guest open /jobs?page=99.

## Expected result
FR-35: "Anyone, including guests, shall be able to view the list of OPEN jobs, newest first, 12 per page with Previous and Next links and the total number found."

The SRS does not define the page past the last page (open question Q-18); this report reads FR-35 as requiring the total and a way back whenever jobs exist.

## Actual result
Found by code review, not yet confirmed by execution. `app/jobs/page.js:15` accepts any page number at least 1 without an upper limit. With page 99 the query skips 1176 rows and returns none, so lines 80-85 render "No jobs found" and "There are currently no open jobs matching your search." The total ("13 open jobs", line 88) and the Previous link (Pagination, line 107) are rendered only when rows were returned.

## Evidence
app/jobs/page.js:15, app/jobs/page.js:44, app/jobs/page.js:80-88, app/jobs/page.js:107.

## Hypothesis (unconfirmed)
The page number is not clamped to the number of pages.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in static review SR-507 |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed: app/jobs/page.js:15 has no upper clamp and :80-88 hide the total when no rows. S4 kept (reachable only by an edited or stale URL); expected behaviour still pending Q-18. |
