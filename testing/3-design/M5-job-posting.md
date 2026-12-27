# M5 · Job posting and management

- module: M5
- owner: Muhammad Gulfam Afzal
- reviewed-by: Ahmad Hassan, 2026-12-27
- source: lib/actions/job-actions.js, lib/validations/job.js, lib/data/skills.js, components/forms/JobForm.js, app/dashboard/client/post-job/, app/dashboard/client/jobs/, lib/actions/application-actions.js (status side effects)
- basis: SRS §3 FR-28 to FR-34, FR-67, FR-70; BR-07, BR-10; VR-30 to VR-39; UC-05, UC-06

An Employer with a completed profile posts a job (title, category, location, shift, salary, urgency, description). The server validates it with VR-30 to VR-39, calculates the budget as total days x salary per day (BR-07, VR-37) and saves it as OPEN. The owner manages the job: list, edit while OPEN, close, reopen, complete. Status rules are BR-10; an Administrator may set any status. Unit cases target `JobPostSchema`; integration cases call the server actions with a mocked session and a test database; system cases go through the browser. The SRS gives no per-field messages, so field-level expectations say "a message for <field>"; the form-level text is FR-30's "Please fix the highlighted fields."

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Only a signed-in Employer with a completed profile can post; others get an error message | FR-28 | DT, SEC |
| Form collects all twelve fields and shows the budget; server calculates the budget | FR-29, BR-07, VR-37 | UC, BVA, EG |
| Failed validation shows "Please fix the highlighted fields.", a message per field, keeps values, saves nothing | FR-30 | UC, EP, EG |
| Valid job saved as OPEN with shift fields in their own columns; redirect to Manage Jobs with a published message | FR-31 | UC |
| Title 5–80 characters | VR-30 | BVA, EG |
| Category is one of the nine listed values | VR-31 | EP, EG |
| Province, district, tehsil required | VR-32 | EP, EG |
| Work hours whole number 1–24 | VR-33 | BVA, EP, EG |
| Start time HH:MM 00:00–23:59 | VR-34 | BVA, EP |
| Total days whole number 1–365 | VR-35 | BVA, EP |
| Salary per day 500–100000 PKR | VR-36, BR-07 | BVA, EP |
| Budget not typed; urgency Standard or Urgent | VR-37 | EP, SEC |
| Description 20–1000 characters | VR-38 | BVA |
| Start date required, YYYY-MM-DD, no past dates offered for a new job | VR-39 | EP, BVA, EG |
| Manage Jobs lists own jobs newest first with status, applications, location, budget | FR-32 | EP |
| Owner status changes follow BR-10, each with a message; admin may set any status; others refused | FR-33, FR-34, BR-10 | ST, SEC, EP |
| Edit only while OPEN, same form and rules | FR-67 | ST, EP, UC |
| Complete an IN_PROGRESS job after confirmation; COMPLETED is final and its applications cannot change | FR-70, BR-10 | ST |
| Script and SQL text in job fields is stored and shown as text | NFR-07 | SEC |
| Post a job end to end | UC-05 | UC |
| Edit, close, reopen a job end to end | UC-06 | UC |

## Equivalence partitioning (EP)

