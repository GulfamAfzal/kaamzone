# DEF-202 · Twenty simultaneous sign-ins block the server for about 10 seconds

- id: DEF-202
- severity: S2
- priority: P2
- status: Reported
- module: NFR
- found-by: RUN-201
- build: cf034ab
- github: –
- reviewed-by: Ahmad Hassan, 2026-12-27

## Steps to reproduce
1. Start the production build and seed the performance data set.
2. Run `testing/tests/perf/jmeter/concurrent-signin.jmx`: a synchronizing timer releases 20 sign-in requests at the same moment, three times, while 10 other users keep opening `/jobs`.

## Expected result
NFR-03 (capacity): with concurrent users the average response time of `/jobs` stays under 3 s, and sign-in remains usable. (SRS v1.1 sets no separate sign-in target; this is a capacity finding.)

## Actual result
All 60 sign-ins succeed, but each takes about 10–11 s: P90 11,009 ms, average 10,414 ms. During each burst `/jobs` slows from a P90 of 111 ms to 10,090 ms, and one `/jobs` request ends with "Connection reset".

## Evidence
RUN-201, additional checks, "Concurrent sign-in" row.

## Hypothesis (unconfirmed)
`auth.js` verifies passwords with the pure-JavaScript `bcryptjs` library at cost 12. The work runs on the single Node.js main thread, so twenty checks queue up and block every other request until they finish. A native bcrypt or argon2 implementation (which hashes in a worker thread) and a sign-in rate limit would remove the bottleneck.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Muhammad Gulfam Afzal | Found in RUN-201 (concurrent sign-in check) |
| 2026-12-27 | Reported | Ahmad Hassan | Confirmed from the JMeter results; severity S2 because the whole site stops responding during the burst |
