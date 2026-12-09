import { NextResponse } from 'next/server';
import { neko, sessions } from '@/lib/neko';

export const dynamic = 'force-dynamic';

/** Who is driving the shared browser right now? */
export async function GET() {
  try {
    const c = await neko('/api/room/control');
    if (!c?.has_host || !c.host_id) return NextResponse.json({ driver: null });
    const s = (await sessions()).find((x) => x.id === c.host_id);
    return NextResponse.json({ driver: s?.profile?.name ?? 'Someone' });
  } catch (e) {
    return NextResponse.json({ driver: null, error: (e as Error).message });
  }
}
