'use client';

import * as React from 'react';
import { Track } from 'livekit-client';
import {
  Chat,
  ControlBar,
  LayoutContextProvider,
  ParticipantTile,
  RoomAudioRenderer,
  TrackLoop,
  formatChatMessageLinks,
  useTracks,
} from '@livekit/components-react';
import toast from 'react-hot-toast';

/**
 * The Joyride stage: the shared browser on the left, faces and chat on the right.
 * The shared browser is a Neko Chromium served on the same origin under /neko.
 * Whoever clicks inside it takes control (Neko "implicit hosting").
 */
export function JoyrideStage(props: { roomName: string; nekoSrc: string; nekoName: string }) {
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], {
    onlySubscribed: false,
  });
  const [driver, setDriver] = React.useState<string | null>(null);

  // Who is driving? The app asks Neko server side (see app/api/driver).
  React.useEffect(() => {
    let stop = false;
    async function tick() {
      try {
        const d: { driver: string | null } = await fetch('/api/driver', { cache: 'no-store' }).then(
          (r) => r.json(),
        );
        if (!stop) setDriver(d.driver);
      } catch {
        /* keep the last value */
      }
    }
    const t = setInterval(tick, 1500);
    tick();
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, []);

  const copyInvite = React.useCallback(() => {
    const link = `${window.location.origin}/rooms/${props.roomName}`;
    navigator.clipboard
      .writeText(link)
      .then(() => toast.success('Invite link copied'))
      .catch(() => toast(link));
  }, [props.roomName]);

  const youDrive = driver === props.nekoName;

  return (
    <LayoutContextProvider>
      <div className="jr-shell">
        <header className="jr-top">
          <div className="jr-brand">
            <span className="jr-dot" /> Joyride
          </div>
          <div className={`jr-driver ${youDrive ? 'jr-driver-you' : ''}`}>
            {driver
              ? youDrive
                ? 'You are driving'
                : `${driver} is driving`
              : 'Nobody is driving. Click the browser to drive.'}
          </div>
          <button className="lk-button jr-invite" onClick={copyInvite}>
            Copy invite link
          </button>
        </header>

        <section className="jr-browser">
          <iframe
            title="Shared browser"
            src={props.nekoSrc}
            allow="autoplay; fullscreen; clipboard-read; clipboard-write"
          />
        </section>

        <aside className="jr-side">
          <div className="jr-faces">
            <TrackLoop tracks={tracks}>
              <ParticipantTile />
            </TrackLoop>
          </div>
          <div className="jr-chat">
            <Chat messageFormatter={formatChatMessageLinks} />
          </div>
          <ControlBar
            variation="minimal"
            controls={{ microphone: true, camera: true, screenShare: false, chat: false, leave: true }}
          />
        </aside>
        <RoomAudioRenderer />
      </div>
    </LayoutContextProvider>
  );
}

