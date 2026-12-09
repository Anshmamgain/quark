'use client';

import * as React from 'react';
import { Participant, Track } from 'livekit-client';
import {
  RoomAudioRenderer,
  VideoTrack,
  isTrackReference,
  useChat,
  useIsSpeaking,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useTrackToggle,
  useTracks,
  type TrackReferenceOrPlaceholder,
} from '@livekit/components-react';
import toast from 'react-hot-toast';
import { BASE, CHARGES } from './base';
import { QuarkLogo } from './QuarkLogo';
import {
  CamIcon,
  CamOffIcon,
  ChatIcon,
  CloseIcon,
  LeaveIcon,
  LinkIcon,
  MicIcon,
  MicOffIcon,
  PeopleIcon,
  SendIcon,
  WheelIcon,
} from './icons';

type Panel = 'chat' | 'people' | null;

/** Each person wears one colour charge, by the order they joined. */
function useCharges(participants: Participant[]) {
  return React.useMemo(() => {
    const sorted = [...participants].sort(
      (a, b) => (a.joinedAt?.getTime() ?? 0) - (b.joinedAt?.getTime() ?? 0),
    );
    const map: Record<string, string> = {};
    sorted.forEach((p, i) => (map[p.identity] = CHARGES[i % CHARGES.length]));
    return map;
  }, [participants]);
}

