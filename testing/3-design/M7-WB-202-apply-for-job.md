# WB-202 · applyForJob (lib/actions/application-actions.js)

- module: M7
- owner: Muhammad Gulfam Afzal
- reviewed-by: Ahmad Hassan, 2026-12-27
- function: applyForJob (lib/actions/application-actions.js, build cf034ab)
- basis: SRS §3.7 (FR-40 to FR-44), §4.1 (BR-04, BR-05), §4.2 (VR-40), §8 Table 26 (UC-08)
- related cases: TC-M7-201 to TC-M7-213 (this file); black-box cases for the same function are in `M7-applications.md`

`applyForJob(prevState, formData)` is the server action behind the apply form on `/jobs/<id>`. It checks the session, role and worker profile, validates the cover note and job ID with Zod, then (inside a `try`) checks that the job exists and is OPEN, refuses a duplicate, and creates a PENDING application. The applicant count on job pages is `_count.applications` (for example `app/dashboard/client/page.js:16`), so FR-44's "+1" is met by exactly one new row. Expected results are taken from the SRS. Where UC-08 gives no exact text (A1, A3, the "not found" half of A4), the expected result is "refused with a non-empty error message and nothing saved"; Q-27 asks for the A1/A4 text.

## Code with numbered nodes

Node numbers are in `[n]`. Line numbers are those of the file at build cf034ab.

```js
14 export async function applyForJob(prevState, formData) {
15   const session = await auth();                                              // [1]
17   if (!session                                                               // [2] decision
       || !session.user?.id)                                                    // [3] decision
       return { error: "You must be logged in to apply for jobs." };            // [4]
18   if (session.user.role !== 'WORKER')                                        // [5] decision
       return { error: "Only worker accounts can apply for jobs." };            // [6]
20   const workerProfile = await db.workerProfile.findUnique(...);              // [7]
21   if (!workerProfile)                                                        // [8] decision
       return { error: "Please complete your worker profile before applying." };// [9]
23   const validatedFields = ApplicationSchema.safeParse({ jobId, message });   // [10]
24   if (!validatedFields.success) {                                            // [11] decision
25     const errors = validatedFields.error.flatten().fieldErrors;              // [12]
26     return { error: Object.values(errors).flat()[0]                          // [13] decision (||)
                 /* truthy */                                                   // [14] return first field message
                 || "Invalid input data." };                                    // [15] return fallback
27   }
29   try {
30     const job = await db.job.findUnique(...);                                // [16]
31     if (!job) return { error: "Job not found." };                            // [17] decision, [18] return
32     if (job.status !== 'OPEN')                                               // [19] decision
         return { error: "This job is no longer accepting applications." };     // [20]
34     const existingApplication = await db.application.findUnique(...);        // [21]
37     if (existingApplication) {                                               // [22] decision
38       return { error: existingApplication.status === 'WITHDRAWN'             // [23] decision (?:)
           ? "You withdrew your application for this job earlier."              // [24]
           : "You have already applied to this job." };                         // [25]
39     }
41     await db.application.create({ data: { ..., status: 'PENDING' } });       // [26] throws? (catch)
45     revalidatePath('/dashboard/worker');                                     // [27]
46     revalidatePath(`/jobs/${jobId}`);
47     return { success: "Application submitted successfully!" };
48   } catch (error) {
49     if (error?.code === 'P2002')                                             // [28] decision
         return { error: "You have already applied to this job." };             // [29]
50     console.error("Application error:", error?.code);                        // [30]
51     return { error: "Failed to submit application. Please try again." };
52   }
53 }                                                                            // [31] exit
```

Modelling choices:
- The `try` block can throw from three awaits (nodes 16, 21, 26). Following the project convention (one decision per `catch`), the exception is drawn as a single edge from node 26 into the catch node 28. A throw from node 16 or 21 follows the same catch logic (nodes 28 to 30), so it adds no new decision outcome.
- Optional chaining (`session.user?.id`, `error?.code`) is not counted as a decision under the convention: `session.user` undefined and `session.user.id` undefined both give the same outcome of node 3 (true), and `error` is always an object in practice.

## Control-flow graph

