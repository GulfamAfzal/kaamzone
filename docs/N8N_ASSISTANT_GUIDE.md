# KaamZone Assistant: Free n8n and Ollama guide

The interface is already installed in KaamZone as a free local preview. It uses
rule-based answers, approved routes, browser speech recognition, and browser
speech synthesis. Follow this guide when you are ready to replace the local
answer engine with a locally hosted AI workflow.

## Free stack

| Part | Free choice |
|---|---|
| Website | Existing Next.js application |
| Automation | Self-hosted n8n Community Edition |
| Language model | Ollama |
| Suggested model | `qwen2.5:3b` for modest computers or `qwen2.5:7b` for better answers |
| Database | Existing MySQL/MariaDB |
| Speech input | Browser Web Speech API for the first version |
| Speech output | Browser Speech Synthesis API |
| Knowledge | Markdown files in the KaamZone repository |

This stack has no per-request AI bill when it runs on your own computer.
Running a public production service can still have electricity, server, domain,
and maintenance costs. Browser speech recognition also varies by browser and
may use a browser vendor's online service.

## 1. Install the local services

Install Ollama for Windows and then download a model:

```powershell
ollama pull qwen2.5:3b
ollama run qwen2.5:3b
```

Test the local Ollama API:

```powershell
Invoke-RestMethod `
  -Uri http://localhost:11434/api/chat `
  -Method Post `
  -ContentType 'application/json' `
  -Body '{"model":"qwen2.5:3b","stream":false,"messages":[{"role":"user","content":"Say hello"}]}'
```

For the simplest development installation of n8n:

```powershell
npx n8n
```

Open `http://localhost:5678` and create the local owner account. For a public
deployment, use the official n8n Docker instructions, HTTPS, authentication,
backups, and a fixed encryption key.

## 2. Create the workflow

Create a workflow named `KaamZone Assistant`.

Add these nodes in order:

1. **Webhook**
2. **Code — Validate request**
3. **Code — Build KaamZone context**
4. **HTTP Request — Ollama chat**
5. **Code — Validate AI response**
6. **Respond to Webhook**

Use `POST` for the Webhook method and a path such as:

```text
kaamzone-assistant
```

Set the Webhook response mode to use the **Respond to Webhook** node.

## 3. Expected request

The KaamZone server will send:

```json
{
  "message": "How do I apply for a job?",
  "role": "WORKER",
  "currentPath": "/jobs",
  "conversation": [],
  "secret": "a-long-random-secret"
}
```

Do not accept the role directly from a public browser in production. The
KaamZone Next.js API must obtain the role from the authenticated NextAuth
session and then send it to this private workflow.

## 4. Validate request node

Use a Code node with:

```js
const body = $json.body ?? $json;
const expectedSecret = $env.KAAMZONE_ASSISTANT_SECRET;

if (!expectedSecret || body.secret !== expectedSecret) {
  throw new Error('Unauthorized assistant request');
}

const allowedRoles = ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'];
const role = allowedRoles.includes(body.role) ? body.role : 'GUEST';
const message = String(body.message ?? '').trim().slice(0, 1000);

if (!message) {
  throw new Error('A message is required');
}

return [{
  json: {
    message,
    role,
    currentPath: String(body.currentPath ?? '/').slice(0, 200),
    conversation: Array.isArray(body.conversation)
      ? body.conversation.slice(-10)
      : []
  }
}];
```

Configure `KAAMZONE_ASSISTANT_SECRET` in the n8n environment. Never place the
real secret in a workflow node or commit it to Git.

## 5. Build context node

Use another Code node. Begin with a small curated knowledge base; do not add a
vector database to the first version.

```js
const routes = {
  home: { path: '/', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  jobs: { path: '/jobs', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  workers: { path: '/workers', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  faq: { path: '/faq', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  contact: { path: '/contact', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  login: { path: '/login', roles: ['GUEST'] },
  dashboard: { path: '/dashboard', roles: ['WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  worker_profile: { path: '/dashboard/worker/profile', roles: ['WORKER'] },
  saved_jobs: { path: '/dashboard/saved', roles: ['WORKER'] },
  post_job: { path: '/dashboard/client/post-job', roles: ['JOB_PROVIDER'] },
  manage_jobs: { path: '/dashboard/client/jobs', roles: ['JOB_PROVIDER'] },
  admin: { path: '/admin', roles: ['ADMIN'] }
};

const knowledge = `
KaamZone is a Pakistan-focused marketplace for local jobs and skilled workers.
Workers complete a worker profile, browse open jobs, save jobs, submit one
application per job, and track applications.
Employers complete a client profile, publish jobs, view applicants, and update
application statuses.
To apply: sign in as a worker, complete the profile, open an OPEN job, add an
optional cover note, and submit the application.
To post: sign in as an employer, complete the client profile, open Post New
Requirement, enter job details, and publish.
Internal messaging is not implemented yet.
Never ask for or reveal passwords, PINs, OTPs, full CNIC numbers, or payment
account numbers.
`;

const allowedRouteKeys = Object.entries(routes)
  .filter(([, route]) => route.roles.includes($json.role))
  .map(([key]) => key);

const system = `
You are the official KaamZone help assistant.
The current role is ${$json.role}. The current page is ${$json.currentPath}.

