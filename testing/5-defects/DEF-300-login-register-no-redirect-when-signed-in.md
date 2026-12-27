# DEF-300 · Signed-in user who opens /login or /register is not redirected to /dashboard

- id: DEF-300
- severity: S3
- priority: P3
- status: Reported
- module: M2
- found-by: SR-300
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. Sign in as `worker@test.kaamzone.local` / `Worker123`.
2. In the same browser, open http://localhost:3000/login.
3. Open http://localhost:3000/register.

(Planned confirmation: TC-M2-18, TC-M2-19.)

## Expected result
FR-15: "A signed-in user who opens /login or /register shall be redirected to /dashboard."

## Actual result
Found by code review, not yet confirmed by execution. The proxy matcher in `proxy.js:7` is `'/((?!api|_next/static|_next/image|favicon.ico|logo.jpg|register|login).*)'`, so requests to /login and /register never reach the `authorized` callback. The redirect written for this case (`auth.config.js:37-39`) therefore never runs. Neither page checks the session itself: both are client components (`app/(auth)/login/page.js:1,23`, `app/(auth)/register/page.js:2,9`). By reading, the signed-in user is shown the sign-in or registration form.

## Evidence
proxy.js:7; auth.config.js:37-39; app/(auth)/login/page.js:23-34; app/(auth)/register/page.js:9-31.

## Hypothesis (unconfirmed)
`login` and `register` were added to the matcher exclusion list to avoid a redirect loop, which also disabled the FR-15 branch.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found by static review SR-300 |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by reading proxy.js:7 (matcher excludes login, register) and auth.config.js:37-39; S3 kept (wrong redirect, user can navigate on). |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed by execution in RUN-103, TC-M2-18, TC-M2-19, TC-M2-44: signed-in worker, employer and admin who open /login or /register stay on the form (/login -> /login, /register -> /register). Screenshots evidence/RUN-103/TC-M2-18.png, TC-M2-19.png, TC-M2-44.png |
