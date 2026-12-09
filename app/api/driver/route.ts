import { NextResponse } from 'next/server';

// Who is driving the shared browser right now?
// The app asks Neko as admin, server side, so the admin password never reaches a browser.
const NEKO = process.env.NEKO_INTERNAL_URL ?? 'http://neko:8080/neko';
const ADMIN_PASSWORD = process.env.NEKO_ADMIN_PASSWORD ?? '';

let token: string | null = null;
let names: Record<string, string> = {};

async function login() {
  const r = await fetch(`${NEKO}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'joyride', password: ADMIN_PASSWORD }),
    cache: 'no-store',
  });
  if (!r.ok) throw new Error(`neko login ${r.status}`);
  token = (await r.json()).token;
}

async function neko(path: string, retry = true): Promise<any> {
  if (!token) await login();
  const r = await fetch(`${NEKO}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (r.status === 401 && retry) {
    token = null;
    return neko(path, false);
  }
  if (!r.ok) throw new Error(`neko ${path} ${r.status}`);
  return r.json();
}

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const c = await neko('/api/room/control');
    if (!c.has_host || !c.host_id) return NextResponse.json({ driver: null });
    if (!names[c.host_id]) {
      const sessions: { id: string; profile?: { name?: string } }[] = await neko('/api/sessions');
      names = Object.fromEntries(sessions.map((s) => [s.id, s.profile?.name ?? 'someone']));
    }
    return NextResponse.json({ driver: names[c.host_id] ?? 'someone' });
  } catch (e) {
    return NextResponse.json({ driver: null, error: (e as Error).message }, { status: 200 });
  }
}
