# Requirements (test basis)

Every requirement of `docs/Kaamzone_SRS_v1.1.pdf`, copied word for word from its tables by script (149 IDs). This file is the oracle: expected results come from here, never from the code. If this file and the PDF ever disagree, the PDF wins and this file is fixed.

- FR modules and Priority come from the SRS. The **Module** of BR, VR and UC rows is our mapping from the SRS sections and the use-case table; NFRs apply across the system.
- VR numbering has gaps in the SRS itself (no VR-05 to 09, 18 to 19, 26 to 29).
- Detailed use case UC-08 (main and alternate flows) is in SRS §8, Table 26.

## Functional requirements (SRS §3)

| ID | Requirement | Module | Priority |
|---|---|---|---|
| FR-01 | The system shall let a guest register with e-mail, password, password confirmation and a role of either Worker or Employer. | M1 | High |
| FR-02 | The system shall reject a registration that breaks any rule VR-01 to VR-04 and show the first error message. | M1 | High |
| FR-03 | The system shall reject a registration whose e-mail is already registered with the message "Email already in use." | M1 | High |
| FR-04 | The system shall store passwords only as bcrypt hashes with cost factor 12. | M1 | High |
| FR-05 | After a successful registration the system shall show a success message and send the user to the sign-in page. | M1 | Medium |
| FR-06 | The system shall let a registered user sign in with e-mail and password (e- mail is not case sensitive) and then send the user to the dashboard of their role: Administrator to /admin, Worker to /dashboard/worker, Employer to /dashboard/client. | M1 | High |
| FR-07 | For a wrong e-mail or password the system shall show "Invalid email or password." without saying which one was wrong. | M1 | High |
| FR-08 | The system shall refuse sign-in for an account that an administrator has suspended. | M1 | High |
| FR-09 | A signed-in user shall be able to sign out from the navigation bar on any page, on desktop and mobile, after which the sign-in page is shown. | M1 | Medium |
| FR-10 | The registration form shall not offer the Administrator role. | M1 | High |
| FR-11 | A guest who opens any /dashboard page shall be redirected to the sign-in page. | M2 | High |
| FR-12 | A Worker who opens an employer page (/dashboard/client...) shall be redirected to /dashboard/worker, and an Employer who opens a worker page (/dashboard/worker...) shall be redirected to /dashboard/client. An Administrator may open both. | M2 | High |
| FR-13 | Only an Administrator shall be able to open /admin. Other users and guests are sent to sign in. | M2 | High |
| FR-14 | Opening /dashboard shall route an Administrator to /admin, a Worker to /dashboard/worker and an Employer to /dashboard/client. | M2 | Medium |
| FR-15 | A signed-in user who opens /login or /register shall be redirected to /dashboard. | M2 | Low |
| FR-16 | Every server action that changes data shall check the session and role on the server, so a request sent without the user interface is still refused. | M2 | High |
| FR-17 | A Worker shall be able to create a profile with full name, mobile number, CNIC number, province, district, tehsil, one or more skills, payment type, account number, bio and front and back CNIC images, and later edit it. The edit form opens with the saved values. | M3 | High |
| FR-18 | The system shall validate the profile with rules VR-10 to VR-17, show every error next to its field and keep the values already typed. | M3 | High |
| FR-19 | Both CNIC images are required for a new profile. When editing, they are optional, but if one side is replaced both must be uploaded. Each must be a JPG or PNG of at most 5 MB, otherwise "Upload JPG or PNG images up to 5 MB each." is shown. The file content must really be a JPEG or PNG (checked from the file signature), otherwise "The file is not a real JPG or PNG image." is shown. | M3 | High |
| FR-20 | CNIC images shall be saved in a private server folder outside the public web folder. If the profile cannot be saved, the new images shall be deleted, and old images shall be deleted after they are replaced. | M3 | High |
| FR-21 | When a Worker creates the profile, or changes the full name, the CNIC number or the CNIC images, the verification status shall go back to not verified (pending). Changing other fields keeps the status. | M3 | Medium |
| FR-22 | A Worker who has no profile and opens the worker dashboard shall be redirected to the profile page. | M3 | Medium |
| FR-23 | An Employer shall be able to create a profile with full name, CNIC number, mobile number, payment type, account number, province, district, tehsil and front and back CNIC images (same image rules as FR-19), and later edit it with the saved values loaded. | M4 | High |
| FR-24 | The system shall validate the profile with rules VR-20 to VR-25 and show errors next to the fields while keeping the values already typed. | M4 | Medium |
| FR-25 | An Employer has at most one profile. Saving again updates it. Changing the full name, CNIC number or CNIC images sets the profile back to not verified. | M4 | Medium |
| FR-26 | If the CNIC or mobile number is already used by another employer, the profile shall not be saved and an error shall be shown. | M4 | High |
| FR-27 | An Employer without a profile who opens the employer dashboard shall be redirected to the setup page. | M4 | Medium |
| FR-28 | Only a signed-in Employer who has completed the profile shall be able to post a job. Others get an error message. | M5 | High |
| FR-29 | The job form shall collect title, category, province, district, tehsil, work hours per day, start date, start time, total days, salary per day, urgency and description, validated by VR-30 to VR-39. The total budget is shown in the form and calculated by the server as total days times salary per day. | M5 | High |
| FR-30 | If validation fails, the system shall show "Please fix the highlighted fields." with a message next to each wrong field, keep the typed values, and save nothing. | M5 | High |
| FR-31 | A valid job shall be saved with status OPEN, the shift details shall be saved in their own fields, and the Employer shall be taken to Manage Jobs with a message that the job is published. | M5 | High |
| FR-32 | The Manage Jobs page shall list all of the Employer's jobs, newest first, with status, number of applications, location and budget. | M5 | High |
| FR-33 | An Employer shall be able to close an OPEN job (status becomes CANCELLED), and reopen a CANCELLED job (status becomes OPEN). Every change shows a success or error message. | M5 | High |
| FR-34 | Only the job owner or an Administrator shall be able to change a job's status. The owner may only make the changes in BR-10. Any other change, or an invalid job ID, is refused with a message. | M5 | High |
| FR-35 | Anyone, including guests, shall be able to view the list of OPEN jobs, newest first, 12 per page with Previous and Next links and the total number found. | M6 | High |
| FR-36 | The job list shall be filterable by keyword (title or description), category, province, district and tehsil, alone or together. The filters are kept when moving between pages. | M6 | High |
| FR-37 | The job detail page shall show title, status, urgency, total budget, location, shift details (start date, start time, hours per day, days, daily salary), description, number of applicants, the employer's name, whether the employer is verified and the employer's rating. | M6 | High |
| FR-38 | A guest on the job detail page shall see a "Sign in to apply" prompt instead of the application form. | M6 | Medium |
| FR-39 | If loading the job list fails or takes longer than 2.5 seconds, the page shall show an error message instead of crashing. | M6 | Medium |
| FR-40 | Only a signed-in Worker with a completed profile shall be able to apply for a job. | M7 | High |
| FR-41 | The application shall include a cover note of 10 to 500 characters (VR-40). | M7 | High |
| FR-42 | Applications shall be accepted only for jobs with status OPEN. Otherwise the message "This job is no longer accepting applications." is shown. | M7 | High |
| FR-43 | A Worker shall be able to apply to the same job only once. A second attempt shows "You have already applied to this job." | M7 | High |
| FR-44 | A new application shall have status PENDING and the applicant count on the job shall increase by one. | M7 | Medium |
| FR-45 | The worker dashboard shall show the Worker's 10 most recent applications with job title, employer, budget and status, and the total number of applications. | M7 | High |
| FR-46 | The Employer who owns a job shall be able to open an applicants page for it (/dashboard/client/jobs/[id]) showing each applicant's name, location, skills, verification, cover note, date and status. | M7 | High |
| FR-47 | The Employer who owns a job shall be able to set an application's status to PENDING, REVIEWING, SHORTLISTED, INTERVIEW, ACCEPTED or REJECTED. Setting ACCEPTED on an OPEN job changes the job to IN_PROGRESS. Other values, withdrawn applications, closed or completed jobs, and requests from users who do not own the job shall be refused. | M7 | High |
| FR-48 | A signed-in Worker shall be able to save a job from its detail page and remove it again with the same button, with a short confirmation message. | M8 | Medium |
| FR-49 | The saved jobs page shall list the Worker's saved jobs, newest first, with their current status. | M8 | Medium |
| FR-50 | The Save job button shall be shown only to Workers. A request to save a job from any other role shall be refused. | M8 | Low |
| FR-51 | The public workers page shall list only verified workers with active accounts, 12 per page, filterable by name, skill, province, district and tehsil. | M9 | Medium |
| FR-52 | Each worker card shall show name, up to three skills with a "+N more" label, location and a short bio, and shall not show the payment method, mobile number or e-mail. | M9 | Low |
| FR-53 | The worker dashboard shall show the verification status, the real number of matching jobs and up to 20 OPEN jobs in the Worker's province and district whose category matches the Worker's skills (categories Other and Moving match everyone), newest first, plus links to edit the profile and to saved jobs. | M10 | High |
| FR-54 | The employer dashboard shall show the verification status, the number of OPEN jobs, jobs in progress and new (PENDING) applications, and the 6 most recent jobs with their applicant counts. | M10 | Medium |
| FR-55 | The admin panel shall show the total number of users, jobs, applications and worker profiles, and the number of profiles waiting for verification. | M11 | Medium |
| FR-56 | The admin panel shall list accounts, newest first, 20 per page, with e-mail, role, join date and status, and shall allow searching by e-mail. | M11 | Medium |
| FR-57 | An Administrator shall be able to suspend an active account and reactivate a suspended one. | M11 | High |
| FR-58 | An Administrator shall not be able to change the status of their own account. | M11 | High |
| FR-59 | A floating help assistant shall be available on the pages. It sends the question and the current page to the server, which adds the user's role from the session (never from the browser) and asks the n8n workflow. Questions longer than 500 characters are refused, and more than 20 questions per minute from one user get a "Too many messages" reply. Suggested pages are shown as links, and the page does not change by itself. | M12 | Low |
| FR-60 | If the assistant service is not configured, not reachable or slow (more than 8 seconds), the assistant shall answer from its built-in replies and the rest of the page keeps working. Reading replies aloud is off until the user turns it on. | M12 | Medium |
| FR-61 | The system shall provide public Home, About, Contact, FAQ, Terms, Privacy and Community Guidelines pages. | M12 | Low |
| FR-62 | The contact form shall require name, a valid e-mail and a message, and open the visitor's e-mail app with the support address, subject and message filled in. | M12 | Low |
| FR-63 | The Verifications page (/admin/verifications) shall list worker and employer profiles waiting for review with name, CNIC number, mobile number, e- mail, location and both CNIC images. | M11 | High |
| FR-64 | An Administrator shall be able to approve a profile (it becomes verified) or reject it with a reason of 5 to 300 characters. A rejection without a reason is refused. The reason is shown to the user. | M11 | High |
| FR-65 | CNIC images shall be served only through /api/admin/cnic/... and only to Administrators. Any other user or guest receives HTTP 404. | M11 | High |
| FR-66 | Each verified worker shall have a public profile page (/workers/[id]) showing name, location, skills, bio, member since, number of jobs hired for, average rating and recent reviews, without contact or payment details. Unverified or suspended workers show "Page not found". | M9 | Medium |
| FR-67 | The owner shall be able to edit a job while it is OPEN, using the same form and rules as posting. Jobs that are not OPEN cannot be edited. | M5 | High |
| FR-68 | A Worker shall be able to withdraw their application while it is PENDING, REVIEWING, SHORTLISTED or INTERVIEW. Its status becomes WITHDRAWN and it cannot be submitted again. | M7 | Medium |
| FR-69 | After an application is ACCEPTED, the Employer shall see the Worker's mobile number and the Worker shall see the Employer's mobile number. Before that, mobile numbers are not shown. | M7 | High |
| FR-70 | The owner shall be able to mark an IN_PROGRESS job as COMPLETED after asking for confirmation. A COMPLETED job cannot be changed again and its applications can no longer change. | M5 | High |
| FR-71 | After a job is COMPLETED, the Employer and the accepted Worker shall each be able to rate the other once, from 1 to 5 stars, with an optional comment of up to 500 characters. A second review for the same job is refused. | M7 | Medium |
| FR-72 | The navigation bar shall show Sign in and Join for guests, and for a signed- in user a menu for their role (dashboard, profile, saved jobs for Workers, post and manage jobs for Employers, admin panel and verifications for Administrators) plus Sign out. | M2 | Medium |
| FR-73 | If an administrator suspends an account that is already signed in, that user shall be signed out on their next request. | M1 | High |
| FR-74 | The system shall show a friendly "Page not found" page for unknown addresses, a "Something went wrong" page with a Try again button for unexpected errors, and a loading message while a page loads. | M12 | Low |
| FR-75 | Opening a job that does not exist, or with an invalid ID, shall show a "Page not found" page instead of an error. | M6 | Medium |
| FR-76 | The worker profile page and dashboard shall show the verification status: Verified, Pending review, or Rejected with the reason written by the administrator. | M3 | Medium |

