# 9 Quality Evaluation of the System Under Test

## 9.1 Functional quality

The evaluation combines test outcomes, requirement coverage, static findings, defects and structural coverage.

Table: Functional quality by module

| Module | Evidence | Assessment |
|---|---|---|
| M1 Registration and authentication | Unit, integration, system and acceptance tests; DEF-303, DEF-308 | **Good.** All registration rules hold and passwords are hashed correctly; two message defects |
| M2 Access control | Role × route and role × action decision tables; 32/32 and 25/25 refusals; DEF-300, DEF-301, DEF-304 | **Strong** on security — no unauthorised access found; two redirect rules deviate from the SRS |
| M3, M4 Worker and employer profiles | 95 unit tests; white-box testing of `updateWorkerProfile` with 100% branch coverage; DEF-401 to DEF-404, DEF-450 | **Fair.** Field validation is solid; CNIC upload edge cases and error placement account for five defects |
| M5 Job posting and management | 60 unit tests: 58 pass, 2 skipped (pending Q-16, Q-17); integration and system tests; DEF-500 to DEF-506 | **Fair.** Every tested validation boundary is correct; date handling, status feedback and two missing controls are weak (seven defects, the most of any module) |
| M6 Job browsing | System tests; NFR-01 and NFR-03 | **Good.** Fast and correct; one paging edge case (DEF-507) |
| M7 Applications | Unit tests; white-box testing of `applyForJob` with 100% branch coverage; integration tests; acceptance test of UC-08 | **Good** logic — the duplicate rule holds even under parallel requests; three message defects and one rule gap (DEF-506) |
| M8–M12 | Static review; unit and integration tests where designed | **Partly verified** at system level (risk-based selection); one security weakness in the assistant (DEF-605) |

94% of the executed test cases pass, and no failure prevents a worker or an employer from completing a core flow. Most failures concern what the user is told rather than what the system does.

## 9.2 Non-functional quality

- **Security of the running application is a clear strength:** all access-control, password-storage, injection and secret-handling checks pass, and CNIC images are served only to administrators.
- **Security of the code repository is the most serious weakness:** identity images remain accessible in the repository history (DEF-201).
- **Performance is very good for normal use:** pages respond in about 50 ms and actions in about 25 ms; 50 concurrent users see a P90 below 0.25 s. Capacity is reached at about 100 users, and simultaneous sign-ins block the server (DEF-202).
- **Portability is weak:** the documented installation fails on Linux (DEF-305 to DEF-307).

## 9.3 Strengths and weaknesses

Table: Strengths and weaknesses

| Strengths | Weaknesses |
|---|---|
| Correct, consistent server-side validation of every specified boundary | User feedback: missing or non-SRS success and error messages (11 defects) |
| Strong access control and protection of identity images in the application | Identity images exposed in the repository history (DEF-201) |
| Database-level integrity: unique keys block duplicates under concurrent requests | Date and upload edge cases (DEF-402, DEF-403, DEF-450, DEF-500, DEF-501) |
| Fast response times, far inside the SRS targets | Sign-in under concurrency (DEF-202) and installation on Linux (DEF-305) |

## 9.4 Overall judgement

Kaamzone is a functionally sound core marketplace whose running application is secure and fast. Its quality is good for a first release, with medium-severity debt in user feedback and input robustness. It is **not yet ready for deployment**: the personal-data exposure in the repository (DEF-201) and the failing Linux installation (DEF-305) must be resolved first, and the P2 defects should be fixed before real users rely on the system's messages.

## 9.5 Recommendations

1. Remove the CNIC images from the history of every branch and ask the hosting service to purge cached copies (DEF-201).
2. Make all migrations use consistent table names and test the installation on Linux; give cross-platform README steps (DEF-305 to DEF-307).
3. Hash passwords with a native bcrypt or argon2 implementation that runs off the main thread, and rate-limit sign-in (DEF-202).
4. Show each action's result message after redirects, align all messages with the SRS, and give every length limit a field-specific message (DEF-308, DEF-309, DEF-503, DEF-600 to DEF-602).
5. Validate real calendar dates in local time, delete the first image when the second fails, check file sizes before upload, and read the duplicate field from the database error correctly (DEF-402, DEF-403, DEF-450, DEF-500, DEF-501).
6. Block withdrawal on completed jobs, add the missing job-status controls, and key the assistant rate limit on a value the client cannot forge (DEF-504 to DEF-506, DEF-605).
7. In the next test cycle, execute the 318 remaining test cases and NFR-10 with the existing automated suites, and run them on every change as a regression check.
