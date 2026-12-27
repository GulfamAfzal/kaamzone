# M6 · Job browsing

- module: M6
- owner: Muhammad Gulfam Afzal
- reviewed-by: Ahmad Hassan, 2026-12-27
- source: app/jobs/page.js, app/jobs/[id]/page.js, components/Pagination.js, components/LocationSelect.js, lib/async.js, lib/format.js
- basis: SRS §3 FR-35 to FR-39, FR-75; BR-05; UC-07

Anyone, including guests, browses OPEN jobs at /jobs: newest first, 12 per page, with Previous and Next links and the total found, filtered by keyword (title or description), category, province, district and tehsil. Filters survive paging. /jobs/<id> shows the job detail; a guest sees "Sign in to apply". A failed or slow (> 2.5 s) list load shows an error message; a missing or invalid job ID shows "Page not found". Most cases are system level against a seeded database; the list query can also be checked at integration level by rendering the page component with a test database. Seed jobs get distinct `createdAt` values so "newest first" is checkable.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Guests can view the list | FR-35 | EP |
| Only OPEN jobs listed | BR-05, FR-35 | EP |
| Newest first, 12 per page, Previous/Next, total found (0, 1, 11, 12, 13, 24, 25 jobs) | FR-35 | BVA, EP |
| Page parameter outside the range | FR-35 | EG |
| Filter by keyword in title or description, category, province, district, tehsil, alone and together | FR-36 | EP |
| Filters kept when paging | FR-36 | EP |
| Keyword and filter input is treated as text | FR-36, NFR-07 | EG, SEC |
| Detail page shows all fields listed in FR-37 | FR-37 | EP |
| Guest sees "Sign in to apply" instead of the form | FR-38 | EP |
| List load error or > 2.5 s shows an error message, no crash | FR-39, NFR-11 | BVA, EG |
| Non-existent or invalid job ID shows "Page not found" | FR-75 | EP, EG |
| Browse and filter end to end | UC-07 | UC |

## Equivalence partitioning (EP)

Partitions:
- Visitor (FR-35, FR-38): guest; signed-in Worker with profile.
- Job status (BR-05): OPEN (listed); CANCELLED, IN_PROGRESS, COMPLETED (not listed).
- Keyword (FR-36): empty; matches title; matches description only; matches nothing; different letter case (pending Q-20); special characters (EG, SEC).
- Category: empty (all); one of the nine; not in the list (EG).
- Province, district, tehsil: empty (all); a valid value; district within the chosen province; all five filters together.
- Paging with filters: filters carried by Next and Previous; filters cleared.
- Detail (FR-37): verified employer with reviews; unverified employer without reviews.
- Job ID (FR-75): existing UUID; UUID of no job; not a UUID (EG).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M6-01 | FR-35 | EP | System | Guest (no session) opens /jobs with 3 OPEN jobs | List of 3 jobs shown; no redirect to sign in | tests/e2e/test_job_list.py |
| TC-M6-02 | BR-05, FR-35 | EP | Integration | Seed 1 job each in OPEN, CANCELLED, IN_PROGRESS, COMPLETED; open /jobs | Only the OPEN job listed; total found 1 | tests/integration/job-list.test.js |
| TC-M6-07 | FR-35 | EP | Integration | 13 OPEN jobs with known createdAt; read page 1 and page 2 | Page 1 holds the 12 newest in descending createdAt; page 2 the oldest; no job twice | tests/integration/job-list.test.js |
| TC-M6-10 | FR-36 | EP | Integration | Jobs "Kitchen plumbing repair" and "House painting"; keyword "plumbing" | Only the plumbing job listed | tests/integration/job-list.test.js |
| TC-M6-11 | FR-36 | EP | Integration | Job whose title lacks "tiles" but description contains "tiles"; keyword "tiles" | That job listed (description match) | tests/integration/job-list.test.js |
| TC-M6-12 | FR-36 | EP | Integration | keyword "zzqxnomatch" | No jobs; total 0; no-jobs message | tests/integration/job-list.test.js |
| TC-M6-39 | FR-36 | EP | Integration | Job "Kitchen plumbing repair"; keyword "PLUMBING" | Pending Q-20: listed if keyword search is case-insensitive, otherwise no jobs and total 0 | tests/integration/job-list.test.js |
| TC-M6-13 | FR-36 | EP | Integration | Jobs in Plumbing and Electrical; category Electrical | Only Electrical jobs | tests/integration/job-list.test.js |
| TC-M6-14 | FR-36 | EP | Integration | Jobs in Punjab and Sindh; province Sindh | Only Sindh jobs | tests/integration/job-list.test.js |
| TC-M6-15 | FR-36 | EP | Integration | Jobs in Lahore and Multan (both Punjab); province Punjab, district Multan | Only Multan jobs | tests/integration/job-list.test.js |
| TC-M6-16 | FR-36 | EP | Integration | Jobs in two tehsils of Lahore; tehsil set to one of them | Only jobs of that tehsil | tests/integration/job-list.test.js |
| TC-M6-17 | FR-36 | EP | Integration | Keyword "repair" + category Plumbing + province Punjab + district Lahore + tehsil Lahore City; seed one job matching all and one job failing each single filter | Only the job matching all five filters | tests/integration/job-list.test.js |
| TC-M6-20 | FR-36 | EP | System | 13 OPEN Plumbing jobs in Lahore plus other jobs; filter category Plumbing, district Lahore, keyword "pipe"; go to page 2 and back | The Next and Previous links keep all filters; page 2 shows only matching jobs; filter fields still filled | tests/e2e/test_job_list.py |
| TC-M6-21 | FR-36 | EP | System | Apply filters, then "Clear filters" | All OPEN jobs listed; filter fields empty | tests/e2e/test_job_list.py |
| TC-M6-22 | FR-37 | EP | System | Open /jobs/<id> of an OPEN job with all shift fields, 2 PENDING applicants, a verified employer with 2 reviews (4 and 5) | Title, status, urgency, total budget, location (tehsil, district, province), start date, start time, hours per day, days, daily salary, description, applicants 2, employer name, "verified", rating 4.5 all shown | tests/e2e/test_job_detail.py |
| TC-M6-23 | FR-37 | EP | System | Detail of a job whose employer is not verified and has no reviews | Shows the employer is not verified and that there is no rating yet | tests/e2e/test_job_detail.py |
| TC-M6-24 | FR-38 | EP | System | Guest opens /jobs/<id> of an OPEN job | "Sign in to apply" prompt shown; no application form | tests/e2e/test_job_detail.py |
| TC-M6-25 | FR-38, FR-40 | EP | System | Signed-in Worker with profile opens the same job | Application form shown, no "Sign in to apply" prompt | tests/e2e/test_job_detail.py |
| TC-M6-30 | FR-75 | EP | System | Open /jobs/<random UUID that does not exist> | "Page not found" page | tests/e2e/test_job_detail.py |

