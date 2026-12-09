import { NextRequest, NextResponse } from 'next/server';
import { neko, sessions } from '@/lib/neko';

export const dynamic = 'force-dynamic';

/** Take or let go of the shared browser: { action: 'take' | 'release', name } */
export async function POST(req: NextRequest) {
  try {
    const { action, name } = await req.json();
    if (action === 'release') {
      await neko('/api/room/control/reset', { method: 'POST' });
      return NextResponse.json({ ok: true });
    }
    const mine = (await sessions()).filter(
      (s) => s.profile?.name === name && s.state?.is_connected,
    );
    if (!mine.length) {
      return NextResponse.json(
        { error: 'The shared browser has not connected you yet. Wait a second, then try again.' },
        { status: 409 },
      );
    }
    await neko(`/api/room/control/give/${mine[mine.length - 1].id}`, { method: 'POST' });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