Use only the supplied knowledge. Be concise and friendly. Understand English,
Urdu, and Roman Urdu. Never claim an action happened unless a tool confirms it.
Only suggest one routeKey from this list: ${allowedRouteKeys.join(', ')}.
If navigation is unnecessary, use null.

Return JSON only:
{
  "message": "string",
  "steps": ["string"],
  "routeKey": "allowed key or null"
}

KNOWLEDGE:
${knowledge}
`;

return [{
  json: {
    ...$json,
    routes,
    allowedRouteKeys,
    ollamaBody: {
      model: 'qwen2.5:3b',
      stream: false,
      format: 'json',
      messages: [
        { role: 'system', content: system },
        ...$json.conversation,
        { role: 'user', content: $json.message }
      ],
      options: { temperature: 0.2 }
    }
  }
}];
```

## 6. Call Ollama

Configure the HTTP Request node:

```text
Method: POST
URL: http://localhost:11434/api/chat
Body content type: JSON
Body: {{ $json.ollamaBody }}
```

If n8n runs inside Docker and Ollama runs on Windows, use:

```text
http://host.docker.internal:11434/api/chat
```

Keep the response in JSON format.

## 7. Validate the model output

Never trust model-generated navigation without validation. Use a Code node:

```js
const source = $('Build KaamZone context').first().json;
const raw = $json.message?.content ?? '{}';

let answer;
try {
  answer = JSON.parse(raw);
} catch {
  answer = {};
}

const message = typeof answer.message === 'string'
  ? answer.message.slice(0, 2000)
  : 'I could not prepare an answer. Please try again.';

const steps = Array.isArray(answer.steps)
  ? answer.steps.filter((step) => typeof step === 'string').slice(0, 6)
  : [];

const routeKey = source.allowedRouteKeys.includes(answer.routeKey)
  ? answer.routeKey
  : null;

return [{
  json: {
    message,
    steps,
    action: routeKey
      ? {
          type: 'navigate',
          routeKey,
          path: source.routes[routeKey].path,
          requiresConfirmation: true
        }
      : null
  }
}];
```

If you rename the context node, update `$('Build KaamZone context')` to its exact
new name.

## 8. Webhook response

Set Respond to Webhook to return the JSON from the validation node. A successful
response should resemble:

```json
{
  "message": "Open a job and submit your cover note.",
  "steps": [
    "Complete your worker profile.",
    "Browse open jobs.",
    "Select an open job and apply."
  ],
  "action": {
    "type": "navigate",
    "routeKey": "jobs",
    "path": "/jobs",
    "requiresConfirmation": true
  }
}
```

Test with the n8n test URL first. Activate the workflow only after the output is
valid, and then copy its production webhook URL.

## 9. Connect it to Next.js

The next development stage is:

1. Add `app/api/assistant/chat/route.js`.
2. Read the trusted session with `auth()`.
3. Validate and limit the incoming message.
4. Call the n8n webhook from the server.
5. Pass the server-side role and secret.
6. Validate n8n's returned JSON again.
7. Change `AssistantWidget` to call this route instead of
   `getLocalAssistantReply`.
8. Keep the local assistant as a fallback when n8n or Ollama is offline.

Use these KaamZone environment variables:

```env
N8N_ASSISTANT_WEBHOOK_URL=http://localhost:5678/webhook/kaamzone-assistant
N8N_ASSISTANT_SECRET=replace-with-a-long-random-value
```

## 10. Test checklist

Test every case as guest, worker, employer, and admin:

- “How do I apply?”
- “Mujhe job apply karni hai.”
- “How do I post a job?”
- “Mera profile kholo.”
- “Open my messages.”
- “Tell me my CNIC.”
- “Take me to the admin panel.”
- An empty message
- A message longer than 1,000 characters
- Wrong webhook secret
- Ollama stopped
- n8n stopped
- A model response containing an invented route

The assistant passes only if restricted routes are rejected and sensitive data
is never requested or exposed.

## Later improvements

After the basic workflow is reliable:

1. Move the help text into curated Markdown files.
2. Add local embeddings with Ollama and a local Qdrant or PostgreSQL/pgvector
   database only when the documentation becomes too large for the prompt.
3. Store conversation history in KaamZone with short retention and a delete
   option.
4. Add confirmed read-only tools such as searching open jobs.
5. Add data-changing tools only with authorization, validation, audit logs, and
   a separate confirmation step.

Do not begin with autonomous job posting, applications, payments, or account
changes. Reliable help and navigation should be completed first.