```mermaid
flowchart TD
  N1[1 session = await auth] --> D2{2 !session}
  D2 -- true --> N4[4 return not logged in]
  D2 -- false --> D3{3 !session.user?.id}
  D3 -- true --> N4
  D3 -- false --> D5{5 role !== WORKER}
  D5 -- true --> N6[6 return only workers]
  D5 -- false --> N7[7 find worker profile]
  N7 --> D8{8 !workerProfile}
  D8 -- true --> N9[9 return complete profile]
  D8 -- false --> N10[10 safeParse jobId, message]
  N10 --> D11{11 !success}
  D11 -- true --> N12[12 errors = flatten.fieldErrors]
  N12 --> D13{13 first field message truthy}
  D13 -- true --> N14[14 return first message]
  D13 -- false --> N15[15 return Invalid input data.]
  D11 -- false --> N16[16 try: find job]
  N16 --> D17{17 !job}
  D17 -- true --> N18[18 return Job not found.]
  D17 -- false --> D19{19 status !== OPEN}
  D19 -- true --> N20[20 return no longer accepting]
  D19 -- false --> N21[21 find existing application]
  N21 --> D22{22 existingApplication}
  D22 -- true --> D23{23 status === WITHDRAWN}
  D23 -- true --> N24[24 return withdrew earlier]
  D23 -- false --> N25[25 return already applied]
  D22 -- false --> D26{26 create application}
  D26 -- ok --> N27[27 revalidate, return success]
  D26 -- throws --> D28{28 catch: code === P2002}
  D28 -- true --> N29[29 return already applied]
  D28 -- false --> N30[30 log, return Failed to submit]
  N4 --> X[31 exit]
  N6 --> X
  N9 --> X
  N14 --> X
  N15 --> X
  N18 --> X
  N20 --> X
  N24 --> X
  N25 --> X
  N27 --> X
  N29 --> X
  N30 --> X
```

## Cyclomatic complexity

Convention: each simple condition inside `&&` / `||` counts as one decision, and each `catch` counts as one.

| Method | Working | V(G) |
|---|---|---|
| Decisions + 1 | 11 simple conditions: `!session` (2), `!session.user?.id` (3), `role !== 'WORKER'` (5), `!workerProfile` (8), `!success` (11), `first message \|\| fallback` (13), `!job` (17), `status !== 'OPEN'` (19), `existingApplication` (22), `status === 'WITHDRAWN'` (23), `code === 'P2002'` (28); plus 1 `catch` (26). 12 + 1 | 13 |
| Edges − nodes + 2 | N = 31 (nodes 1 to 31). E = 42: 12 two-way nodes × 2 = 24 out-edges; 6 one-way inner edges (1→2, 7→8, 10→11, 12→13, 16→17, 21→22); 12 return nodes → 31. 24 + 6 + 12 = 42. 42 − 31 + 2 | 13 |

Both methods give V(G) = 13, so 13 independent paths.

## Independent paths

Common prefix A = 1-2-3-5-7-8-10-11; common prefix B = A-16-17-19-21-22.

| Path | Nodes | Input that forces it | Expected | UC-08 flow | Test case |
|---|---|---|---|---|---|
| P1 | 1-2-4-31 | `auth()` returns `null` | Refused with an error message; no profile lookup, nothing saved | A1 | TC-M7-201 |
| P2 | 1-2-3-4-31 | `auth()` returns `{ user: { role: 'WORKER' } }` (no id) | Refused with an error message; nothing saved | A1 | TC-M7-202 |
| P3 | 1-2-3-5-6-31 | session role `JOB_PROVIDER` | Refused with an error message; nothing saved | A1 | TC-M7-203 |
| P4 | 1-2-3-5-7-8-9-31 | `workerProfile.findUnique` → `null` | "Please complete your worker profile before applying."; nothing saved | A2 | TC-M7-204 |
| P5 | A-12-13-14-31 | note "abcdefghi" (9 chars); second call jobId "123" | Validation message shown; job not looked up; nothing saved | A3 | TC-M7-205 |
| P6 | A-12-13-15-31 | schema `safeParse` mocked to fail with empty `fieldErrors` | Refused with an error message; nothing saved | A3 | TC-M7-206 |
| P7 | A-16-17-18-31 | `job.findUnique` → `null` | Refused with an error message; nothing saved | A4 | TC-M7-207 |
| P8 | A-16-17-19-20-31 | job status `CANCELLED` | "This job is no longer accepting applications."; nothing saved | A4 | TC-M7-208 |
| P9 | B-23-25-31 | existing application, status `PENDING` | "You have already applied to this job."; nothing saved | A5 | TC-M7-209 |
| P10 | B-23-24-31 | existing application, status `WITHDRAWN` | "You have already applied to this job."; nothing saved | A5 | TC-M7-210 |
| P11 | B-26-28-29-31 | `application.create` rejects with `code: 'P2002'` | "You have already applied to this job." | A5 (race) | TC-M7-211 |
| P12 | B-26-28-30-31 | `application.create` rejects with `code: 'P1001'` | "Failed to submit application. Please try again." | A6 | TC-M7-212 |
| P13 | B-26-27-31 | all checks pass | "Application submitted successfully!"; one PENDING row created | Main flow | TC-M7-213 |

