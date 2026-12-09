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
  useRoomInfo,
  useTrackToggle,
  useTracks,
  type TrackReferenceOrPlaceholder,
} from '@livekit/components-react';
import toast from 'react-hot-toast';
import { BASE, CHARGES, type Layout } from './base';
import { place, type Rect } from './layout';
import { QuarkLogo } from './QuarkLogo';
import {
  BrowserIcon,
  BrowserOffIcon,
  CamIcon,
  CamOffIcon,
  ChatIcon,
  CloseIcon,
  LayoutIcon,
  LeaveIcon,
  LinkIcon,
  MicIcon,
  MicOffIcon,
  PeopleIcon,
  PinIcon,
  SendIcon,
  WheelIcon,
} from './icons';

type Panel = 'chat' | 'people' | null;
const PREFS = 'quark.view.v1';

function loadPrefs(): { layout: Layout; maxTiles: number } {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) || '{}');
    return {
      layout: ['auto', 'tiled', 'spotlight', 'sidebar'].includes(p.layout) ? p.layout : 'auto',
      maxTiles: Math.min(16, Math.max(2, Number(p.maxTiles) || 9)),
    };
  } catch {
    return { layout: 'auto', maxTiles: 9 };
  }
}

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

function useSize<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  React.useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }),
    );
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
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
  const { chatMessages, send } = useChat();

  // ---- shared state: is the browser on stage? (room metadata, synced for everyone)
  const { metadata } = useRoomInfo();
  const browserOnRoom = React.useMemo(() => {
    try {
      return (metadata ? JSON.parse(metadata) : {}).browser !== false;
    } catch {
      return true;
    }
  }, [metadata]);
  const [optimistic, setOptimistic] = React.useState<boolean | null>(null);
  React.useEffect(() => setOptimistic(null), [browserOnRoom]);
  const browserOn = optimistic ?? browserOnRoom;

  const toggleBrowser = React.useCallback(async () => {
    const next = !browserOn;
    setOptimistic(next);
    try {
      const r = await fetch(`${BASE}/api/room-state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: props.roomName, browser: next }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
    } catch (e) {
      setOptimistic(null);
      toast.error(`Could not ${next ? 'show' : 'hide'} the browser: ${(e as Error).message}`);
    }
  }, [browserOn, props.roomName]);

  // ---- local view: layout, max tiles, pin (remembered on this device)
  const [prefs, setPrefs] = React.useState(() => ({ layout: 'auto' as Layout, maxTiles: 9 }));
  React.useEffect(() => setPrefs(loadPrefs()), []);
  const savePrefs = (p: Partial<typeof prefs>) =>
    setPrefs((old) => {
      const next = { ...old, ...p };
      try {
        localStorage.setItem(PREFS, JSON.stringify(next));
      } catch {}
      return next;
    });
  const [pinned, setPinned] = React.useState<string | null>(null);
  const [panel, setPanel] = React.useState<Panel>(null);
  const [menu, setMenu] = React.useState(false);

  // ---- controls hide when the cursor rests, like Meet
  const [awake, setAwake] = React.useState(true);
  const hold = React.useRef(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  const wake = React.useCallback(() => {
    setAwake(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => !hold.current && setAwake(false), 2800);
  }, []);
  React.useEffect(() => {
    wake();
    return () => clearTimeout(timer.current);
  }, [wake]);
  const keepAwake = panel !== null || menu;

  // ---- keyboard: B shows or hides the browser
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key.toLowerCase() === 'b' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleBrowser();
      }
      if (e.key === 'Escape') {
        setMenu(false);
        setPanel(null);
      }
      wake();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleBrowser, wake]);

  // ---- who is on the canvas
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], {
    onlySubscribed: false,
  });
  const people = React.useMemo(
    () =>
      [...tracks].sort((a, b) => {
        if (a.participant.isLocal !== b.participant.isLocal) return a.participant.isLocal ? 1 : -1;
        return (a.participant.joinedAt?.getTime() ?? 0) - (b.participant.joinedAt?.getTime() ?? 0);
      }),
    [tracks],
  );
  const ids = React.useMemo(
    () => [...(browserOn ? ['browser'] : []), ...people.map((t) => t.participant.identity)],
    [browserOn, people],
  );
  const focus =
    pinned && ids.includes(pinned) ? pinned : browserOn ? 'browser' : (people.find((t) => !t.participant.isLocal)?.participant.identity ?? null);

  const [canvasRef, size] = useSize<HTMLDivElement>();
  const placed = place(prefs.layout, ids, focus, size.w, size.h, prefs.maxTiles);
  const last = React.useRef<Record<string, Rect>>({});
  Object.assign(last.current, placed.rects);

  const styleFor = (id: string): React.CSSProperties => {
    const r = placed.rects[id];
    const prev = last.current[id] ?? { x: size.w / 2 - 160, y: size.h / 2 - 90, w: 320, h: 180 };
    const box = r ?? prev;
    return {
      width: box.w,
      height: box.h,
      transform: `translate3d(${box.x}px, ${box.y}px, 0) scale(${r ? 1 : 0.92})`,
      opacity: r ? 1 : 0,
      pointerEvents: r ? 'auto' : 'none',
    };
  };

  // ---- driving
  const byName = React.useMemo(() => {
    const m: Record<string, Participant> = {};
    participants.forEach((p) => (m[p.name || p.identity] = p));
    return m;
  }, [participants]);
  const driverP = driver ? byName[driver] : undefined;
  const driverColor = driverP ? charges[driverP.identity] : 'var(--text)';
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

  // ---- unread chat
  const [unread, setUnread] = React.useState(0);
  const seen = React.useRef(0);
  React.useEffect(() => {
    if (panel === 'chat') {
      seen.current = chatMessages.length;
      setUnread(0);
    } else setUnread(Math.max(0, chatMessages.length - seen.current));
  }, [chatMessages.length, panel]);

  // ---- specular highlight follows the cursor across glass
  const onGlassMove = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  const pinBtn = (id: string) => (
    <button
      className={`q-pin lg ${pinned === id ? 'q-pinned' : ''}`}
      onClick={() => setPinned(pinned === id ? null : id)}
      aria-label={pinned === id ? 'Unpin' : 'Pin'}
      title={pinned === id ? 'Unpin' : 'Pin to the stage'}
    >
      <PinIcon size={16} />
      <span>{pinned === id ? 'Unpin' : 'Pin'}</span>
    </button>
  );

  return (
    <div
      className={`q-room ${awake || keepAwake ? 'q-awake' : ''} ${panel ? 'q-panel-open' : ''}`}
      onMouseMove={wake}
      onPointerDown={wake}
    >
      <GlassFilters />

      <header className="q-top">
        <div className="q-chip lg" onPointerMove={onGlassMove}>
          <QuarkLogo size={20} />
          <span className="q-word">Quark</span>
        </div>
        <div
          className={`q-chip lg q-driver ${driver ? 'q-driver-on' : ''} ${browserOn ? '' : 'q-gone'}`}
          style={{ ['--c' as string]: driverColor }}
          role="status"
          onPointerMove={onGlassMove}
        >
          <span className="q-driver-dot" />
          {driver ? (youDrive ? 'You are driving' : `${driver} is driving`) : 'Click the browser to drive'}
        </div>
      </header>

      <div className="q-canvas" ref={canvasRef}>
        <div key="browser" className="q-item q-browser" style={{ ...styleFor('browser'), ['--c' as string]: driver ? driverColor : 'transparent' }}>
          <iframe
            title="Shared browser"
            src={props.nekoSrc}
            allow="autoplay; fullscreen; clipboard-read; clipboard-write"
          />
          {pinBtn('browser')}
        </div>
        {people.map((t) => (
          <div key={t.participant.identity} className="q-item" style={styleFor(t.participant.identity)}>
            <Tile
              trackRef={t}
              color={charges[t.participant.identity] ?? CHARGES[0]}
              driving={!!driver && driver === (t.participant.name || t.participant.identity)}
            />
            {pinBtn(t.participant.identity)}
          </div>
        ))}
        {placed.overflow && (
          <button
            className="q-item q-overflow"
            style={{
              width: placed.overflow.rect.w,
              height: placed.overflow.rect.h,
              transform: `translate3d(${placed.overflow.rect.x}px, ${placed.overflow.rect.y}px, 0)`,
            }}
            onClick={() => setPanel('people')}
          >
            +{placed.overflow.count}
          </button>
        )}
      </div>

      <aside className="q-panel lg-heavy" aria-hidden={!panel} onPointerMove={onGlassMove}>
        <div className="q-panel-head">
          <h2>{panel === 'people' ? `People (${participants.length})` : 'Chat'}</h2>
          <button className="q-icon-btn" onClick={() => setPanel(null)} aria-label="Close panel">
            <CloseIcon size={18} />
          </button>
        </div>
        {panel === 'people' ? (
          <PeopleList participants={participants} charges={charges} driver={driver} pinned={pinned} setPinned={setPinned} />
        ) : (
          <ChatPanel messages={chatMessages} send={send} charges={charges} />
        )}
      </aside>

      {menu && (
        <div className="q-menu lg-heavy" role="dialog" aria-label="Change layout" onPointerMove={onGlassMove}>
          <h3>Change layout</h3>
          <div className="q-layouts" role="radiogroup">
            {(['auto', 'tiled', 'spotlight', 'sidebar'] as Layout[]).map((l) => (
              <button
                key={l}
                role="radio"
                aria-checked={prefs.layout === l}
                aria-label={l === 'auto' ? 'Auto' : l === 'tiled' ? 'Tiled' : l === 'spotlight' ? 'Spotlight' : 'Sidebar'}
                className={`q-layout ${prefs.layout === l ? 'q-on' : ''}`}
                onClick={() => savePrefs({ layout: l })}
              >
                <LayoutGlyph kind={l} />
                <span>{l === 'auto' ? 'Auto' : l === 'tiled' ? 'Tiled' : l === 'spotlight' ? 'Spotlight' : 'Sidebar'}</span>
              </button>
            ))}
          </div>
          <label className="q-slider">
            <span>Tiles</span>
            <input
              type="range"
              min={2}
              max={16}
              value={prefs.maxTiles}
              onChange={(e) => savePrefs({ maxTiles: Number(e.target.value) })}
            />
            <output>{prefs.maxTiles}</output>
          </label>
        </div>
      )}

      <nav
        className="q-dock lg lg-lens"
        aria-label="Call controls"
        onPointerMove={onGlassMove}
        onMouseEnter={() => (hold.current = true)}
        onMouseLeave={() => {
          hold.current = false;
          wake();
        }}
      >
        <MediaToggle source={Track.Source.Microphone} />
        <MediaToggle source={Track.Source.Camera} />
        {browserOn && (
          <button
            className={`q-btn q-wide ${youDrive ? 'q-solid' : ''}`}
            onClick={() => control(youDrive ? 'release' : 'take')}
            title={youDrive ? 'Let go of the browser' : 'Drive the shared browser'}
          >
            <WheelIcon />
            <span className="q-lbl q-lbl-on">{youDrive ? 'Let go' : 'Drive'}</span>
          </button>
        )}
        <button
          className={`q-btn ${browserOn ? '' : 'q-tint'}`}
          onClick={toggleBrowser}
          aria-pressed={browserOn}
          title={browserOn ? 'Hide the browser for everyone (B)' : 'Show the browser for everyone (B)'}
        >
          {browserOn ? <BrowserIcon /> : <BrowserOffIcon />}
          <span className="q-lbl">{browserOn ? 'Hide browser' : 'Show browser'}</span>
        </button>
        <button
          className={`q-btn ${menu ? 'q-tint' : ''}`}
          onClick={() => {
            setMenu(!menu);
            setPanel(null);
          }}
          title="Change layout"
        >
          <LayoutIcon />
          <span className="q-lbl">Layout</span>
        </button>
        <span className="q-sep" />
        <button className="q-btn" onClick={invite} title="Copy invite link">
          <LinkIcon />
          <span className="q-lbl">Invite</span>
        </button>
        <button
          className={`q-btn ${panel === 'chat' ? 'q-tint' : ''}`}
          onClick={() => {
            setPanel(panel === 'chat' ? null : 'chat');
            setMenu(false);
          }}
          title="Chat"
        >
          <ChatIcon />
          <span className="q-lbl">Chat</span>
          {unread > 0 && <span className="q-badge">{unread}</span>}
        </button>
        <button
          className={`q-btn ${panel === 'people' ? 'q-tint' : ''}`}
          onClick={() => {
            setPanel(panel === 'people' ? null : 'people');
            setMenu(false);
          }}
          title="People"
        >
          <PeopleIcon />
          <span className="q-lbl">People</span>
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

/** Refraction for Liquid Glass. Chromium reads it through backdrop-filter: url(); others fall back to blur. */
function GlassFilters() {
  React.useEffect(() => {
    const brands = (navigator as any).userAgentData?.brands as { brand: string }[] | undefined;
    if (brands?.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand))) {
      document.documentElement.classList.add('lg-refract');
    }
  }, []);
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="quark-lens" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.022" numOctaves="2" seed="11" result="noise" />
        <feGaussianBlur in="noise" stdDeviation="1.6" result="soft" />
        <feDisplacementMap in="SourceGraphic" in2="soft" scale="22" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

function LayoutGlyph({ kind }: { kind: Layout }) {
  const s = { fill: 'currentColor' };
  return (
    <svg width="52" height="36" viewBox="0 0 52 36" aria-hidden="true">
      {kind === 'auto' && (
        <>
          <rect x="1" y="1" width="34" height="34" rx="5" {...s} opacity=".85" />
          <rect x="38" y="1" width="13" height="10" rx="3" {...s} opacity=".45" />
          <rect x="38" y="13" width="13" height="10" rx="3" {...s} opacity=".45" />
          <path d="M44.5 26.5v6M41.5 29.5h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
        </>
      )}
      {kind === 'tiled' && (
        <>
          <rect x="1" y="1" width="24" height="16" rx="4" {...s} opacity=".7" />
          <rect x="27" y="1" width="24" height="16" rx="4" {...s} opacity=".7" />
          <rect x="1" y="19" width="24" height="16" rx="4" {...s} opacity=".7" />
          <rect x="27" y="19" width="24" height="16" rx="4" {...s} opacity=".7" />
        </>
      )}
      {kind === 'spotlight' && <rect x="1" y="1" width="50" height="34" rx="5" {...s} opacity=".85" />}
      {kind === 'sidebar' && (
        <>
          <rect x="1" y="1" width="36" height="34" rx="5" {...s} opacity=".85" />
          <rect x="39" y="1" width="12" height="10.5" rx="3" {...s} opacity=".45" />
          <rect x="39" y="12.75" width="12" height="10.5" rx="3" {...s} opacity=".45" />
          <rect x="39" y="24.5" width="12" height="10.5" rx="3" {...s} opacity=".45" />
        </>
      )}
    </svg>
  );
}

function MediaToggle({ source }: { source: Track.Source.Microphone | Track.Source.Camera }) {
  const { toggle, enabled, pending } = useTrackToggle({
    source,
    onDeviceError: () =>
      toast.error('Your browser blocked the camera or mic. Allow it in the address bar.', { id: 'media-blocked' }),
  });
  const mic = source === Track.Source.Microphone;
  const label = mic ? (enabled ? 'Mute' : 'Unmute') : enabled ? 'Camera off' : 'Camera on';
  return (
    <button
      className={`q-btn ${enabled ? '' : 'q-off'}`}
      onClick={() => toggle()}
      disabled={pending}
      aria-pressed={enabled}
      aria-label={label}
      title={label}
    >
      {mic ? enabled ? <MicIcon /> : <MicOffIcon /> : enabled ? <CamIcon /> : <CamOffIcon />}
    </button>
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
  const hasVideo = isTrackReference(trackRef) && !!trackRef.publication && !trackRef.publication.isMuted;
  return (
    <figure className={`q-tile ${speaking ? 'q-speaking' : ''}`} style={{ ['--c' as string]: color }}>
      {hasVideo ? (
        <VideoTrack trackRef={trackRef as any} className="q-video" />
      ) : (
        <div className="q-avatar">
          <span>{name.slice(0, 1).toUpperCase()}</span>
        </div>
      )}
      <figcaption className="q-name">
        {!p.isMicrophoneEnabled && <MicOffIcon size={14} />}
        <span>{p.isLocal ? 'You' : name}</span>
        {driving && <WheelIcon size={14} />}
      </figcaption>
    </figure>
  );
}

function PeopleList({
  participants,
  charges,
  driver,
  pinned,
  setPinned,
}: {
  participants: Participant[];
  charges: Record<string, string>;
  driver: string | null;
  pinned: string | null;
  setPinned: (id: string | null) => void;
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
            <button
              className={`q-icon-btn ${pinned === p.identity ? 'q-pinned-ico' : ''}`}
              onClick={() => setPinned(pinned === p.identity ? null : p.identity)}
              aria-label={pinned === p.identity ? `Unpin ${name}` : `Pin ${name}`}
              title={pinned === p.identity ? 'Unpin' : 'Pin to the stage'}
            >
              <PinIcon size={16} />
            </button>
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
        {messages.length === 0 && <li className="q-empty">No messages yet.</li>}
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
          placeholder="Message everyone"
          aria-label="Message"
          name="chat-message"
          autoComplete="off"
          autoCorrect="on"
          enterKeyHint="send"
          data-1p-ignore=""
          data-lpignore="true"
        />
        <button className="q-icon-btn" type="submit" aria-label="Send">
          <SendIcon size={18} />
        </button>
      </form>
    </>
  );
}
