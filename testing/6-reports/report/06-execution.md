# 6 Test Levels and Execution

## 6.1 Execution summary

Test cases were executed in the order static → unit → white-box → integration → system → acceptance → non-functional. Each execution session is recorded as a test run with its date, tester, code baseline, environment and one result per test case. Every result has one of the statuses Pass, Fail, Blocked, Skipped (expected result depends on an open SRS question) or Not executed (outside the risk-based selection).

Table: Results by test level

{{table:levels}}

Of the 400 executed test cases, 375 passed (94%) and 25 failed. The 25 failures correspond to 16 distinct defects.

## 6.2 Unit testing

**Purpose:** verify each validation rule (VR-01 to VR-41) and each decision in the server actions in isolation, with the database, session and framework calls replaced by test doubles. **Scope:** all unit-level test cases of all modules, including the 32 white-box path tests. **Result:** 230 of 238 passed. The failures revealed that blank location values are accepted (DEF-401), that length errors do not name their field (DEF-308, DEF-309), that a stored image is left behind when its pair fails to save (DEF-402), that a duplicate CNIC is reported against the wrong field (DEF-450) and that re-applying after a withdrawal shows the wrong message (DEF-602). All 58 executed job-posting validation cases (VR-30 to VR-39) behaved as specified; 2 more are skipped until SRS questions Q-16 and Q-17 are answered.

## 6.3 Integration testing

**Purpose:** verify that server actions, Prisma and MariaDB work together — unique constraints, status transitions and role checks — without the user interface. **Scope:** the High-priority integration cases of M1, M2, M5 and M7, run against a dedicated test database with only the session simulated. **Result:** 92 of 99 passed. Execution confirmed DEF-303, DEF-500, DEF-502, DEF-506 and DEF-602. The database rejected duplicate applications even when they were submitted in parallel (BR-04).

## 6.4 System testing

**Purpose:** verify the complete running application through its user interface: forms and their messages, redirects, role-based routing and lists. **Scope:** High-priority system cases of M1, M2, M5 and M7, automated with Selenium in Chrome, plus the security checks on the running system. **Result:** 44 of 54 passed; screenshots are kept for every executed case. Execution confirmed DEF-300, DEF-301, DEF-404, DEF-503, DEF-600 and DEF-601.

## 6.5 Acceptance testing

**Purpose:** confirm that each main use case can be completed end to end by its actor. **Scope:** UC-01 Register, UC-02 Sign in and sign out, UC-04 Complete employer profile, UC-05 Post a job, UC-07 Browse and filter jobs and UC-08 Apply for a job, including alternate flows A1 to A5. **Result:** 9 of 9 executed flows passed; UC-07 was blocked because the floating assistant button covered the "Next" page link in the automated browser, although filtering itself worked.

## 6.6 Test runs

Table: Test runs

{{table:runs}}