function useDriver() {
  const [driver, setDriver] = React.useState<string | null>(null);
  React.useEffect(() => {
    let stop = false;
    async function tick() {
      try {
        const d: { driver: string | null } = await fetch(`${BASE}/api/driver`, {
          cache: 'no-store',
        }).then((r) => r.json());
        if (!stop) setDriver(d.driver);
      } catch {
        /* keep the last value */
      }
    }
    const t = setInterval(tick, 1200);
    tick();
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, []);
  return [driver, setDriver] as const;
}

export function QuarkRoom(props: {
  roomName: string;
  nekoSrc: string;
  nekoName: string;
  onLeave: () => void;
}) {
  const room = useRoomContext();
  const participants = useParticipants();
  const charges = useCharges(participants);
  const [driver, setDriver] = useDriver();
  const [panel, setPanel] = React.useState<Panel>(null);
  const [unread, setUnread] = React.useState(0);
  const { chatMessages, send } = useChat();
  const lastSeen = React.useRef(0);

  React.useEffect(() => {
    if (panel === 'chat') {
      lastSeen.current = chatMessages.length;
      setUnread(0);
    } else {
      setUnread(Math.max(0, chatMessages.length - lastSeen.current));
    }
  }, [chatMessages.length, panel]);

  const byName = React.useMemo(() => {
    const m: Record<string, Participant> = {};
    participants.forEach((p) => (m[p.name || p.identity] = p));
    return m;
  }, [participants]);
  const driverP = driver ? byName[driver] : undefined;
  const driverColor = driverP ? charges[driverP.identity] : '#EEF1F8';
  const youDrive = driver === props.nekoName;

  const control = React.useCallback(
    async (action: 'take' | 'release') => {
      try {
        const r = await fetch(`${BASE}/api/control`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, name: props.nekoName }),
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'The browser did not answer.');
        setDriver(action === 'take' ? props.nekoName : null);
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
    [props.nekoName, setDriver],
  );

  const invite = React.useCallback(() => {
    const link = `${window.location.origin}${BASE}/rooms/${props.roomName}`;
    navigator.clipboard
      .writeText(link)
      .then(() => toast.success('Invite link copied'))
      .catch(() => toast(link));
  }, [props.roomName]);

  return (
    <div className={`q-room ${panel ? 'q-panel-open' : ''}`}>
      <div className="q-field" aria-hidden="true" />

      <header className="q-top">
        <div className="q-glass q-id">
          <QuarkLogo size={22} />
          <span className="q-word">Quark</span>
          <span className="q-code">{props.roomName}</span>
        </div>
        <div
          className={`q-glass q-driver ${driver ? 'q-driver-on' : ''}`}
          style={{ ['--c' as string]: driverColor }}
          role="status"
        >
          <span className="q-driver-dot" />
          {driver
            ? youDrive
              ? 'You are driving'
              : `${driver} is driving`
            : 'Nobody is driving. Click the browser to take the wheel.'}
        </div>
      </header>

      <main className="q-stage">
        <div className="q-browser" style={{ ['--c' as string]: driver ? driverColor : 'transparent' }}>
          <iframe
            title="Shared browser"
            src={props.nekoSrc}
            allow="autoplay; fullscreen; clipboard-read; clipboard-write"
          />
        </div>
      </main>

      <Rail charges={charges} driver={driver} />

      <aside className="q-glass q-panel" aria-hidden={!panel}>
        <div className="q-panel-head">
          <h2>{panel === 'people' ? `People (${participants.length})` : 'Chat'}</h2>
          <button className="q-icon-btn" onClick={() => setPanel(null)} aria-label="Close panel">
            <CloseIcon size={18} />
          </button>
        </div>
        {panel === 'people' ? (
          <PeopleList participants={participants} charges={charges} driver={driver} />
        ) : (
          <ChatPanel messages={chatMessages} send={send} charges={charges} />
        )}
      </aside>

      <nav className="q-glass q-dock" aria-label="Call controls">
        <MediaToggle source={Track.Source.Microphone} />
        <MediaToggle source={Track.Source.Camera} />
        <span className="q-sep" />
        <button
          className={`q-btn q-wheel ${youDrive ? 'q-wheel-on' : ''}`}
          onClick={() => control(youDrive ? 'release' : 'take')}
          title={youDrive ? 'Let go of the browser' : 'Drive the shared browser'}
        >
          <WheelIcon />
          <span>{youDrive ? 'Let go' : 'Drive'}</span>
        </button>
        <span className="q-sep" />
        <button className="q-btn q-round" onClick={invite} title="Copy invite link" aria-label="Copy invite link">
          <LinkIcon />
        </button>
        <button
          className={`q-btn q-round ${panel === 'chat' ? 'q-active' : ''}`}
          onClick={() => setPanel(panel === 'chat' ? null : 'chat')}
          title="Chat"
          aria-label="Chat"
        >
          <ChatIcon />
          {unread > 0 && <span className="q-badge">{unread}</span>}
        </button>
        <button
          className={`q-btn q-round ${panel === 'people' ? 'q-active' : ''}`}
          onClick={() => setPanel(panel === 'people' ? null : 'people')}
          title="People"
          aria-label="People"
        >
          <PeopleIcon />
        </button>
        <button
          className="q-btn q-leave"
          onClick={() => {
            room.disconnect();
            props.onLeave();
          }}
          title="Leave call"
          aria-label="Leave call"
        >
          <LeaveIcon />
        </button>
      </nav>
      <RoomAudioRenderer />
    </div>
  );
}

function MediaToggle({ source }: { source: Track.Source.Microphone | Track.Source.Camera }) {
  const { toggle, enabled, pending } = useTrackToggle({
    source,
    onDeviceError: () =>
      toast.error('Your browser blocked the camera or mic. Allow it in the address bar.'),
  });
  const mic = source === Track.Source.Microphone;
  return (
    <button
      className={`q-btn q-round ${enabled ? '' : 'q-off'}`}
      onClick={() => toggle()}
      disabled={pending}
      aria-pressed={enabled}
      aria-label={mic ? (enabled ? 'Mute' : 'Unmute') : enabled ? 'Turn camera off' : 'Turn camera on'}
      title={mic ? (enabled ? 'Mute' : 'Unmute') : enabled ? 'Turn camera off' : 'Turn camera on'}
    >
      {mic ? enabled ? <MicIcon /> : <MicOffIcon /> : enabled ? <CamIcon /> : <CamOffIcon />}
    </button>
  );
}

function Rail({ charges, driver }: { charges: Record<string, string>; driver: string | null }) {
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], {
    onlySubscribed: false,
  });
  return (
    <div className="q-rail">
      {tracks.map((t) => (
        <Tile
          key={`${t.participant.identity}-${t.source}`}
          trackRef={t}
          color={charges[t.participant.identity] ?? CHARGES[0]}
          driving={!!driver && driver === (t.participant.name || t.participant.identity)}
        />
      ))}
    </div>
  );
}