## Business rules (SRS §4.1)

| ID | Requirement | Module | Priority |
|---|---|---|---|
| BR-01 | Each account has exactly one role: WORKER, JOB_PROVIDER or ADMIN. The role must be chosen at registration, there is no default. | M1 | |
| BR-02 | An account can have at most one worker profile or one employer profile. | M3, M4 | |
| BR-03 | E-mail addresses, and the mobile and CNIC numbers inside each profile type, must be unique. | M1, M3, M4 | |
| BR-04 | A worker can apply to a given job only once (also enforced by a unique key on job and worker in the database). | M7 | |
| BR-05 | Only jobs with status OPEN accept applications and appear in public job lists. | M6, M7 | |
| BR-06 | Only verified workers appear in the public worker directory. | M9 | |
| BR-07 | The minimum daily salary is PKR 500. The job budget is always total days times salary per day, calculated by the server. | M5 | |
| BR-08 | A suspended account cannot sign in and is signed out on its next request. An administrator cannot suspend their own account. | M1, M11 | |
| BR-09 | Creating a profile, or changing the full name, CNIC number or CNIC images, sets it back to not verified until an administrator approves it. | M3, M4, M11 | |
| BR-10 | Job status changes by the owner: OPEN to CANCELLED, CANCELLED to OPEN, IN_PROGRESS to COMPLETED or OPEN. A job becomes IN_PROGRESS when the owner accepts an applicant. COMPLETED is final. An administrator may set any status. | M5 | |
| BR-11 | Mobile numbers of the worker and employer are shared with each other only after the application is ACCEPTED. | M7 | |
| BR-12 | An application can be withdrawn only by its worker and only before a decision (PENDING, REVIEWING, SHORTLISTED or INTERVIEW). | M7 | |
| BR-13 | Reviews are allowed only after the job is COMPLETED, only between the employer and the accepted worker, once per person per job. | M7 | |

