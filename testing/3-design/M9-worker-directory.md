# M9 · Worker Directory

- module: M9
- owner: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- source: app/workers/page.js, app/workers/[id]/page.js, components/Pagination.js, components/LocationSelect.js, prisma/schema.prisma (WorkerProfile, User, Review)
- basis: SRS §3.9 (FR-51, FR-52, FR-66), §4.1 (BR-06), §8 (UC-11)

The public directory `/workers` lists verified workers with active accounts, 12 per page, filterable by name, skill, province, district and tehsil. Each card shows name, up to three skills with "+N more", location and a short bio, never contact or payment data. `/workers/[id]` is the public profile of a verified worker, without contact or payment details. Unverified or suspended workers show "Page not found". Static review found no contradiction in this module. SR-613 (out-of-range page) is a note for exploratory testing.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Only verified workers with active accounts are listed | FR-51, BR-06 | EP |
| 12 cards per page, paging boundaries | FR-51 | BVA |
| Filters by name, skill, province, district, tehsil, alone and combined | FR-51 | EP |
| Card content: name, ≤3 skills plus "+N more", location, bio; no payment, mobile or e-mail | FR-52 | BVA, EP, SEC |
| Profile page fields; no contact or payment details | FR-66 | EP, SEC |
| Unverified, rejected, suspended or unknown worker → "Page not found" | FR-66, BR-06 | EP, EG |
| Filter input with SQL characters | FR-51, NFR-07 | EG |
| End-to-end use case | UC-11 | UC |

## Equivalence partitioning (EP)

Partitions:
- Worker visibility in the list and on the profile page (BR-06, FR-51, FR-66): valid verified + active (TC-M9-01, 23); invalid unverified pending (TC-M9-31, 25), rejected (TC-M9-32, 33), verified + suspended (TC-M9-29, 26). Each invalid class has its own case.
- Filters (FR-51): name (TC-M9-09), skill (TC-M9-10), province (TC-M9-11), province + district (TC-M9-12), province + district + tehsil (TC-M9-13), combined skill + district (TC-M9-14), filter matching nobody (TC-M9-15), filter matching only a hidden worker (TC-M9-16), filter kept across pages (TC-M9-08).
- Extra skills label (FR-52): one extra skill (BVA section), several extra skills (TC-M9-34).
- Profile with and without reviews (FR-66): TC-M9-23, TC-M9-28.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M9-01 | FR-51, BR-06 | EP | System | Seed one verified worker with an active account; open /workers | The worker is listed | tests/e2e/test_worker_directory.py |
| TC-M9-31 | FR-51, BR-06 | EP | System | Seed one worker whose profile is not verified yet (pending); open /workers | The worker is not listed | tests/e2e/test_worker_directory.py |
| TC-M9-32 | FR-51, BR-06 | EP | System | Seed one worker whose verification was rejected; open /workers | The worker is not listed | tests/e2e/test_worker_directory.py |
| TC-M9-29 | FR-51, BR-06 | EP | System | Admin suspends a listed verified worker; reload /workers | The worker is no longer listed | tests/e2e/test_worker_directory.py |
| TC-M9-08 | FR-51 | EP | System | 13 verified Electricians in Lahore plus 5 Plumbers; filter skill = Electrician, then go to page 2 | Page 2 is still filtered (1 Electrician card); no Plumbers on either page (pending Q-31) | tests/e2e/test_worker_directory.py |
| TC-M9-09 | FR-51 | EP | System | Filter name = part of one worker's name (e.g. "Akram") | Only workers whose name contains it are listed | tests/e2e/test_worker_directory.py |
| TC-M9-10 | FR-51 | EP | System | Filter skill = "Plumber" | Only workers with skill Plumber are listed | tests/e2e/test_worker_directory.py |
| TC-M9-11 | FR-51 | EP | System | Filter province = Punjab | Only workers in Punjab | tests/e2e/test_worker_directory.py |
| TC-M9-12 | FR-51 | EP | System | Filter province = Punjab, district = Lahore | Only workers in Lahore district | tests/e2e/test_worker_directory.py |
| TC-M9-13 | FR-51 | EP | System | Filter province, district and tehsil = Lahore City | Only workers in that tehsil | tests/e2e/test_worker_directory.py |
| TC-M9-14 | FR-51 | EP | System | Combined: skill = Electrician and district = Lahore | Only Electricians in Lahore | tests/e2e/test_worker_directory.py |
| TC-M9-15 | FR-51 | EP | System | Name filter that matches nobody ("Zzzz") | No worker cards | tests/e2e/test_worker_directory.py |
| TC-M9-16 | FR-51, BR-06 | EP | System | Name filter matching only an unverified worker's name | No worker cards (unverified stays hidden under filters too) | tests/e2e/test_worker_directory.py |
| TC-M9-21 | FR-52 | EP | System | Worker with a bio and a location | The card shows name, location and a short bio | tests/e2e/test_worker_directory.py |
| TC-M9-34 | FR-52 | EP | System | Worker with 6 skills | 3 skills shown and "+3 more" | tests/e2e/test_worker_directory.py |
| TC-M9-23 | FR-66 | EP | System | Open /workers/[id] of a verified active worker hired for 2 jobs with 2 reviews (4 and 5 stars) | Shows name, location, skills, bio, member since, jobs hired for = 2, average rating 4.5, and the recent reviews | tests/e2e/test_worker_profile.py |
| TC-M9-28 | FR-66 | EP | System | Verified worker with no reviews and no hires | Jobs hired for 0; no reviews listed; no average rating shown as a number | tests/e2e/test_worker_profile.py |
| TC-M9-25 | FR-66, BR-06 | EP | System | Open /workers/[id] of an unverified (pending) worker | "Page not found" | tests/e2e/test_worker_profile.py |
| TC-M9-33 | FR-66, BR-06 | EP | System | Open /workers/[id] of a worker whose verification was rejected | "Page not found" | tests/e2e/test_worker_profile.py |
| TC-M9-26 | FR-66 | EP | System | Open /workers/[id] of a verified worker whose account is suspended | "Page not found" | tests/e2e/test_worker_profile.py |