function Tile({
  trackRef,
  color,
  driving,
}: {
  trackRef: TrackReferenceOrPlaceholder;
  color: string;
  driving: boolean;
}) {
  const p = trackRef.participant;
  const speaking = useIsSpeaking(p);
  const name = p.name || p.identity;
  const hasVideo =
    isTrackReference(trackRef) && !!trackRef.publication && !trackRef.publication.isMuted;
  const micOn = p.isMicrophoneEnabled;
  return (
    <figure
      className={`q-tile ${speaking ? 'q-speaking' : ''}`}
      style={{ ['--c' as string]: color }}
    >
      {hasVideo ? (
        <VideoTrack trackRef={trackRef as any} className="q-video" />
      ) : (
        <div className="q-avatar">
          <span>{name.slice(0, 1).toUpperCase()}</span>
        </div>
      )}
      <figcaption className="q-name">
        {!micOn && <MicOffIcon size={14} />}
        <span>{p.isLocal ? `${name} (you)` : name}</span>
        {driving && <WheelIcon size={14} />}
      </figcaption>
    </figure>
  );
}

function PeopleList({
  participants,
  charges,
  driver,
}: {
  participants: Participant[];
  charges: Record<string, string>;
  driver: string | null;
}) {
  return (
    <ul className="q-people">
      {participants.map((p) => {
        const name = p.name || p.identity;
        return (
          <li key={p.identity} style={{ ['--c' as string]: charges[p.identity] }}>
            <span className="q-person-dot">{name.slice(0, 1).toUpperCase()}</span>
            <span className="q-person-name">{p.isLocal ? `${name} (you)` : name}</span>
            {driver === name && <span className="q-person-tag">Driving</span>}
            <span className="q-person-mic">{p.isMicrophoneEnabled ? <MicIcon size={16} /> : <MicOffIcon size={16} />}</span>
          </li>
        );
      })}
    </ul>
  );
}

function ChatPanel({
  messages,
  send,
  charges,
}: {
  messages: ReturnType<typeof useChat>['chatMessages'];
  send: ReturnType<typeof useChat>['send'];
  charges: Record<string, string>;
}) {
  const [text, setText] = React.useState('');
  const list = React.useRef<HTMLOListElement>(null);
  const { localParticipant } = useLocalParticipant();
  React.useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);
  return (
    <>
      <ol className="q-messages" ref={list}>
        {messages.length === 0 && (
          <li className="q-empty">Messages stay in this call. Drop a link and anyone can open it in the shared browser.</li>
        )}
        {messages.map((m) => {
          const mine = m.from?.identity === localParticipant.identity;
          return (
            <li key={m.id ?? m.timestamp} className={mine ? 'q-mine' : ''}>
              <span className="q-from" style={{ color: charges[m.from?.identity ?? ''] }}>
                {mine ? 'You' : m.from?.name || m.from?.identity || 'Someone'}
              </span>
              <p>{m.message}</p>
            </li>
          );
        })}
      </ol>
      <form
        className="q-compose"
        onSubmit={(e) => {
          e.preventDefault();
          const v = text.trim();
          if (!v) return;
          send(v);
          setText('');
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Send a message"
          aria-label="Message"
        />
        <button className="q-icon-btn" type="submit" aria-label="Send">
          <SendIcon size={18} />
        </button>
      </form>
    </>
  );
}
