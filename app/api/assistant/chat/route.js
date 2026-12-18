import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getLocalAssistantReply } from '@/lib/assistant/local-assistant.js';
import { ASSISTANT_ROUTES, getAssistantRoute } from '@/lib/assistant/routes.js';

const N8N_WEBHOOK_URL = process.env.N8N_ASSISTANT_WEBHOOK_URL;
const N8N_SECRET = process.env.N8N_ASSISTANT_SECRET;
const MAX_MESSAGE = 500;

// BE-07: simple in-memory limit, 20 messages per minute per user or IP.
// (Resets when the server restarts; enough for one server instance.)
const WINDOW_MS = 60_000;
const LIMIT = 20;
const hits = new Map();
function rateLimited(key) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

// MF-15: answer from the built-in replies when n8n is missing or fails.
function localReply(message, role) {
  const reply = getLocalAssistantReply(message, role);
  const route = getAssistantRoute(reply.routeKey, role);
  return {
    message: reply.message,
    steps: reply.steps || [],
    action: route ? { type: 'link', path: route.path, label: route.label } : null,
    source: 'local',
  };
}

// Only allow in-app links the user's role may open.
function safeAction(action, role) {
  if (!action?.path || typeof action.path !== 'string' || !action.path.startsWith('/') || action.path.startsWith('//')) return null;
  const allowed = Object.keys(ASSISTANT_ROUTES)
    .map((key) => getAssistantRoute(key, role)).filter(Boolean);
  const route = allowed.find((r) => r.path === action.path);
  return route ? { type: 'link', path: route.path, label: route.label } : null;
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid request.', steps: [], action: null }, { status: 400 });
  }

  const session = await auth();
  // BE-06: role comes only from the server session, never from the browser
  const role = session?.user?.role || 'GUEST';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message) return NextResponse.json({ message: 'Please type a question.', steps: [], action: null }, { status: 400 });
  if (message.length > MAX_MESSAGE) return NextResponse.json({ message: `Please keep your question under ${MAX_MESSAGE} characters.`, steps: [], action: null }, { status: 400 });

  const key = session?.user?.id || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
  if (rateLimited(key)) return NextResponse.json({ message: 'Too many messages. Please wait a minute and try again.', steps: [], action: null }, { status: 429 });

  const currentPath = typeof body.currentPath === 'string' && body.currentPath.startsWith('/') ? body.currentPath.slice(0, 200) : '/';
  if (!N8N_WEBHOOK_URL) return NextResponse.json(localReply(message, role));

  try {
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-kaamzone-secret': N8N_SECRET || '' },
      body: JSON.stringify({ message, role, currentPath }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`n8n status ${response.status}`);
    const data = await response.json();
    if (typeof data?.message !== 'string') throw new Error('n8n reply has no message');
    return NextResponse.json({
      message: data.message.slice(0, 2000),
      steps: Array.isArray(data.steps) ? data.steps.filter((s) => typeof s === 'string').slice(0, 10) : [],
      action: safeAction(data.action, role),
      source: 'n8n',
    });
  } catch (error) {
    console.error('Assistant service failed, using local replies:', error.message);
    return NextResponse.json(localReply(message, role));
  }
}