## Boundary value analysis (BVA)

Boundaries:
- Cards per page (FR-51), 12 per page: number of listed workers n ∈ {0, 11, 12, 13, 24, 25}, giving 0 or 1, 1, 1, 2, 2 and 3 pages. FR-51 says nothing about `page` values out of range (0, negative, past the last page, text), so no expected result is asserted for them; they are left to exploratory testing (SR-613, Q-18 asks the same for jobs).
- Skills shown on a card (FR-52), up to three: 2, 3, 4 skills. There is no lower boundary to test below 1 (VR-14 requires at least one skill).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M9-02 | FR-51 | BVA | System | 0 verified active workers; open /workers | No worker cards; no link to a next page | tests/e2e/test_worker_directory.py |
| TC-M9-03 | FR-51 | BVA | System | 11 verified active workers; open /workers | 11 cards; a single page (no next page) | tests/e2e/test_worker_directory.py |
| TC-M9-04 | FR-51 | BVA | System | Exactly 12 verified active workers | 12 cards on page 1; no second page | tests/e2e/test_worker_directory.py |
| TC-M9-05 | FR-51 | BVA | System | 13 verified active workers; open page 1, then page 2 | Page 1: 12 cards; page 2: 1 card; 2 pages in total | tests/e2e/test_worker_directory.py |
| TC-M9-06 | FR-51 | BVA | System | 24 verified active workers | 2 pages of 12; no third page | tests/e2e/test_worker_directory.py |
| TC-M9-07 | FR-51 | BVA | System | 25 verified active workers; open page 3 | 3 pages; page 3 has 1 card | tests/e2e/test_worker_directory.py |
| TC-M9-20 | FR-52 | BVA | System | Worker with 2 skills | Both skills shown; no "+N more" label | tests/e2e/test_worker_directory.py |
| TC-M9-18 | FR-52 | BVA | System | Worker with 3 skills | All 3 skills shown; no "+N more" label | tests/e2e/test_worker_directory.py |
| TC-M9-19 | FR-52 | BVA | System | Worker with 4 skills | 3 skills shown and "+1 more" | tests/e2e/test_worker_directory.py |

## Use case (UC)

UC-11 has no detailed flow in the SRS: main flow only.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M9-30 | UC-11, FR-51, FR-52, FR-66 | UC | Acceptance | Guest opens Find workers, filters by skill and district, opens a card's profile | A filtered list of verified workers only; the profile shows the public fields only, without contact or payment details | tests/e2e/test_worker_directory.py |

## Error guessing (EG)

Error guesses: SQL and wildcard characters in the name filter; profile addresses that do not exist.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M9-17 | FR-51, NFR-07 | EG | System | Name filter = "' OR 1=1 --", then = "%" | No error page; only workers whose name really contains the text are listed (none for these values) | tests/e2e/test_worker_directory.py |
| TC-M9-27 | FR-66 | EG | System | Open /workers/does-not-exist, then /workers/ followed by a well-formed id that matches no worker | "Page not found" both times; no error page | tests/e2e/test_worker_profile.py |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M9-22 | FR-52 | SEC | System | Worker with fake mobile 03001112233, e-mail w1@test.local, payment JazzCash 03001112233; search the /workers HTML and RSC payload | None of the mobile number, e-mail, payment type or account number appear | tests/e2e/test_worker_directory.py |
| TC-M9-24 | FR-66 | SEC | System | Same worker as TC-M9-22; open /workers/[id] and search the HTML and payload | No mobile number, e-mail, CNIC or payment details | tests/e2e/test_worker_profile.py |

## Notes

- Visibility partitions (BR-06, FR-51, FR-66): verified + active (shown), unverified pending (hidden), rejected (hidden), verified + suspended (hidden).
- FR-51 does not say in words that filters are kept when paging (FR-36 says so for jobs). TC-M9-08 expects it because a paged filtered list that loses its filter no longer lists the filtered result; if the team disagrees, it becomes an SRS question.
- All contact data in examples is fake.

## Review notes

- date: 2026-12-27
- reviewer: Muhammad Gulfam Afzal
- cases: 30 before → 34 after (4 added, none deleted)

Changes:
- Restructured into one section per technique (EP, BVA, UC, EG, SEC); partitions and boundaries moved from Notes to the top of EP and BVA.
- TC-M9-01 tested three invalid visibility classes in one case, so one failure could hide another. It now covers only the valid class; added TC-M9-31 (pending) and TC-M9-32 (rejected) for the list, with TC-M9-29 covering suspended.
- Added TC-M9-33: a rejected worker's profile page ("Page not found"); only unverified, suspended and unknown were covered.
- Added TC-M9-34: "+N more" with more than one extra skill (6 skills → "+3 more").
- TC-M9-27: "/workers/ plus a random cuid" was unclear and could be read as the list page; now states a well-formed id that matches no worker.
- TC-M9-28: "no average rating" made observable ("not shown as a number").
- Req: added NFR-07 to TC-M9-17.
