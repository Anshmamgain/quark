'use client';

import { useRouter } from 'next/navigation';
import React from 'react';
import { generateRoomId } from '@/lib/client-utils';
import { QuarkLogo } from '@/lib/QuarkLogo';

export default function Page() {
  const router = useRouter();
  const [link, setLink] = React.useState('');

  const start = () => router.push(`/rooms/${generateRoomId()}`);
  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const v = link.trim();
    if (!v) return;
    const id = v.includes('/rooms/') ? v.split('/rooms/')[1].split(/[?#/]/)[0] : v;
    router.push(`/rooms/${id}`);
  };

  return (
    <main className="q-home">
      <div className="q-home-inner">
        <div className="q-home-mark">
          <QuarkLogo size={72} />
          <span>Quark</span>
        </div>
        <h1>Stop asking &ldquo;can you see my screen?&rdquo;</h1>
        <p>
          Talk face to face and drive one shared browser together. Either of you can take the wheel.
          Send a link. Nobody signs up or installs anything.
        </p>
        <div className="q-home-actions">
          <button className="q-cta" onClick={start}>
            Start a meeting
          </button>
          <form onSubmit={join} className="q-glass q-join">
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Paste an invite link"
              aria-label="Invite link"
              name="invite-link"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              inputMode="url"
              enterKeyHint="go"
              data-1p-ignore=""
              data-lpignore="true"
            />
            <button type="submit">Join</button>
          </form>
        </div>
      </div>
    </main>
  );
}
