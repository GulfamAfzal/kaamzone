# DEF-605 · Assistant rate limit for guests is keyed on the client's X-Forwarded-For header (bypassable, or shared by all guests)

- id: DEF-605
- severity: S3
- priority: P2
- status: Reported
- module: M12
- found-by: SR-605
- build: cf034ab
- github: –
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27

## Steps to reproduce
1. Without signing in, send 25 POST requests to `/api/assistant/chat` within one minute with body `{"message":"help","currentPath":"/"}`, each with a different `X-Forwarded-For` value (1.1.1.1, 1.1.1.2, …).
2. Separately, with no `X-Forwarded-For` header (dev server, no proxy): guest A sends 21 questions in one minute, then guest B (other browser) sends 1 question.

## Expected result
FR-59: "… more than 20 questions per minute from one user get a "Too many messages" reply." Step 1: requests 21 to 25 get "Too many messages". Step 2: guest B, who sent only one question, gets a normal reply.

## Actual result
Found by code review and not yet confirmed by execution. app/api/assistant/chat/route.js:60 uses `session?.user?.id || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous'` as the limit key. The header value is supplied by the client. When the header is absent, every guest uses the key `'anonymous'`. Signed-in users are keyed by session id and are not affected. Related: route.js:20 clears all counters once 5000 keys exist (SR-606), which header spoofing can trigger.

## Evidence
app/api/assistant/chat/route.js:15-22, 60-61. Planned tests: TC-M12-11, TC-M12-12.

## Hypothesis (unconfirmed)
From the key above: in step 1 every request gets its own bucket and none is limited; in step 2 guest B shares guest A's bucket and would get "Too many messages. Please wait a minute and try again." To be confirmed by TC-M12-11 and TC-M12-12.

The header is trusted on the assumption that a reverse proxy always sets it. The SRS environment (§2.4) does not require a proxy.

## History
| Date | Status | By | Note |
|---|---|---|---|
| 2026-12-27 | New | Ahmad Hassan | Found in static review SR-605 |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed at route.js:60. Predicted behaviour moved from Actual to Hypothesis (code reading, not observed). S3 kept: no data or permission is exposed, the limit is wrong. |
| 2026-12-27 | Reported | Muhammad Gulfam Afzal | Confirmed by execution in RUN-201 (assistant-api.jmx part D): 30 signed-out messages with a new X-Forwarded-For value each were all answered with HTTP 200 |
