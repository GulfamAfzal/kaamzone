# 4 Black-Box Test Design

## 4.1 Techniques

Test conditions were derived from the SRS for every module and turned into test cases with the technique that fits each requirement. Each test case records its requirement IDs, technique, test level, input or steps, expected result and the automated test that implements it.

Table: Black-box techniques applied

| Technique | Where it was applied |
|---|---|
| Equivalence partitioning (EP) | Inputs with classes of values: roles, categories, payment types, skills, file types, date and time formats |
| Boundary value analysis (BVA) | Every bounded input, with three-value analysis (min−1, min, min+1, max−1, max, max+1): text lengths, salary, hours, days, file size, paging limits, rate limits |
| Decision table (DT) | Combinations of conditions: who may post a job or apply, role × route access, account suspension, image rules on create and edit |
| State transition (ST) | Objects with a life cycle: job status, application status, account status, identity verification |
| Use case (UC) | Main and alternate flows of UC-01 to UC-16 |
| Error guessing (EG) | Empty, whitespace-only and malformed input, double submission, fake images, concurrent requests |
| Security (SEC) | Role checks on direct server-action calls, injection payloads, access to private files |

## 4.2 Coverage

731 test cases were designed: EP 192, BVA 169, ST 85, EG 72, DT 70, SEC 56, UC 46, white-box 32 and smoke 9. Every requirement of the twelve functional modules is covered by at least one test case.

Table: Requirement coverage and test cases by module

{{table:coverage-modules}}

## 4.3 Examples

The following excerpts from module M5 (Job Posting) show how each technique was applied. The complete designs for all modules are in `testing/3-design/`.

### 4.3.1 Equivalence partitioning

{{section:M5-job-posting:EP:4}}

### 4.3.2 Boundary value analysis

{{section:M5-job-posting:BVA:6}}

### 4.3.3 Decision table

{{section:M5-job-posting:DT:6}}

### 4.3.4 State transition

{{section:M5-job-posting:ST:4}}

### 4.3.5 Use case

The detailed use case UC-08 (Apply for a job) has a main flow and six alternate flows (A1 to A6). Each flow has its own test case.

{{section:M7-applications:UC:6}}
