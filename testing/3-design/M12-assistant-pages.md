# M12 · Assistant and Information Pages

- module: M12
- owner: Ahmad Hassan
- reviewed-by: Muhammad Gulfam Afzal, 2026-12-27
- source: app/api/assistant/chat/route.js, lib/assistant/local-assistant.js, lib/assistant/routes.js, components/assistant/AssistantWidget.js, app/layout.js, app/page.js, app/about, app/contact, app/faq, app/terms, app/privacy, app/guidelines, components/forms/ContactForm.js, app/not-found.js, app/error.js, app/loading.js
- basis: SRS §3.12 (FR-59 to FR-62, FR-74), §2.4 (n8n optional), §8 (UC-13)

A floating help assistant on every page posts the question and the current path to `/api/assistant/chat`. The server takes the role from the session, limits questions to 500 characters and 20 per minute per user, and asks n8n if it is configured. Otherwise, or when n8n is unreachable or slower than 8 s, it answers from built-in replies. n8n and Ollama are not installed and are out of scope: only the built-in fallback is tested. The 8-second cases use a throw-away local HTTP stub in place of n8n, to simulate "slow" and "unreachable". The module also covers the public information pages, the contact form (mailto) and the not-found, error and loading pages. Static review: DEF-605 (guest rate-limit key), SR-606, SR-614.

## Test conditions

| Condition | Req | Technique(s) |
|---|---|---|
| Assistant is on the pages | FR-59 | SMOKE |
| Question length limit 500 | FR-59 | BVA |
| Empty question | FR-59, NFR-09 | EG |
| Rate limit 20 per minute per user, "Too many messages" | FR-59 | BVA, EP, SEC, EG |
| Role comes from the session, never the browser; current page is sent | FR-59 | EP, SEC |
| Suggested pages are links; no automatic navigation | FR-59 | EP |
| Built-in replies when n8n is missing, unreachable or slower than 8 s | FR-60 | EP, BVA, EG |
| Read-aloud off until turned on | FR-60 | EP |
| Seven public pages exist | FR-61 | SMOKE |
| Contact form requires name, valid e-mail, message, and opens mail | FR-62 | EP, EG |
| Not found, error with Try again, loading | FR-74 | EP |
| End-to-end use case | UC-13 | UC |

## Equivalence partitioning (EP)

Partitions:
- Assistant service state (FR-60): not configured (TC-M12-15), unreachable (TC-M12-16), slow (BVA section), returns an error or bad data (TC-M12-19, EG).
- Rate-limit identity (FR-59): one signed-in user over the limit does not affect another (TC-M12-13).
- Reply with a suggested page (FR-59): link shown, page does not change by itself (TC-M12-14). Request content: question and current page sent (TC-M12-05).
- Read-aloud (FR-60): default off, on after the user turns it on (TC-M12-20).
- Contact form (FR-62): valid name, e-mail and message (TC-M12-21); invalid empty name (TC-M12-22), invalid e-mail format (TC-M12-24), empty e-mail (TC-M12-37), empty message (TC-M12-25). Whitespace-only name is an error guess (TC-M12-23).
- Special pages (FR-74): unknown address (TC-M12-33), unexpected error (TC-M12-34), slow load (TC-M12-35).

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M12-05 | FR-59 | EP | System | On /jobs open the assistant and ask "how do I apply"; inspect the request in dev tools | The request body contains the question and the current page "/jobs" | tests/e2e/test_assistant.py |
| TC-M12-13 | FR-59 | EP | Integration | Signed-in user A sends 21 questions; signed-in user B then sends 1 within the same minute | A's 21st gets "Too many messages"; B gets a normal reply | tests/integration/assistant-route.test.js |
| TC-M12-14 | FR-59 | EP | System | As a worker on /, ask "my profile" | The suggested page is shown as a link; the URL stays "/" until the user clicks the link | tests/e2e/test_assistant.py |
| TC-M12-15 | FR-60 | EP | System | N8N_ASSISTANT_WEBHOOK_URL unset; ask "how do I apply" on /jobs | A built-in reply appears; the jobs page still filters and opens jobs | tests/e2e/test_assistant.py |
| TC-M12-16 | FR-60 | EP | Integration | N8N_ASSISTANT_WEBHOOK_URL = http://127.0.0.1:9/ (nothing listening); ask a question | A built-in reply (no error shown to the user) | tests/integration/assistant-route.test.js |
| TC-M12-20 | FR-60 | EP | System | Open the assistant for the first time and get a reply; then turn on reading aloud and ask again | The first reply is not spoken (read-aloud is off by default); after turning it on, the next reply is spoken | manual |
| TC-M12-21 | FR-62 | EP | System | Contact form: name "Test User", e-mail test@example.com, a 30-char message; submit | The e-mail app opens (mailto) addressed to the support address, with the subject and the message filled in | tests/e2e/test_contact.py |
| TC-M12-22 | FR-62 | EP | System | Contact form with an empty name, valid e-mail and message | Not submitted; the name field is flagged as required; no mailto opened | tests/e2e/test_contact.py |
| TC-M12-24 | FR-62 | EP | System | Contact form with e-mail "ali@", valid name and message | Not submitted; e-mail flagged as invalid; no mailto opened | tests/e2e/test_contact.py |
| TC-M12-37 | FR-62 | EP | System | Contact form with an empty e-mail, valid name and message | Not submitted; e-mail flagged as required; no mailto opened | tests/e2e/test_contact.py |
| TC-M12-25 | FR-62 | EP | System | Contact form with an empty message, valid name and e-mail | Not submitted; message flagged as required; no mailto opened | tests/e2e/test_contact.py |
| TC-M12-33 | FR-74 | EP | System | Open /this-page-does-not-exist | A friendly page with "Page not found" | tests/e2e/test_info_pages.py |
| TC-M12-34 | FR-74 | EP | System | Signed in as a worker, stop the database, open /dashboard/saved; start the database and click Try again | A "Something went wrong" page with a Try again button; after the database is back, Try again loads the page | manual |
| TC-M12-35 | FR-74 | EP | System | Throttle the network to Slow 3G in dev tools and navigate to /jobs | A loading message is shown until the page content appears | manual |

