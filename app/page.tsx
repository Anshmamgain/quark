'use client';

import { useRouter } from 'next/navigation';
import React from 'react';
import { generateRoomId } from '@/lib/client-utils';

export default function Page() {
  const router = useRouter();
  const [joinLink, setJoinLink] = React.useState('');

  const start = () => router.push(`/rooms/${generateRoomId()}`);
  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const v = joinLink.trim();
    if (!v) return;
    const id = v.includes('/rooms/') ? v.split('/rooms/')[1].split(/[?#]/)[0] : v;
    router.push(`/rooms/${id}`);
  };

  return (
    <main className="jr-home">
      <div className="jr-home-card">
        <div className="jr-brand jr-brand-big">
          <span className="jr-dot" /> Joyride
        </div>
        <h1>Stop saying &ldquo;can you see my screen?&rdquo;</h1>
        <p>
          A video call with one shared browser in the middle. You and your client both drive it.
          Click to take the wheel. No installs, no sign-up, just a link.
        </p>
        <button className="lk-button jr-cta" onClick={start}>
          Start a Joyride
        </button>
        <form onSubmit={join} className="jr-join">
          <input
            value={joinLink}
            onChange={(e) => setJoinLink(e.target.value)}
            placeholder="Or paste an invite link"
            aria-label="Invite link"
          />
          <button className="lk-button" type="submit">
            Join
          </button>
        </form>
      </div>
      <footer className="jr-foot">Open source. Self-hosted. Built on LiveKit and Neko.</footer>
    </main>
  );
}
