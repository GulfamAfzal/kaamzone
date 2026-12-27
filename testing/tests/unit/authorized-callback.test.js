// Unit test of the proxy rule: authConfig.callbacks.authorized (M2, FR-11 to FR-15).
// The callback is a pure function: it gets a fake `auth` (session) and `nextUrl`.
// Its return value means: false = send to sign in, Response redirect = go to URL, true = open.
import { test, expect } from 'vitest';
import { authConfig } from '../../../auth.config.js';

const BASE = 'http://localhost:3000';
const users = {
  Guest: null,
  WORKER: { user: { id: 'w1', role: 'WORKER' } },
  JOB_PROVIDER: { user: { id: 'c1', role: 'JOB_PROVIDER' } },
  ADMIN: { user: { id: 'a1', role: 'ADMIN' } },
};

// Cells of the M2 role x route decision table that TC-M2-22 covers (FR-11, FR-12, FR-13, FR-15).
// 'signin' = false, 'open' = true, '/path' = redirect there.
// Left out on purpose: /dashboard for signed-in users (FR-14, routed by app/dashboard/page.js,
// not in this case's Req: only "not sent to sign in" is asserted), Administrator on
// /dashboard/worker... and /dashboard/client... (pending Q-04), /dashboard/saved for
// signed-in users (M8, FR-50).
const cells = [
  // FR-11: guest on any /dashboard page
  ['Guest', '/dashboard', 'signin'],
  ['Guest', '/dashboard/worker', 'signin'],
  ['Guest', '/dashboard/client/post-job', 'signin'],
  ['Guest', '/dashboard/saved', 'signin'],
  // /dashboard for signed-in users: must not send to sign in (FR-14 routing happens on the page)
  ['WORKER', '/dashboard', 'not-signin'],
  ['JOB_PROVIDER', '/dashboard', 'not-signin'],
  ['ADMIN', '/dashboard', 'not-signin'],
  // FR-12
  ['WORKER', '/dashboard/worker', 'open'],
  ['WORKER', '/dashboard/client', '/dashboard/worker'],
  ['WORKER', '/dashboard/client/jobs', '/dashboard/worker'],
  ['JOB_PROVIDER', '/dashboard/client', 'open'],
  ['JOB_PROVIDER', '/dashboard/worker', '/dashboard/client'],
  ['JOB_PROVIDER', '/dashboard/worker/profile', '/dashboard/client'],
  // FR-13
  ['Guest', '/admin', 'signin'],
  ['WORKER', '/admin', 'signin'],
  ['JOB_PROVIDER', '/admin/verifications', 'signin'],
  ['ADMIN', '/admin', 'open'],
  ['ADMIN', '/admin/verifications', 'open'],
  // FR-15
  ['Guest', '/login', 'open'],
  ['Guest', '/register', 'open'],
  ['WORKER', '/login', '/dashboard'],
  ['JOB_PROVIDER', '/register', '/dashboard'],
  ['ADMIN', '/login', '/dashboard'],
  ['ADMIN', '/register', '/dashboard'],
];

function outcome(result) {
  if (result === false) return 'signin';
  if (result === true) return 'open';
  if (result instanceof Response) {
    const location = result.headers.get('location');
    return location ? new URL(location).pathname : `response ${result.status}`;
  }
  return `unexpected ${String(result)}`;
}

test('TC-M2-22: authorized callback returns the required action for every role x route cell', () => {
  const mismatches = [];
  for (const [who, path, want] of cells) {
    const got = outcome(authConfig.callbacks.authorized({
      auth: users[who],
      request: { nextUrl: new URL(path, BASE) },
    }));
    const ok = want === 'not-signin' ? got !== 'signin' : got === want;
    if (!ok) mismatches.push(`${who} ${path}: expected ${want}, got ${got}`);
  }
  expect(mismatches).toEqual([]);
});
