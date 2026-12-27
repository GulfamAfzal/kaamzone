# Static review checklist

Use per file or module. Each "no" is a finding in `2-static/review-log.md`.

## Requirements (SRS)
- [ ] Each requirement is testable (has a measurable expected result)
- [ ] No two requirements contradict each other
- [ ] Every input has its valid range, format and error message stated

## Validation (Zod schemas, server actions)
- [ ] Every limit in the SRS (length, range, format) is enforced on the **server**, not only in the form
- [ ] Format checks use the right rule (digits-only regex vs length only)
- [ ] Values the client calculates (totals, prices) are recalculated on the server, not trusted
- [ ] Validation runs **before** any side effect (file write, DB write)

## Access control
- [ ] Each server action checks the session **and the role**
- [ ] Each protected route checks the role, not just "logged in"
- [ ] Users can only read and change their own records

## Data and security
- [ ] Passwords hashed (bcrypt), never logged
- [ ] No personal data (CNIC, phone, account numbers) in logs
- [ ] Uploads checked for type and size, stored outside `public/`
- [ ] Unique constraints in the schema match the business rules (one application per job per worker)

## Code quality
- [ ] No hard-coded machine paths, secrets or URLs
- [ ] No dead or stray files, no copy-pasted pages
- [ ] Errors handled without leaking internals to the user
- [ ] `npm run lint` passes