## Validation rules (SRS §4.2)

| ID | Requirement | Module | Priority |
|---|---|---|---|
| VR-01 | E-mail: Valid e-mail format, trimmed and stored in lower case, at most 254 characters. | M1 | |
| VR-02 | Password: 8 to 72 characters, with at least one uppercase letter, one lowercase letter and one digit. | M1 | |
| VR-03 | Confirm password: Must equal the password, otherwise "Passwords do not match". | M1 | |
| VR-04 | Role: Only WORKER or JOB_PROVIDER. | M1 | |
| VR-10 | Full name: 3 to 80 characters. | M3 | |
| VR-11 | Mobile number: Exactly 11 digits starting with 03 (pattern 03XXXXXXXXX). | M3 | |
| VR-12 | CNIC number: Exactly 13 digits, no dashes. | M3 | |
| VR-13 | Province, district, tehsil: Required. | M3 | |
| VR-14 | Skills: At least one skill from the fixed list: Electrician, AC Technician, Plumber, Mason, Carpenter, Painter, Welder, General Labor, Domestic Helper, Driver, Cook, Gardener, Security Guard. | M3 | |
| VR-15 | Payment type: One of JazzCash, EasyPaisa, UPaisa, SadaPay, NayaPay, Bank. | M3 | |
| VR-16 | Account number: 10 to 34 characters. For a wallet it must be 11 digits starting with 03. For Bank it may contain only letters, digits, spaces and dashes (10 to 34). | M3 | |
| VR-17 | Bio: 20 to 500 characters. | M3 | |
| VR-20 | Full name: 3 to 80 characters. | M4 | |
| VR-21 | CNIC number: Exactly 13 digits, no dashes. | M4 | |
| VR-22 | Mobile number: Exactly 11 digits starting with 03. | M4 | |
| VR-23 | Payment type, account number: Same as VR-15 and VR-16: payment type from the shared list, wallet numbers 11 digits starting with 03, bank account or IBAN 10 to 34 letters, digits, spaces or dashes. | M4 | |
| VR-24 | Province, district, tehsil: Required. | M4 | |
| VR-25 | CNIC images: Front and back, JPG or PNG, at most 5 MB each, real image content (same as FR-19). | M4 | |
| VR-30 | Title: 5 to 80 characters. | M5 | |
| VR-31 | Category: One of Construction, Electrical, Plumbing, Cleaning, Driving, Cooking, Gardening, Moving, Other. | M5 | |
| VR-32 | Province, district, tehsil: Required. | M5 | |
| VR-33 | Work hours per day: Whole number from 1 to 24. | M5 | |
| VR-34 | Start time: Start time in 24-hour HH:MM format (00:00 to 23:59). | M5 | |
| VR-35 | Total days: Whole number from 1 to 365. | M5 | |
| VR-36 | Salary per day: Number from 500 to 100000 PKR. | M5 | |
| VR-37 | Budget and urgency: Budget is not typed by the user, it is total days times salary per day. Urgency is Standard or Urgent. | M5 | |
| VR-38 | Description: 20 to 1000 characters. | M5 | |
| VR-39 | Start date: Required, date in YYYY-MM-DD format. The form does not offer past dates for a new job. | M5 | |
| VR-40 | Cover note: 10 to 500 characters. Job ID must be a valid UUID. | M7 | |
| VR-41 | Review: Rating is a whole number from 1 to 5. Comment is optional, at most 500 characters. | M7 | |

