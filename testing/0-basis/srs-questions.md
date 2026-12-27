# Open questions about SRS v1.1

Ambiguities found during static review and test design (2026-12-27). Each needs an answer from the SRS author (the team) before the affected test cases can have a firm expected result. Answer a row by filling **Answer**, then update the affected design files. Details are in each design file's Notes and in the `2-static/review-*.md` files.

| ID | Module | Question | Affects | Answer |
|---|---|---|---|---|
| Q-01 | M1 | Is the 72 limit in VR-02 counted in characters or bytes? (bcrypt only uses the first 72 bytes.) | VR-02 | |
| Q-02 | M1 | Which message should a suspended account see at sign-in? | FR-08, BR-08 | |
| Q-03 | M1, M11 | After an account is reactivated, may an old session cookie sign the user back in without a new sign-in? | FR-57, FR-73 | |
| Q-04 | M2 | Does "an Administrator may open both" (FR-12) cover every page under `/dashboard/worker` and `/dashboard/client`? | FR-12, DEF-301 | |
| Q-05 | M11 | May the verification queue (FR-63) be capped or paged? | FR-63, DEF-302 | |
| Q-06 | M3, M4 | Is "5 MB" 5,000,000 or 5,242,880 bytes? (Cases assume 5,242,880.) | FR-19, VR-25 | |
| Q-07 | M3 | Do leading and trailing spaces count toward the bio length (20–500)? | VR-17 | |
| Q-08 | M3, M4, M11 | Can an administrator approve a Rejected profile directly? | FR-64, FR-76 | |
| Q-09 | M3, M4 | What exact error wording should VR-10 to VR-25 and FR-26 show? | VR-10–VR-25, FR-26 | |
| Q-10 | M3, M4 | UC-03 and UC-04 have no detailed flows. Which exception flows are required? | UC-03, UC-04 | |
| Q-11 | M5 | Should the server also refuse a past start date, or only the form? | VR-39 | |
| Q-12 | M5 | BR-10 says both "COMPLETED is final" and "an administrator may set any status". Can an admin change a COMPLETED job? | BR-10 | |
| Q-13 | M5, M7 | What happens to the accepted application when an IN_PROGRESS job goes back to OPEN? | BR-10, FR-47 | |
| Q-14 | M5, M7 | Do applicant counts include WITHDRAWN and REJECTED applications? | FR-32, FR-37, FR-44 | |
| Q-15 | M5 | Is a redirect enough for FR-28's "Others get an error message"? | FR-28 | |
| Q-16 | M5 | Are decimal daily salaries allowed (e.g. 500.50)? | VR-36 | |
| Q-17 | M5 | Must province, district and tehsil come from the location list, or is any non-empty text valid? | VR-32 | |
| Q-18 | M6 | What should a page number past the last page show? | FR-35, DEF-507 | |
| Q-19 | M6 | Does the 2.5 s limit apply to the job detail page too? | FR-39 | |
| Q-20 | M6 | Is keyword search case-insensitive? | FR-36 | |
| Q-21 | M10 | Should PENDING applications on cancelled jobs count on the employer dashboard? | FR-54 | |
| Q-22 | M10 | How do worker skills map to job categories for "matching jobs"? | FR-53 | |
| Q-23 | M7 | Do leading and trailing spaces count toward the cover note length (10–500)? | VR-40 | |
| Q-24 | M7 | Can an employer accept more than one worker for a job? If so, what does "once per person per job" mean for reviews? | FR-47, BR-13 | |
| Q-25 | M7 | Is ACCEPTED final while the job is IN_PROGRESS? | FR-47 | |
| Q-26 | M7 | Can a worker withdraw after the employer closes (CANCELLED) the job? | FR-68, BR-12 | |
| Q-27 | M7 | UC-08 alternate flows A1 and A4 give no exact error text. What should they say? | UC-08 | |
| Q-28 | M6 | May a guest open the detail page of a CANCELLED or COMPLETED job by direct link? BR-05 only covers lists. | BR-05, FR-37 | |
| Q-29 | M11 | Is the admin panel's e-mail search case-insensitive (e.g. does `WORKER@TEST` find worker@test...)? | FR-56 | |
| Q-30 | M8 | Does "newest first" in FR-49 mean newest saved or newest posted? | FR-49 | |
| Q-31 | M9 | Do the worker directory filters stay applied when moving between pages? (FR-51 does not say; FR-36 says so for jobs.) | FR-51 | |