## Boundary value analysis (BVA)

Ranges:
- Jobs per page (FR-35, 12 per page): number of OPEN jobs 0, 1, 11, 12, 13 (first page boundary) and 24, 25 (second page boundary).
- List load time (FR-39, "longer than 2.5 seconds"): 2499 ms, 2500 ms, 2501 ms, using fake timers so the values are exact. 2500 ms is not longer than 2.5 s, so the list is expected.

| OPEN jobs | Page 1 cards | Pages | Links on page 1 | Case |
|---|---|---|---|---|
| 0 | 0 | 1 | none | TC-M6-03 |
| 1 | 1 | 1 | none | TC-M6-04 |
| 11 | 11 | 1 | none | TC-M6-34 |
| 12 | 12 | 1 | none | TC-M6-05 |
| 13 | 12 | 2 | Next | TC-M6-06 |
| 24 | 12 | 2 | Next | TC-M6-35 |
| 25 | 12 | 3 | Next | TC-M6-36 |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M6-03 | FR-35 | BVA | System | 0 OPEN jobs; open /jobs | No job cards; a no-jobs message; no Previous or Next link | tests/e2e/test_job_list.py |
| TC-M6-04 | FR-35 | BVA | System | 1 OPEN job; open /jobs | 1 card; total found 1; no Previous or Next link | tests/e2e/test_job_list.py |
| TC-M6-34 | FR-35 | BVA | System | 11 OPEN jobs; open /jobs | 11 cards; total found 11; no Previous or Next link | tests/e2e/test_job_list.py |
| TC-M6-05 | FR-35 | BVA | System | 12 OPEN jobs; open /jobs | 12 cards; total found 12; no Next link (one page) | tests/e2e/test_job_list.py |
| TC-M6-06 | FR-35 | BVA | System | 13 OPEN jobs; open /jobs, click Next | Page 1: 12 cards, total 13, Next link, no Previous. Page 2: 1 card (the oldest), total 13, Previous link, no Next | tests/e2e/test_job_list.py |
| TC-M6-35 | FR-35 | BVA | System | 24 OPEN jobs; open /jobs?page=2 | 12 cards; total 24; Previous link, no Next link | tests/e2e/test_job_list.py |
| TC-M6-36 | FR-35 | BVA | System | 25 OPEN jobs; open /jobs?page=2, click Next | Page 2: 12 cards, Previous and Next links. Page 3: 1 card (the oldest), total 25, Previous link, no Next | tests/e2e/test_job_list.py |
| TC-M6-28 | FR-39 | BVA | Integration | Fake timers; db.job.findMany resolves after 2499 ms; render /jobs | Job list shown, no error message | tests/integration/job-list.test.js |
| TC-M6-37 | FR-39 | BVA | Integration | Fake timers; db.job.findMany resolves after exactly 2500 ms | Job list shown, no error message (not longer than 2.5 seconds) | tests/integration/job-list.test.js |
| TC-M6-27 | FR-39 | BVA | Integration | Fake timers; db.job.findMany resolves after 2501 ms | Error message shown instead of the list (load took longer than 2.5 seconds); no crash | tests/integration/job-list.test.js |