## Non-functional requirements (SRS §6)

| ID | Requirement | Module | Priority |
|---|---|---|---|
| NFR-01 | Performance (time behaviour): The public /jobs and /workers pages shall load in under 3 seconds with 50 records in the database. The database query itself is limited to 2.5 seconds. | NFR | |
| NFR-02 | Performance (time behaviour): Submitting an application or a job post shall complete in under 2 seconds for a single user. | NFR | |
| NFR-03 | Performance (capacity): With 20 concurrent users browsing /jobs, the average response time shall stay under 3 seconds and there shall be no server errors (HTTP 5xx). | NFR | |
| NFR-04 | Security (confidentiality): Passwords shall never be stored or logged in plain text, only bcrypt hashes (cost 12). | NFR | |
| NFR-05 | Security (access control): 100% of protected routes and server actions shall refuse users without the right role (no data change and a redirect or error). | NFR | |
| NFR-06 | Security (confidentiality): Uploaded CNIC images shall not be reachable through any public URL (request returns HTTP 404). | NFR | |
| NFR-07 | Security (integrity): Inputs with SQL injection or script payloads shall not change other data or run in the browser. All database access goes through Prisma parameterised queries and React output escaping. | NFR | |
| NFR-08 | Security (secrets): Database credentials and auth secrets shall be read from environment files that are not committed to the repository. | NFR | |
| NFR-09 | Usability: Every rejected form submission shall show a specific message that names the problem, and no form shall fail silently. | NFR | |
| NFR-10 | Usability (compatibility): Pages shall be usable without horizontal scrolling from 360 px (mobile) to 1920 px (desktop) width in current Chrome, Edge and Firefox. | NFR | |
| NFR-11 | Reliability (fault tolerance): If the database is down, the public job and worker pages shall show an error message instead of an unhandled error page. | NFR | |
| NFR-12 | Reliability (data integrity): Duplicate e-mails, CNICs, mobile numbers, applications and saved jobs shall be blocked by unique constraints in the database even if the application check is bypassed. | NFR | |
| NFR-13 | Maintainability: The code shall pass npm run lint with zero errors and npx prisma validate shall succeed. | NFR | |
| NFR-14 | Portability: The system shall install and run on Linux with Node.js 20+ by following the README steps. | NFR | |