## Boundary value analysis (BVA)

Boundaries:
- Question length (FR-59): at most 500 characters → 499, 500, 501. FR-59 gives no lower bound; an empty question is an error guess (TC-M12-38).
- Questions per minute per user (FR-59): at most 20 → 19, 20, 21, plus the end of the 60-second window.
- Assistant service time (FR-60): "more than 8 seconds" → 7 s and 9 s. The exact 8.000 s point cannot be timed reliably, so the cases bracket it with a ±0.5 s tolerance.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M12-02 | FR-59 | BVA | Integration | POST /api/assistant/chat with a 499-char question | HTTP 200 with an assistant reply | tests/integration/assistant-route.test.js |
| TC-M12-03 | FR-59 | BVA | Integration | POST with exactly 500 chars | HTTP 200 with an assistant reply | tests/integration/assistant-route.test.js |
| TC-M12-04 | FR-59 | BVA | Integration | POST with 501 chars | Question refused with a message; no assistant reply produced | tests/integration/assistant-route.test.js |
| TC-M12-39 | FR-59 | BVA | Integration | Fresh server; one signed-in user sends 19 questions within 60 s | All 19 get a normal reply | tests/integration/assistant-route.test.js |
| TC-M12-08 | FR-59 | BVA | Integration | Fresh server; one signed-in user sends 20 questions within 60 s | All 20 get a normal reply | tests/integration/assistant-route.test.js |
| TC-M12-09 | FR-59 | BVA | Integration | Same user sends a 21st question within the same 60 s | The reply contains "Too many messages" | tests/integration/assistant-route.test.js |
| TC-M12-10 | FR-59 | BVA | Integration | After TC-M12-09, wait until 60 s have passed since the first question, then ask again | Normal reply (the limit is per minute) | tests/integration/assistant-route.test.js |
| TC-M12-17 | FR-60 | BVA | Integration | Webhook URL = a local stub that answers after 9 s; ask a question | A built-in reply arrives after about 8 s, not after 9 s | tests/integration/assistant-route.test.js |
| TC-M12-18 | FR-60 | BVA | Integration | Webhook URL = a local stub that answers after 7 s with {"message":"stub"} | The stub's reply is used (7 s is not "more than 8 seconds") | tests/integration/assistant-route.test.js |

## Use case (UC)

UC-13 has no detailed flow in the SRS: main flow only.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M12-36 | UC-13, FR-59, FR-60 | UC | Acceptance | Guest on /faq opens the assistant, asks "how do I find a worker", reads the reply, clicks the suggested link | A built-in reply appears; the suggested page is a link; the page changes only when the link is clicked; the rest of /faq keeps working throughout | tests/e2e/test_assistant.py |

## Error guessing (EG)

Error guesses: an empty or blank question; the shared guest bucket when no proxy header exists; a broken service reply; a name of only spaces.

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M12-38 | FR-59, NFR-09 | EG | Integration | POST with message "" and then with "    " (spaces only) | Each refused with a specific message; no HTTP 5xx; no assistant reply produced | tests/integration/assistant-route.test.js |
| TC-M12-12 | FR-59 | EG | Integration | No X-Forwarded-For header: guest A sends 21 questions in 60 s, then guest B (different browser) sends 1 | Guest B gets a normal reply (the limit is per user) | tests/integration/assistant-route.test.js |
| TC-M12-19 | FR-60 | EG | Integration | Stub answers at once with HTTP 500, then with invalid JSON | A built-in reply each time | tests/integration/assistant-route.test.js |
| TC-M12-23 | FR-62 | EG | System | Contact form with name = 5 spaces, valid e-mail and message | Not submitted; a name is required; no mailto opened | tests/e2e/test_contact.py |