## White-box (WB)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M7-201 | FR-40, UC-08 | WB | Unit | P1: `auth()` → `null`; valid jobId and 51-char note | Refused with a non-empty error message (UC-08 A1, exact text pending Q-27); worker profile not looked up; no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-202 | FR-40, UC-08 | WB | Unit | P2: `auth()` → session whose user has role WORKER but no id | Refused with a non-empty error message (UC-08 A1); no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-203 | FR-40, UC-08 | WB | Unit | P3: session role JOB_PROVIDER; valid input | Refused with a non-empty error message (UC-08 A1); worker profile not looked up; no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-204 | FR-40, UC-08 | WB | Unit | P4: WORKER session, `workerProfile.findUnique` → `null` | Refused: "Please complete your worker profile before applying." (UC-08 A2); job not looked up; no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-205 | FR-41, VR-40, UC-08 | WB | Unit | P5: worker with profile; (a) note "abcdefghi" (9 chars), (b) jobId "123" with a valid note | Each refused with the validation message (UC-08 A3); job not looked up (step 4 before step 5); no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-206 | FR-41, VR-40, UC-08 | WB | Unit | P6: Zod `safeParse` mocked to fail with no field errors | Refused with a non-empty error message (UC-08 A3); no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-207 | VR-40, UC-08 | WB | Unit | P7: valid input, `job.findUnique` → `null` | Refused with a non-empty error message (UC-08 A4, exact text pending Q-27); duplicate not looked up; no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-208 | FR-42, BR-05, UC-08 | WB | Unit | P8: job status CANCELLED | Refused: "This job is no longer accepting applications." (FR-42, UC-08 A4); no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-209 | FR-43, BR-04, UC-08 | WB | Unit | P9: existing application for (job, worker) with status PENDING | Refused: "You have already applied to this job." (FR-43, UC-08 A5); no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-210 | FR-43, BR-04, UC-08 | WB | Unit | P10: existing application with status WITHDRAWN | Refused: "You have already applied to this job." (FR-43, UC-08 A5); no application created | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-211 | FR-43, BR-04, UC-08 | WB | Unit | P11: no existing row found, but `application.create` rejects with Prisma code P2002 (unique key race) | "You have already applied to this job." (FR-43, UC-08 A5); pages not revalidated | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-212 | UC-08 | WB | Unit | P12: `application.create` rejects with code P1001 | "Failed to submit application. Please try again." (UC-08 A6); pages not revalidated | tests/unit/wb-202-apply-for-job.test.js |
| TC-M7-213 | FR-40, FR-44, UC-08 | WB | Unit | P13: worker with profile, OPEN job, not applied, 51-char note | "Application submitted successfully!" (UC-08 step 7); `application.create` called once with status PENDING (FR-44: applicant count, a `_count` of rows, rises by one); `/dashboard/worker` revalidated | tests/unit/wb-202-apply-for-job.test.js |

## Coverage achieved

From RUN-650: `npx vitest run tests/unit/wb-202-apply-for-job.test.js --coverage --coverage.include='../lib/actions/application-actions.js' --coverage.reportOnFailure --reporter=verbose` (V8). The file also holds `updateApplicationStatus` and `withdrawApplication`, which are out of scope here; the applyForJob figures are sliced from `coverage-final.json` for lines 14–53. Evidence: `evidence/RUN-650-vitest-output.png`, `evidence/RUN-650-coverage-summary.png`.

| Metric | Covered / total | % |
|---|---|---|
| Statement (applyForJob) | 29 / 29 | 100% |
| Branch (applyForJob, V8 branch count) | 22 / 22 | 100% |
| Statement (whole file) | 32 / 76 | 42.1% |
| Branch (whole file) | 22 / 52 | 42.3% |

Unreachable or untestable branches, and what would need mocking to reach them:
- **Node 13 false → node 15 ("Invalid input data.")** is unreachable with the real schema: both fields are in `ApplicationSchema`, so any Zod failure has at least one field message. TC-M7-206 reaches it only by wrapping `z.object` in a `vi.mock('zod')` so the schema's `safeParse` returns `{ success: false }` with empty `fieldErrors`. It is defensive code.
- **Throws from the job lookup (node 16) or the duplicate lookup (node 21)** go through the same catch decision (node 28) as a throw from `create`. They are not separate basis paths; reaching them needs `db.job.findUnique` or `db.application.findUnique` mocked to reject.
- **`error?.code` with `error` null/undefined** (a `throw null`) cannot come from Prisma; it would need a mock that rejects with `undefined`. Not counted as a decision.

## Notes

- TC-M7-210 fails at build cf034ab: the code returns "You withdrew your application for this job earlier." The root cause is already recorded as DEF-602.
- P1 to P3, P5 to P7: the SRS gives no exact text, so the tests check only that an error is returned and nothing is saved. The code's texts ("You must be logged in to apply for jobs.", "Only worker accounts can apply for jobs.", "Message must be at least 10 characters", "Invalid job ID", "Job not found.") are recorded here and in RUN-650 for Q-27, but not used as the oracle.