## Use cases (SRS §8)

| ID | Requirement | Module | Priority |
|---|---|---|---|
| UC-01 | Register an account (actor: Guest; related: FR-01 to FR-05, VR-01 to VR-04) | M1 | |
| UC-02 | Sign in and sign out (actor: Worker, Employer, Admin; related: FR-06 to FR-09, FR-14, FR- 72) | M1 | |
| UC-03 | Complete worker profile (actor: Worker; related: FR-17 to FR-22, VR-10 to VR-17) | M3 | |
| UC-04 | Complete employer profile (actor: Employer; related: FR-23 to FR-27, VR-20 to VR-25) | M4 | |
| UC-05 | Post a job (actor: Employer; related: FR-28 to FR-31, VR-30 to VR-39) | M5 | |
| UC-06 | Edit, close or reopen a job (actor: Employer, Admin; related: FR-32 to FR-34, FR-67, BR- 10) | M5 | |
| UC-07 | Browse and filter jobs (actor: Everyone; related: FR-35 to FR-39, FR-75) | M6 | |
| UC-08 | Apply for a job (actor: Worker; related: FR-40 to FR-45, VR-40) | M7 | |
| UC-09 | Review applicants and hire a worker (actor: Employer; related: FR-46, FR-47, FR-69, BR- 11) | M7 | |
| UC-10 | Save and unsave a job (actor: Worker; related: FR-48 to FR-50) | M8 | |
| UC-11 | Find verified workers and view a profile (actor: Everyone; related: FR-51, FR-52, FR-66) | M9 | |
| UC-12 | Suspend or reactivate an account (actor: Admin; related: FR-55 to FR-58, FR-73) | M11 | |
| UC-13 | Ask the help assistant (actor: Everyone; related: FR-59, FR-60) | M12 | |
| UC-14 | Verify or reject an identity (actor: Admin; related: FR-63 to FR-65, FR-76, BR- 09) | M11 | |
| UC-15 | Withdraw an application (actor: Worker; related: FR-68, BR-12) | M7 | |
| UC-16 | Complete a job and leave reviews (actor: Employer, Worker; related: FR-33, FR-70, FR-71, BR- 13, VR-41) | M7 | |

## Out of scope (SRS §7.2)

Not tested as features: online payments and escrow, password reset, e-mail verification, in-app messaging, notifications, interview scheduling, audit logs, cloud storage and malware scanning of uploads. The `Payment` table exists but no feature writes to it. Legal pages are placeholder text.

## System under test

- Code: `main`, commit `cf034ab` (SRS document control). The unfixed snapshot the SRS calls `v0.1.0-sut` is commit `84e727c` (not tagged yet).
- Environment: Linux, Node.js 20+, MySQL 8+ or MariaDB 10.6+ (SRS §2.4).
