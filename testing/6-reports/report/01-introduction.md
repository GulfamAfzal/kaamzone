# 1 Introduction

## 1.1 Purpose

This report presents the testing of Kaamzone carried out for the CSC-422 Software Testing Complex Computing Problem. It describes how the system was tested, the results obtained, the defects found, and an evidence-based judgement of the system's quality. It consolidates the test documentation required by ISO/IEC/IEEE 29119-3: the test plan, test specification, test data and environment information, execution log, incident reports and test completion report.

## 1.2 System under test

Kaamzone is a web marketplace that connects households, shops and small contractors in Pakistan with daily-wage and skilled workers. Guests register as a Worker or an Employer. Workers build an identity-verified profile (CNIC images, skills, location) and apply for jobs; Employers post jobs, review applicants and hire; an Administrator verifies identities and can suspend accounts. A help assistant answers common questions.

Table: System under test

| Item | Details |
|---|---|
| Application | Kaamzone, version 0.1.0 |
| Code baseline | Branch `main`, commit `cf034ab` (unchanged throughout testing) |
| Technology | Next.js 16, React 19, NextAuth 5, Prisma 7, MariaDB |
| Requirements | Software Requirements Specification v1.1: 149 requirements (76 functional, 13 business rules, 30 validation rules, 14 non-functional, 16 use cases) in 12 modules |
| Repository | https://github.com/GulfamAfzal/kaamzone (test package in the `testing/` folder) |

## 1.3 Scope

All twelve functional modules (M1 Registration and Authentication to M12 Assistant and Information Pages) and the non-functional requirements NFR-01 to NFR-14 are in scope. Out of scope, as defined in SRS §7.2: online payments and escrow, password reset, e-mail verification, messaging, notifications, interview scheduling, audit logs, cloud storage and malware scanning. Fixing defects is not part of this project: defects are detected, recorded and handed to the developer.

## 1.4 Team and responsibilities

Table: Team and responsibilities

| Member | Registration No. | Responsibilities |
|---|---|---|
| Ahmad Hassan | NUM-BSCS-2023-25 | Test planning and documentation; static review; test design and execution for M1, M2, M8, M9, M11 and M12; integration, system and acceptance testing; security testing |
| Muhammad Gulfam Afzal | NUM-BSCS-2023-31 | Test design and unit testing for M3 to M7 and M10; white-box testing; performance, load and reliability testing with Apache JMeter |

Each member reviewed the other's test designs and defect reports before they were accepted.

## 1.5 References

- Kaamzone Software Requirements Specification, version 1.1.
- ISO/IEC/IEEE 29119-3:2021, Software and systems engineering — Software testing — Part 3: Test documentation.
- CSC-422 Complex Computing Problem description, Namal University, 2026.
- ISTQB Certified Tester Foundation Level syllabus (test process and test design techniques).