Partitions:
- Category (VR-31): valid = each of the nine listed values; invalid = missing (""), value not in the list ("Welding").
- Province, district, tehsil (VR-32): valid = non-empty value; invalid = empty, one class per field. Whether the value must come from the location list is pending Q-17.
- Work hours, total days (VR-33, VR-35): valid = whole number in range (BVA); invalid = non-whole number.
- Salary per day (VR-36): valid = whole PKR in range (BVA); decimal PKR is pending Q-16.
- Start time (VR-34): valid = HH:MM (BVA); invalid = no leading zero, 12-hour format, empty.
- Start date (VR-39): valid = YYYY-MM-DD; invalid = other format, empty.
- Urgency (VR-37): valid = Standard, Urgent; invalid = other value, empty.
- Manage Jobs (FR-32): employer with jobs, employer with no jobs.
- Status request input (FR-34): job ID not a UUID, UUID of no job, status not in the list.
- Edit input (FR-67): invalid field on edit.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M5-15 | VR-31 | EP | Unit | category = each of Construction, Electrical, Plumbing, Cleaning, Driving, Cooking, Gardening, Moving, Other | All nine accepted | tests/unit/job-schema.test.js |
| TC-M5-16 | VR-31, FR-30 | EP | Unit | category = "Welding" (not in list) | Rejected with a message for category | tests/unit/job-schema.test.js |
| TC-M5-17 | VR-31, FR-30 | EP | Unit | category = "" (none chosen) | Rejected with a message for category | tests/unit/job-schema.test.js |
| TC-M5-18 | VR-32 | EP | Unit | province "Punjab", district "Lahore", tehsil "Lahore City" | Accepted | tests/unit/job-schema.test.js |
| TC-M5-19 | VR-32, FR-30 | EP | Unit | province = "" , rest valid | Rejected with a message for province | tests/unit/job-schema.test.js |
| TC-M5-20 | VR-32, FR-30 | EP | Unit | district = "" , rest valid | Rejected with a message for district | tests/unit/job-schema.test.js |
| TC-M5-21 | VR-32, FR-30 | EP | Unit | tehsil = "" , rest valid | Rejected with a message for tehsil | tests/unit/job-schema.test.js |
| TC-M5-29 | VR-33, FR-30 | EP | Unit | workHours = 7.5 (not whole) | Rejected with a message for work hours | tests/unit/job-schema.test.js |
| TC-M5-36 | VR-34, FR-30 | EP | Unit | startTime = 9:00 (no leading zero) | Rejected with a message for start time | tests/unit/job-schema.test.js |
| TC-M5-101 | VR-34, FR-30 | EP | Unit | startTime = "7 PM" (12-hour format) | Rejected with a message for start time | tests/unit/job-schema.test.js |
| TC-M5-102 | VR-34, FR-30 | EP | Unit | startTime = "" (missing) | Rejected with a message for start time | tests/unit/job-schema.test.js |
| TC-M5-43 | VR-35, FR-30 | EP | Unit | totalDays = 2.5 (not whole) | Rejected with a message for total days | tests/unit/job-schema.test.js |
| TC-M5-110 | VR-36 | EP | Unit | salaryPerDay = 750.50 (decimal PKR), rest valid | Pending Q-16: accepted if decimals are allowed ("Number from 500 to 100000"), otherwise rejected with a message for salary per day | tests/unit/job-schema.test.js |
| TC-M5-56 | VR-39 | EP | Unit | startDate = 2027-01-15 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-57 | VR-39, FR-30 | EP | Unit | startDate = 15/01/2027 (wrong format) | Rejected with a message for start date | tests/unit/job-schema.test.js |
| TC-M5-106 | VR-39, FR-30 | EP | Unit | startDate = "" (missing) | Rejected with a message for start date | tests/unit/job-schema.test.js |
| TC-M5-60 | VR-37 | EP | Unit | urgency = Standard; urgency = Urgent | Both accepted | tests/unit/job-schema.test.js |
| TC-M5-61 | VR-37, FR-30 | EP | Unit | urgency = "High" (not in list) | Rejected with a message for urgency | tests/unit/job-schema.test.js |
| TC-M5-108 | VR-37, FR-30 | EP | Unit | urgency = "" (missing) | Rejected with a message for urgency | tests/unit/job-schema.test.js |
| TC-M5-71 | FR-32 | EP | System | Employer A with 3 jobs (OPEN, CANCELLED, IN_PROGRESS; 0, 2, 1 applications, all PENDING or ACCEPTED so Q-14 does not matter) and Employer B with 1 job; A opens Manage Jobs | Exactly A's 3 jobs, newest first, each with its status, application count, location and budget; B's job not listed | tests/e2e/test_manage_jobs.py |
| TC-M5-72 | FR-32 | EP | System | Employer with no jobs opens Manage Jobs | Empty list with no error | tests/e2e/test_manage_jobs.py |
| TC-M5-87 | FR-34 | EP | Integration | Owner; updateJobStatus with jobId = "abc" (not a UUID), status CANCELLED | Refused with a message; no job changed | tests/integration/job-actions.test.js |
| TC-M5-114 | FR-34 | EP | Integration | Owner; updateJobStatus with a random UUID that belongs to no job, status CANCELLED | Refused with a message; no job changed | tests/integration/job-actions.test.js |
| TC-M5-115 | FR-34 | EP | Integration | Owner; own OPEN job; updateJobStatus with status = "DELETED" | Refused with a message; status stays OPEN | tests/integration/job-actions.test.js |
| TC-M5-94 | FR-67, FR-30 | EP | Integration | Owner; OPEN job; updateJob with description 19 chars | "Please fix the highlighted fields." and a message for description; job unchanged | tests/integration/job-actions.test.js |

