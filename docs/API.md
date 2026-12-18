# Server interface

Kaamzone currently uses authenticated Next.js server actions rather than public REST endpoints.

| Action | Input | Authorization | Result |
|---|---|---|---|
| `registerUser` | email, password, role | Public | Creates a worker or employer account |
| `authenticate` | email, password | Public | Starts a session and returns the account role |
| `createClientProfile` | identity, phone, payment, location | Employer | Creates the employer profile |
| `updateWorkerProfile` | identity, skills, location, verification files | Worker | Creates or updates the worker profile |
| `createJob` | job, shift, budget, location | Employer with profile | Publishes an open job |
| `applyForJob` | job ID, cover note | Worker with profile | Creates one application |
| `updateApplicationStatus` | application ID, allowed status | Owning employer | Updates applicant progress |

Server actions return `{ error }`, `{ fieldErrors }`, or `{ success }` objects where the UI needs feedback. Redirecting actions navigate only after a successful write. A future external/mobile API should add versioned route handlers with the documented `{ success, message, data, errors }` envelope.