## Security (SEC)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M12-06 | FR-59 | SEC | Integration | As a guest, POST {"message":"post a job","role":"JOB_PROVIDER","currentPath":"/"}; then the same body without the role field | Both replies are identical (the browser's role is ignored and the guest role is used); neither suggests a link to an employer-only page | tests/integration/assistant-route.test.js |
| TC-M12-07 | FR-59 | SEC | Integration | Ask "saved jobs" as a signed-in worker, then as a guest | The replies follow the session role: the guest reply does not link to /dashboard/saved | tests/integration/assistant-route.test.js |
| TC-M12-11 | FR-59 | SEC | Integration | Guest sends 25 questions in 60 s, each with a different X-Forwarded-For header | Questions 21 to 25 get "Too many messages" | tests/integration/assistant-route.test.js |

## Smoke (SMOKE)

| ID | Req | Technique | Level | Input / steps | Expected | Auto |
|---|---|---|---|---|---|---|
| TC-M12-01 | FR-59 | SMOKE | System | Open /, /jobs, /workers, /dashboard/worker (as worker) and /admin (as admin) | The floating help button is present on each page and opens the assistant | tests/e2e/test_assistant.py |
| TC-M12-26 | FR-61 | SMOKE | System | Guest opens / | Home page loads (HTTP 200) with its heading | tests/e2e/test_info_pages.py |
| TC-M12-27 | FR-61 | SMOKE | System | Guest opens /about | About page loads (HTTP 200) | tests/e2e/test_info_pages.py |
| TC-M12-28 | FR-61 | SMOKE | System | Guest opens /contact | Contact page with the contact form loads (HTTP 200) | tests/e2e/test_info_pages.py |
| TC-M12-29 | FR-61 | SMOKE | System | Guest opens /faq | FAQ page loads (HTTP 200) | tests/e2e/test_info_pages.py |
| TC-M12-30 | FR-61 | SMOKE | System | Guest opens /terms | Terms page loads (HTTP 200) | tests/e2e/test_info_pages.py |
| TC-M12-31 | FR-61 | SMOKE | System | Guest opens /privacy | Privacy page loads (HTTP 200) | tests/e2e/test_info_pages.py |
| TC-M12-32 | FR-61 | SMOKE | System | Guest opens /guidelines | Community Guidelines page loads (HTTP 200) | tests/e2e/test_info_pages.py |

## Notes

- FR-59 gives the 500-character and 20-per-minute limits. The SRS gives no exact refusal text for long or empty questions, so TC-M12-04 and TC-M12-38 check only that the question is refused with a message. For the rate limit it quotes "Too many messages", which TC-M12-09 checks as a substring.
- Rate-limit cases each need a fresh server process or a new user, because the counter is kept in memory.
- 8-second boundary: 7 s (n8n used) and 9 s (fallback), tolerance ±0.5 s. The stub is a few lines of `node:http` inside the test, not n8n.
- FR-61 legal pages are placeholder text (out of scope, §7.2). Only their presence is tested.
- Contact form checks run in the browser (no server side). TC-M12-23 follows SR-614.

## Review notes

- date: 2026-12-27
- reviewer: Muhammad Gulfam Afzal
- cases: 36 before → 39 after (3 added, none deleted)

Changes:
- Restructured into one section per technique (EP, BVA, UC, EG, SEC, SMOKE) with partitions and boundaries listed at the top of EP and BVA.
- BVA for the 20-per-minute limit lacked max−1: added TC-M12-39 (19 questions).
- EP for the contact form lacked the empty e-mail class: added TC-M12-37.
- EG: added TC-M12-38 (empty and blank question, NFR-09).
- TC-M12-06 Expected was taken from the built-in reply text in the code ("employer account needed", sign-in link). It now compares the reply with and without the forged role field, which follows from FR-59 alone.
- TC-M12-07, TC-M12-14 and TC-M12-36 no longer name specific reply texts or link labels from the code; they check what FR-59 states (role from the session, suggestions shown as links, no automatic navigation).
- TC-M12-05: removed "no role field"; FR-59 requires the server to ignore a browser role (TC-M12-06), not the browser to omit one.
- TC-M12-33: removed "(HTTP 404)"; FR-74 asks only for a friendly "Page not found" page.