## Boundary value analysis (BVA)

Ranges (3-value: min−1, min, min+1, max−1, max, max+1):
- Title (VR-30): 5–80 characters, step 1 char: 4, 5, 6, 79, 80, 81.
- Work hours (VR-33): 1–24, step 1: 0, 1, 2, 23, 24, 25.
- Start time (VR-34): 00:00–23:59, step 1 minute: 00:00, 00:01, 23:58, 23:59, 24:00. No value exists below 00:00. Inner minute boundary 12:59 / 12:60.
- Total days (VR-35): 1–365, step 1: 0, 1, 2, 364, 365, 366.
- Salary per day (VR-36, BR-07): 500–100000 PKR, step 1 PKR (the form's step; decimals pending Q-16): 499, 500, 501, 99999, 100000, 100001.
- Description (VR-38): 20–1000 characters: 19, 20, 21, 999, 1000, 1001.
- Start date (VR-39): lower bound = today in the user's local time (yesterday, today, tomorrow); the SRS gives no upper bound, so none is tested. Server-side refusal of a past date is pending Q-11.
- Budget (BR-07, derived): smallest 1 x 500 = 500, largest 365 x 100000 = 36,500,000.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M5-08 | VR-30, FR-30 | BVA | Unit | title = 4 characters "abcd" | Rejected with a message for title | tests/unit/job-schema.test.js |
| TC-M5-09 | VR-30 | BVA | Unit | title = 5 characters "Mason" | Accepted (no title error) | tests/unit/job-schema.test.js |
| TC-M5-10 | VR-30 | BVA | Unit | title = 6 characters | Accepted | tests/unit/job-schema.test.js |
| TC-M5-11 | VR-30 | BVA | Unit | title = 79 characters | Accepted | tests/unit/job-schema.test.js |
| TC-M5-12 | VR-30 | BVA | Unit | title = 80 characters | Accepted | tests/unit/job-schema.test.js |
| TC-M5-13 | VR-30, FR-30 | BVA | Unit | title = 81 characters | Rejected with a message for title | tests/unit/job-schema.test.js |
| TC-M5-23 | VR-33, FR-30 | BVA | Unit | workHours = 0 | Rejected with a message for work hours | tests/unit/job-schema.test.js |
| TC-M5-24 | VR-33 | BVA | Unit | workHours = 1 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-25 | VR-33 | BVA | Unit | workHours = 2 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-26 | VR-33 | BVA | Unit | workHours = 23 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-27 | VR-33 | BVA | Unit | workHours = 24 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-28 | VR-33, FR-30 | BVA | Unit | workHours = 25 | Rejected with a message for work hours | tests/unit/job-schema.test.js |
| TC-M5-31 | VR-34 | BVA | Unit | startTime = 00:00 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-32 | VR-34 | BVA | Unit | startTime = 00:01 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-33 | VR-34 | BVA | Unit | startTime = 23:58 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-34 | VR-34 | BVA | Unit | startTime = 23:59 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-35 | VR-34, FR-30 | BVA | Unit | startTime = 24:00 (one minute past max) | Rejected with a message for start time | tests/unit/job-schema.test.js |
| TC-M5-103 | VR-34 | BVA | Unit | startTime = 12:59 (largest minute) | Accepted | tests/unit/job-schema.test.js |
| TC-M5-104 | VR-34, FR-30 | BVA | Unit | startTime = 12:60 (minute one past max) | Rejected with a message for start time | tests/unit/job-schema.test.js |
| TC-M5-37 | VR-35, FR-30 | BVA | Unit | totalDays = 0 | Rejected with a message for total days | tests/unit/job-schema.test.js |
| TC-M5-38 | VR-35 | BVA | Unit | totalDays = 1 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-39 | VR-35 | BVA | Unit | totalDays = 2 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-40 | VR-35 | BVA | Unit | totalDays = 364 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-41 | VR-35 | BVA | Unit | totalDays = 365 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-42 | VR-35, FR-30 | BVA | Unit | totalDays = 366 | Rejected with a message for total days | tests/unit/job-schema.test.js |
| TC-M5-44 | VR-36, BR-07, FR-30 | BVA | Unit | salaryPerDay = 499 | Rejected with a message for salary per day | tests/unit/job-schema.test.js |
| TC-M5-45 | VR-36, BR-07 | BVA | Unit | salaryPerDay = 500 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-46 | VR-36 | BVA | Unit | salaryPerDay = 501 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-47 | VR-36 | BVA | Unit | salaryPerDay = 99999 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-48 | VR-36 | BVA | Unit | salaryPerDay = 100000 | Accepted | tests/unit/job-schema.test.js |
| TC-M5-49 | VR-36, FR-30 | BVA | Unit | salaryPerDay = 100001 | Rejected with a message for salary per day | tests/unit/job-schema.test.js |
| TC-M5-50 | VR-38, FR-30 | BVA | Unit | description = 19 characters | Rejected with a message for description | tests/unit/job-schema.test.js |
| TC-M5-51 | VR-38 | BVA | Unit | description = 20 characters | Accepted | tests/unit/job-schema.test.js |
| TC-M5-52 | VR-38 | BVA | Unit | description = 21 characters | Accepted | tests/unit/job-schema.test.js |
| TC-M5-53 | VR-38 | BVA | Unit | description = 999 characters | Accepted | tests/unit/job-schema.test.js |
| TC-M5-54 | VR-38 | BVA | Unit | description = 1000 characters | Accepted | tests/unit/job-schema.test.js |
| TC-M5-55 | VR-38, FR-30 | BVA | Unit | description = 1001 characters | Rejected with a message for description | tests/unit/job-schema.test.js |
| TC-M5-59 | VR-39 | BVA | System | Browser clock Asia/Karachi; open post-job at 12:00 and again at 02:00 local; open the date picker | At both times: yesterday (local) is not selectable; today and tomorrow (local) are selectable | tests/e2e/test_post_job.py |
| TC-M5-111 | VR-39 | BVA | Integration | createJob (no form) with startDate = yesterday in Asia/Karachi, rest valid | Pending Q-11: if the server must also refuse past dates, "Please fix the highlighted fields." with a message for start date and nothing saved; otherwise saved as OPEN | tests/integration/job-actions.test.js |
| TC-M5-112 | VR-39 | BVA | Integration | createJob with startDate = today in Asia/Karachi, rest valid | Job saved as OPEN with that start date | tests/integration/job-actions.test.js |
| TC-M5-109 | FR-29, BR-07 | BVA | Integration | Valid form with totalDays 1, salaryPerDay 500 (smallest budget) | Job saved with budget 500 | tests/integration/job-actions.test.js |
| TC-M5-63 | FR-29, BR-07 | BVA | Integration | Valid form with totalDays 365, salaryPerDay 100000 (largest budget) | Job saved with budget 36500000 | tests/integration/job-actions.test.js |

## Decision table (DT)

Who may post (FR-28). Conditions: signed in (Y/N), role (Worker, Employer, Admin), employer profile complete (Y/N), form valid (Y/N). Full table 2 x 3 x 2 x 2 = 24 columns; merged where the outcome is decided earlier ("–" = don't care).

| Rule | Signed in | Role | Profile | Form valid | Action |
|---|---|---|---|---|---|
| R1 | N | – | – | – | Refuse with message, save nothing |
| R2 | Y | Worker | – | – | Refuse with message, save nothing |
| R3 | Y | Admin | – | – | Refuse with message, save nothing |
| R4 | Y | Employer | N | – | Refuse with message, save nothing |
| R5 | Y | Employer | Y | N | "Please fix the highlighted fields.", field messages, save nothing |
| R6 | Y | Employer | Y | Y | Save as OPEN, go to Manage Jobs |

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M5-01 | FR-28, UC-05 | DT | Integration | Rule R1: no session; call createJob with a valid form | Refused with an error message; no Job row created | tests/integration/job-actions.test.js |
| TC-M5-02 | FR-28 | DT | Integration | Rule R2: session role WORKER; call createJob with a valid form | Refused with an error message; no Job row created | tests/integration/job-actions.test.js |
| TC-M5-03 | FR-28 | DT | Integration | Rule R3: session role ADMIN; call createJob with a valid form | Refused with an error message (only Employers post); no Job row created | tests/integration/job-actions.test.js |
| TC-M5-04 | FR-28 | DT | Integration | Rule R4: Employer without employer profile; valid form | Refused with an error message; no Job row created | tests/integration/job-actions.test.js |
| TC-M5-05 | FR-28, FR-30 | DT | Integration | Rule R5: Employer with profile; title = 3 chars, rest valid | "Please fix the highlighted fields." plus a message for title; no Job row created | tests/integration/job-actions.test.js |
| TC-M5-06 | FR-28, FR-31 | DT | Integration | Rule R6: Employer with profile; all fields valid | Job row created with status OPEN and the employer as owner | tests/integration/job-actions.test.js |

## State transition (ST)

States: OPEN (initial), CANCELLED, IN_PROGRESS, COMPLETED (final). Events: close, reopen, accept applicant, mark completed, back to open, edit.

| From | To | Owner | Admin | Case |
|---|---|---|---|---|
| OPEN | CANCELLED | allowed (close) | allowed | TC-M5-73, TC-M5-88 |
| CANCELLED | OPEN | allowed (reopen) | allowed | TC-M5-74, TC-M5-88 |
| OPEN | IN_PROGRESS | only by accepting an applicant | allowed | TC-M5-75, TC-M5-78, TC-M5-82 |
| IN_PROGRESS | COMPLETED | allowed after confirmation | allowed | TC-M5-76, TC-M5-90 |
| IN_PROGRESS | OPEN | allowed (effect on the accepted application pending Q-13) | allowed | TC-M5-77, TC-M5-84 |
| OPEN | COMPLETED | refused | allowed | TC-M5-78, TC-M5-82 |
| CANCELLED | COMPLETED or IN_PROGRESS | refused | allowed | TC-M5-79, TC-M5-82 |
| IN_PROGRESS | CANCELLED | refused | allowed | TC-M5-80 |
| COMPLETED | any | refused | pending Q-12 | TC-M5-81, TC-M5-113 |

Applications of a COMPLETED job cannot change (FR-70): TC-M5-91, TC-M5-116. Edit allowed only in OPEN: TC-M5-93, TC-M5-95. Non-owners are refused from every state (SEC section).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M5-73 | FR-33, BR-10 | ST | Integration | Owner; job OPEN; updateJobStatus status CANCELLED | Status CANCELLED; success message returned | tests/integration/job-actions.test.js |
| TC-M5-74 | FR-33, BR-10 | ST | Integration | Owner; job CANCELLED; status OPEN | Status OPEN; success message returned | tests/integration/job-actions.test.js |
| TC-M5-75 | BR-10, FR-47 | ST | Integration | Owner; job OPEN with a PENDING application; owner sets the application to ACCEPTED | Job status becomes IN_PROGRESS | tests/integration/job-actions.test.js |
| TC-M5-76 | BR-10, FR-70 | ST | Integration | Owner; job IN_PROGRESS; status COMPLETED | Status COMPLETED; success message returned | tests/integration/job-actions.test.js |
| TC-M5-77 | BR-10 | ST | Integration | Owner; job IN_PROGRESS; status OPEN | Status OPEN; success message returned (what happens to the ACCEPTED application is pending Q-13 and not asserted) | tests/integration/job-actions.test.js |
| TC-M5-78 | BR-10, FR-34 | ST | Integration | Owner; job OPEN; status COMPLETED, then status IN_PROGRESS | Both refused with a message; status stays OPEN | tests/integration/job-actions.test.js |
| TC-M5-79 | BR-10, FR-34 | ST | Integration | Owner; job CANCELLED; status COMPLETED, then IN_PROGRESS | Both refused with a message; status stays CANCELLED | tests/integration/job-actions.test.js |
| TC-M5-80 | BR-10, FR-34 | ST | Integration | Owner; job IN_PROGRESS; status CANCELLED | Refused with a message; status stays IN_PROGRESS | tests/integration/job-actions.test.js |
| TC-M5-81 | BR-10, FR-34, FR-70 | ST | Integration | Owner; job COMPLETED; status OPEN, CANCELLED, IN_PROGRESS in turn | All refused with a message; status stays COMPLETED | tests/integration/job-actions.test.js |
| TC-M5-82 | BR-10, FR-34 | ST | Integration | Admin; job OPEN; status COMPLETED; then job CANCELLED to IN_PROGRESS | Both allowed; success message returned | tests/integration/job-actions.test.js |
| TC-M5-113 | BR-10, FR-34, FR-70 | ST | Integration | Admin; job COMPLETED; status OPEN | Pending Q-12: refused with a message and status stays COMPLETED if "COMPLETED is final" wins; allowed with a success message if "An administrator may set any status" wins | tests/integration/job-actions.test.js |
| TC-M5-83 | BR-10, FR-34 | ST | System | Admin signs in and tries to change the status of an employer's job through the UI | A page lets the Administrator set the status; change saved with a message | tests/e2e/test_manage_jobs.py |
| TC-M5-84 | BR-10 | ST | System | Owner opens an IN_PROGRESS job on the manage page | Controls offer Mark completed and moving the job back to OPEN | tests/e2e/test_manage_jobs.py |
| TC-M5-88 | FR-33 | ST | System | Owner closes an OPEN job (confirm dialog OK), then reopens it | After each change a success message is visible and the status badge shows the new status | tests/e2e/test_manage_jobs.py |
| TC-M5-90 | FR-70 | ST | System | Owner clicks Mark completed on an IN_PROGRESS job and presses Cancel in the confirmation; then repeats and presses OK | Cancel: status stays IN_PROGRESS. OK: status COMPLETED with a success message | tests/e2e/test_manage_jobs.py |
| TC-M5-91 | FR-70 | ST | Integration | Job COMPLETED with one ACCEPTED and one PENDING application; owner changes the PENDING one to REJECTED | Refused with a message; application stays PENDING | tests/integration/job-actions.test.js |
| TC-M5-116 | FR-70 | ST | Integration | Job COMPLETED with one ACCEPTED and one PENDING application; the worker of the PENDING one withdraws it | Refused with a message; application stays PENDING ("its applications can no longer change") | tests/integration/job-actions.test.js |
| TC-M5-93 | FR-67, BR-07 | ST | Integration | Owner; OPEN job; updateJob with title changed and totalDays 20, salary 1000 | Job updated; budget 20000; status still OPEN | tests/integration/job-actions.test.js |
| TC-M5-95 | FR-67 | ST | Integration | Owner; updateJob on a CANCELLED, an IN_PROGRESS and a COMPLETED job | Each refused with a message; job unchanged | tests/integration/job-actions.test.js |

## Use case (UC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M5-65 | FR-29, UC-05 | UC | System | Open post-job; check fields; type days 10 and salary 1500 | Form has title, category, province, district, tehsil, work hours, start date, start time, total days, salary per day, urgency, description; budget shows PKR 15,000 without a budget input | tests/e2e/test_post_job.py |
| TC-M5-66 | FR-30, UC-05 | UC | System | Fill the form, then make title 3 chars and description 10 chars; submit | "Please fix the highlighted fields." shown; a message next to title and next to description; all other typed values (incl. location, date, time) still in the form; no new job in Manage Jobs | tests/e2e/test_post_job.py |
| TC-M5-67 | FR-31, UC-05 | UC | Integration | Valid createJob; read the saved row | status OPEN; workHours, startDate, startTime, totalDays, salaryPerDay stored in their own columns with the typed values; description unchanged | tests/integration/job-actions.test.js |
| TC-M5-68 | FR-31, UC-05 | UC | System | Post a valid job in the browser | Taken to Manage Jobs with a message that the job is published; new job at the top | tests/e2e/test_post_job.py |
| TC-M5-92 | FR-67, UC-06 | UC | System | Owner opens Edit on an OPEN job | Same form as posting, filled with the saved values | tests/e2e/test_manage_jobs.py |
| TC-M5-97 | UC-05, FR-28, FR-29, FR-30, FR-31 | UC | Acceptance | Main flow: Employer with profile opens Post a job, fills a valid job, publishes; alternative: first submit with an invalid salary 400, fix it, publish | Invalid submit shows "Please fix the highlighted fields." and keeps values; valid submit lands on Manage Jobs with the published message; job visible on /jobs as OPEN with budget = days x salary | manual |
| TC-M5-98 | UC-05, FR-28 | UC | Acceptance | Exception flow: Employer without profile clicks Post a job | No form is accepted; the employer is told to complete the profile first (a redirect to the profile setup is enough only if Q-15 allows it) | manual |
| TC-M5-99 | UC-06, FR-32, FR-33, FR-67, BR-10 | UC | Acceptance | Employer edits an OPEN job, closes it, sees it vanish from /jobs, reopens it, sees it back | Each step shows a success message; Manage Jobs shows the right status each time | manual |
| TC-M5-100 | UC-06, FR-34 | UC | Acceptance | Exception flows: a second employer tries to close the job; the owner tries to edit it after it is IN_PROGRESS | Both refused with a message | manual |

## Error guessing (EG)

Error guesses: whitespace-only or padded text, wrong letter case, blank location, non-numeric or empty numbers, impossible calendar dates, decimal arithmetic, tampered budget, double submit, database failure.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M5-14 | VR-30, FR-30 | EG | Unit | title = 7 spaces; title = "  abc  " (3 chars after trim) | Both rejected with a message for title (spaces are not characters of a title) | tests/unit/job-schema.test.js |
| TC-M5-105 | VR-31, FR-30 | EG | Unit | category = "plumbing" (listed value in wrong case) | Rejected with a message for category | tests/unit/job-schema.test.js |
| TC-M5-22 | VR-32 | EG | Unit | province = " " (one space), rest valid | Rejected with a message for province (a blank value is not provided; pending Q-17, see SR-508) | tests/unit/job-schema.test.js |
| TC-M5-30 | VR-33, FR-30 | EG | Unit | workHours = "abc"; workHours = "" | Both rejected with a message for work hours | tests/unit/job-schema.test.js |
| TC-M5-58 | VR-39, FR-30 | EG | Integration | createJob with startDate = 2027-02-30 (day does not exist) | Rejected with "Please fix the highlighted fields." and a message for start date; nothing saved (no silent change to 2027-03-02) | tests/integration/job-actions.test.js |
| TC-M5-107 | VR-39, FR-30 | EG | Integration | createJob with startDate = 2027-13-01 (month does not exist) | Rejected with "Please fix the highlighted fields." and a message for start date; nothing saved | tests/integration/job-actions.test.js |
| TC-M5-64 | FR-29, BR-07 | EG | Integration | Valid form with totalDays 3, salaryPerDay 500.10 | Pending Q-16: if decimals are allowed, job saved with budget exactly 1500.30 (no floating-point tail, see SR-509); if not, rejected with a message for salary per day | tests/integration/job-actions.test.js |
| TC-M5-69 | FR-31 | EG | System | Double-click "Publish job" on a valid form | Exactly one job created | tests/e2e/test_post_job.py |
| TC-M5-89 | FR-33 | EG | Integration | Owner; job OPEN; database write fails (mock db.job.update to throw); status CANCELLED | An error message is returned; the action does not throw | tests/integration/job-actions.test.js |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M5-07 | FR-28 | SEC | System | Guest opens /dashboard/client/post-job; Worker opens the same URL | Neither sees the job form; guest is sent to sign in, worker gets no posting form (error message, or a redirect if Q-15 allows it) | tests/e2e/test_post_job.py |
| TC-M5-62 | VR-37, BR-07 | SEC | Integration | Valid form with totalDays 10, salaryPerDay 1500 plus an extra field budget = 1 | Job saved with budget 15000 (extra budget value ignored) | tests/integration/job-actions.test.js |
| TC-M5-70 | NFR-07, FR-31 | SEC | Integration | title = `Fix pipe'); DROP TABLE Job;--`, description containing `<script>alert(1)</script>`, rest valid | Saved and shown as the literal text; no script runs; Job table intact | tests/integration/job-actions.test.js |
| TC-M5-85 | FR-34 | SEC | Integration | Employer B (not owner); job of A OPEN; status CANCELLED | Refused with a message; status unchanged | tests/integration/job-actions.test.js |
| TC-M5-86 | FR-34, FR-16 | SEC | Integration | Worker session, then no session; status CANCELLED on an OPEN job | Both refused with a message; status unchanged | tests/integration/job-actions.test.js |
| TC-M5-96 | FR-67, FR-34 | SEC | Integration | Employer B; updateJob on A's OPEN job; also jobId "abc" | Both refused with a message; job unchanged | tests/integration/job-actions.test.js |

## Notes

### Open questions (SRS ambiguities, see `0-basis/srs-questions.md`)

- Q-11 (VR-39): VR-39 says only that "The form does not offer past dates for a new job". Should the server also refuse a past start date sent without the form? Code accepts it (SR-512). TC-M5-111.
- Q-12 (BR-10): "COMPLETED is final" and "An administrator may set any status" conflict for an admin on a COMPLETED job (SR-511). TC-M5-113.
- Q-13 (BR-10): when the owner moves IN_PROGRESS back to OPEN, what happens to the ACCEPTED application and the shared phone numbers? (SR-513) TC-M5-77 does not assert it.
- Q-14: applicant counts, see M10-dashboards.md. TC-M5-71 avoids WITHDRAWN and REJECTED applications.
- Q-15 (FR-28): "Others get an error message." Is a redirect away from the post-job page acceptable? TC-M5-07, TC-M5-98.
- Q-16 (VR-36): "Number from 500 to 100000" allows decimals, the form only whole PKR (SR-510). TC-M5-110, TC-M5-64.
- Q-17 (VR-32): must province, district and tehsil be values from the location list, and must the district belong to the province? (SR-508) TC-M5-22.

## Review notes

- date: 2026-12-27, reviewer: Ahmad Hassan
- cases: 100 before, 116 after (no case deleted; 16 added: TC-M5-101 to TC-M5-116)
- per technique after (counted by script): EP 25, BVA 42, DT 6, ST 19, UC 9, EG 9, SEC 6

Changes:
- Restructured into one table per technique; the decision table and the state table moved from Notes into the DT and ST sections; partitions and ranges listed at the top of EP and BVA.
- Split cases that bundled several invalid classes, so one failure cannot hide another: TC-M5-17 (new TC-M5-105 for wrong case), TC-M5-36 (new TC-M5-101, TC-M5-102, and the 12:59/12:60 minute boundary as BVA TC-M5-103, TC-M5-104), TC-M5-57 (new TC-M5-106), TC-M5-61 (new TC-M5-108), TC-M5-58 (new TC-M5-107: an impossible month fails differently from an impossible day, DEF-500), TC-M5-87 (new TC-M5-114, TC-M5-115), TC-M5-91 (new TC-M5-116 for the worker withdraw path, DEF-506).
- Technique corrections: TC-M5-63 EP to BVA (largest budget); TC-M5-65, TC-M5-66 EP to UC and TC-M5-92 ST to UC (form and flow checks, not partitions or transitions); TC-M5-70 EG to SEC with NFR-07 added and a script payload added.
- Added missing coverage: smallest budget TC-M5-109; start date lower bound at the server (TC-M5-111 pending Q-11, TC-M5-112); decimal salary TC-M5-110 (pending Q-16); admin on a COMPLETED job TC-M5-113 (pending Q-12); tomorrow added to TC-M5-59.
- Req corrections: TC-M5-75 also traces to FR-47 (accepting sets IN_PROGRESS); TC-M5-86 also FR-16; UC-05/UC-06 added to the UC cases they exercise.
- Expected cells that depend on an open question now say "pending Q-xx" (TC-M5-07, 22, 64, 77, 98, 110, 111, 113). Local question numbers Q1–Q7 replaced with the global IDs Q-11 to Q-17.
