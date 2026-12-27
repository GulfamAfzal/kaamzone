# 5 White-Box Testing

## 5.1 Selection of modules

Two functions with the most significant decision logic were selected.

Table: Functions selected for white-box testing

| Function | Module | Reason for selection |
|---|---|---|
| `updateWorkerProfile` (`lib/actions/worker-actions.js`) | M3 Worker Profile | The densest decision logic in the system: session and role checks, validation, CNIC image rules that differ between creating and editing a profile, uniqueness errors, verification reset and clean-up of stored images |
| `applyForJob` (`lib/actions/application-actions.js`) | M7 Applications | The core business flow (UC-08), combining role, worker profile, job status and duplicate-application rules (BR-04, BR-05) |

For each function the control-flow graph was drawn, the cyclomatic complexity V(G) was calculated with two methods (decisions + 1, counting each simple condition in `&&` and `||` and each `catch`; and E − N + 2), a basis of independent paths was derived, one test case was written per path, and statement and branch coverage were measured with Vitest and V8. The numbered source listings are given in Appendix C.

## 5.2 updateWorkerProfile

{{wb:M3-WB-201-update-worker-profile:Control-flow graph}}

{{wb:M3-WB-201-update-worker-profile:Cyclomatic complexity}}

{{wb:M3-WB-201-update-worker-profile:Independent paths}}

{{wb:M3-WB-201-update-worker-profile:Coverage achieved}}

## 5.3 applyForJob

{{wb:M7-WB-202-apply-for-job:Control-flow graph}}

{{wb:M7-WB-202-apply-for-job:Cyclomatic complexity}}

{{wb:M7-WB-202-apply-for-job:Independent paths}}

{{wb:M7-WB-202-apply-for-job:Coverage achieved}}

## 5.4 Summary

Table: White-box results

| Function | V(G) | Independent paths | Tests | Statement coverage | Branch coverage | Failures |
|---|---|---|---|---|---|---|
| `updateWorkerProfile` | 26 | 19 feasible (7 basis paths infeasible) | 19 | 43/43 (100%) | 40/40 (100%) | 2 (DEF-402, DEF-450) |
| `applyForJob` | 13 | 13 | 13 | 29/29 (100%) | 22/22 (100%) | 1 (DEF-602) |