## Use case (UC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M6-32 | UC-07, FR-35, FR-36, FR-37, FR-38 | UC | Acceptance | Main flow: guest opens /jobs, filters by category and district, pages forward, opens a job | Filtered list with total; page 2 keeps filters; detail shows all FR-37 fields and "Sign in to apply" | manual |
| TC-M6-33 | UC-07, FR-39, FR-75 | UC | Acceptance | Exception flows: open an unknown job link; open /jobs while the database is down | "Page not found" for the job; an error message for the list; the site does not crash | manual |

## Error guessing (EG)

Error guesses: page 0, negative or text page number, page past the last, category not in the list, LIKE wildcards in the keyword, database down or failing, malformed job IDs.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M6-08 | FR-35 | EG | System | 13 OPEN jobs; open /jobs?page=0, ?page=-1, ?page=abc | No error page; each shows a job list with the total 13 (the SRS defines no message for an invalid page) | tests/e2e/test_job_list.py |
| TC-M6-09 | FR-35 | EG | System | 13 OPEN jobs; open /jobs?page=99 | Pending Q-18: the total found (13) is still shown and the user can get back to existing jobs with a Previous link or page 2; no "no open jobs" message (see DEF-507) | tests/e2e/test_job_list.py |
| TC-M6-18 | FR-36 | EG | Integration | category = "Welding" (not in list) | No error; jobs from other categories are not shown as a match for "Welding" (either the filter is ignored and all OPEN jobs are listed, or 0 jobs) | tests/integration/job-list.test.js |
| TC-M6-19 | FR-36 | EG | Integration | keyword = `%`, then `_`, with no job containing them | Treated as plain text: no jobs matched, total 0, no error | tests/integration/job-list.test.js |
| TC-M6-26 | FR-39 | EG | Integration | Mock db.job.findMany to reject; render /jobs | An error message shown instead of the list; the page renders (no crash) | tests/integration/job-list.test.js |
| TC-M6-29 | FR-39, NFR-11 | EG | System | Stop the database; guest opens /jobs | An error message in the page instead of the list; no unhandled error page or stack trace | tests/e2e/test_job_list.py |
| TC-M6-31 | FR-75 | EG | System | Open /jobs/abc, /jobs/%27%20OR%201%3D1, /jobs/<UUID of a deleted job> | "Page not found" page each time, no error page | tests/e2e/test_job_detail.py |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M6-38 | FR-36, NFR-07 | SEC | System | 3 OPEN jobs; keyword `' OR 1=1 --`, then keyword `<script>alert(1)</script>` | No jobs matched (total 0), no error; the keyword is shown back in the search field as text and no script runs; the 3 jobs are unchanged | tests/e2e/test_job_list.py |

## Notes

### Open questions (SRS ambiguities, see `0-basis/srs-questions.md`)

- Q-18 (FR-35): what should a page number above the last page show? TC-M6-09; DEF-507 records the current behaviour.
- Q-19 (FR-39): does the 2.5-second limit also apply to the detail page? The SRS names only the job list, so no detail-page timing case.
- Q-20 (FR-36): is keyword matching case-insensitive? TC-M6-39; other keyword cases use the case of the stored text.
- Q-28 (srs-questions.md): may a guest open the detail page of a CANCELLED or COMPLETED job by direct link? BR-05 covers only lists. No case asserts it.

## Review notes

- date: 2026-12-27, reviewer: Ahmad Hassan
- cases: 33 before, 39 after (no case deleted; 6 added: TC-M6-34 to TC-M6-39)
- per technique after (counted by script): EP 19, BVA 10, UC 2, EG 7, SEC 1

Changes:
- Restructured into one table per technique; the paging boundary table moved from Notes into BVA; filter partitions moved to the top of EP.
- BVA completed: paging had 0, 1, 12, 13 only; added 11 (max−1) and the second-page boundary 24 and 25 (TC-M6-34 to TC-M6-36). FR-39 timing changed from 2400/2600 ms to the exact 3-value set 2499/2500/2501 ms with fake timers (TC-M6-28, new TC-M6-37, TC-M6-27); 2500 ms expects the list because FR-39 says "longer than 2.5 seconds".
- TC-M6-19 split: the SQL payload moved to a new SEC case TC-M6-38 (NFR-07) with a script payload added; TC-M6-19 keeps the LIKE wildcards.
- Added TC-M6-39 for keyword letter case (pending Q-20).
- Expected corrected: TC-M6-08 no longer asserts "shows page 1" (that came from the code; the SRS defines nothing for an invalid page); TC-M6-09 marked pending Q-18; TC-M6-29 reworded and traced to NFR-11; TC-M6-25 also traces to FR-40; TC-M6-22 applicants made PENDING so Q-14 does not matter.
- Local question numbers Q8, Q10, Q11 replaced with the global Q-18, Q-19, Q-20. Local Q9 is now Q-28.
