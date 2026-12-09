import { NextRequest, NextResponse } from 'next/server';
import { RoomServiceClient } from 'livekit-server-sdk';

export const dynamic = 'force-dynamic';

// Room-wide state (e.g. is the shared browser shown?) lives in LiveKit room metadata,
// so every person in the room gets the change at once, late joiners included.
const url = (process.env.LIVEKIT_URL ?? '').replace(/^ws/, 'http');
const svc = new RoomServiceClient(url, process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);

export async function POST(req: NextRequest) {
  try {
    const { room, browser } = await req.json();
    if (typeof room !== 'string' || typeof browser !== 'boolean') {
      return NextResponse.json({ error: 'room and browser are required' }, { status: 400 });
    }
    const [r] = await svc.listRooms([room]);
    let meta: Record<string, unknown> = {};
    try {
      meta = r?.metadata ? JSON.parse(r.metadata) : {};
    } catch {}
    await svc.updateRoomMetadata(room, JSON.stringify({ ...meta, browser }));
    return NextResponse.json({ ok: true, browser });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
