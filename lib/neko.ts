
// Talks to the shared browser (Neko) as admin, server side only.
// The admin password never reaches a browser.
const NEKO = process.env.NEKO_INTERNAL_URL ?? 'http://neko:8080/neko';
const ADMIN_PASSWORD = process.env.NEKO_ADMIN_PASSWORD ?? '';

let token: string | null = null;

async function login() {
  const r = await fetch(`${NEKO}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'quark', password: ADMIN_PASSWORD }),
    cache: 'no-store',
  });
  if (!r.ok) throw new Error(`neko login ${r.status}`);
  token = (await r.json()).token;
}

export async function neko(path: string, init: RequestInit = {}, retry = true): Promise<any> {
  if (!token) await login();
  const r = await fetch(`${NEKO}${path}`, {
    ...init,
    headers: { ...(init.headers || {}), Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (r.status === 401 && retry) {
    token = null;
    return neko(path, init, false);
  }
  if (!r.ok) throw new Error(`neko ${path} ${r.status}`);
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}

type Session = { id: string; profile?: { name?: string }; state?: { is_connected?: boolean } };

export async function sessions(): Promise<Session[]> {
  return (await neko('/api/sessions')) ?? [];
}
