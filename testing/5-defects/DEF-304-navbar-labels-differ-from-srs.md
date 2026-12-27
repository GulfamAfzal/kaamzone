# DEF-304 · Navbar labels "Join free" and "Log out" instead of "Join" and "Sign out"

- id: DEF-304
- severity: S4
- priority: P4
- status: Reported
- module: M2
- found-by: SR-304
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. Open / as a guest and read the navbar links.
2. Sign in as any user, open the account menu and read the last item.

(Planned confirmation: TC-M2-37, TC-M2-38.)

## Expected result
FR-72: "The navigation bar shall show Sign in and Join for guests, and for a signed- in user a menu for their role (...) plus Sign out." FR-09 also says the user signs out "from the navigation bar".

## Actual result
Found by code review, not yet confirmed by execution. `components/Navbar.js:55` labels the guest link "Join free"; `components/Navbar.js:48` labels the sign-out button "Log out". Links per role (`Navbar.js:10-14`) otherwise match FR-72.

## Evidence
components/Navbar.js:48, 55.

## Hypothesis (unconfirmed)
Wording choice only; the functions behind the labels are present.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found by static review SR-304 |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by reading Navbar.js:48, 55. S4 kept (label wording only). |
