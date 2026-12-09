'use client';

import React from 'react';
import { ConnectionDetails } from '@/lib/types';
import { LocalUserChoices, PreJoin, RoomContext } from '@livekit/components-react';
import {
  Room,
  RoomEvent,
  RoomOptions,
  VideoCodec,
  VideoPresets,
} from 'livekit-client';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { BASE } from '@/lib/base';
import { QuarkLogo } from '@/lib/QuarkLogo';
import { QuarkRoom } from '@/lib/QuarkRoom';

export function PageClientImpl(props: {
  roomName: string;
  serverUrl?: string;
  region?: string;
  hq: boolean;
  codec: VideoCodec;
  singlePeerConnection: boolean;
}) {
  const [choices, setChoices] = React.useState<LocalUserChoices>();
  const [details, setDetails] = React.useState<ConnectionDetails>();

  // LiveKit's PreJoin names its field "username", so Safari offers saved passwords (key icon).
  // Rename it and switch autofill off; it is a display name, not a credential.
  React.useEffect(() => {
    if (details) return;
    const want: Record<string, string> = {
      id: 'display-name',
      name: 'display-name',
      autocomplete: 'off',
      autocapitalize: 'words',
      autocorrect: 'off',
      spellcheck: 'false',
      enterkeyhint: 'go',
      'aria-label': 'Your name',
      'data-1p-ignore': '',
      'data-lpignore': 'true',
      'data-form-type': 'other',
    };
    // only write what differs, so the watcher below never loops
    const patch = () => {
      const el = document.querySelector<HTMLInputElement>('.q-lobby input.lk-form-control');
      if (!el) return null;
      for (const [k, v] of Object.entries(want)) if (el.getAttribute(k) !== v) el.setAttribute(k, v);
      const form = el.closest('form');
      if (form && form.getAttribute('autocomplete') !== 'off') form.setAttribute('autocomplete', 'off');
      return el;
    };
    // React re-renders the field and puts name="username" back, so keep watching it
    const mo = new MutationObserver(() => patch());
    const el = patch();
    if (el) mo.observe(el, { attributes: true, attributeFilter: ['name', 'id', 'autocomplete'] });
    const tree = new MutationObserver(() => {
      const e = patch();
      if (e) {
        tree.disconnect();
        mo.observe(e, { attributes: true, attributeFilter: ['name', 'id', 'autocomplete'] });
      }
    });
    if (!el) tree.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      tree.disconnect();
    };
  }, [details]);

  const onSubmit = React.useCallback(
    async (values: LocalUserChoices) => {
      const url = new URL(`${BASE}/api/connection-details`, window.location.origin);
      url.searchParams.append('roomName', props.roomName);
      url.searchParams.append('participantName', values.username);
      const r = await fetch(url.toString());
      if (!r.ok) {
        toast.error('Could not join the room. Try again.');
        return;
      }
      setDetails(await r.json());
      setChoices(values);
    },
    [props.roomName],
  );

  if (!details || !choices) {
    return (
      <main className="q-lobby">
        <div className="q-field" aria-hidden="true" />
        <div className="q-glass q-lobby-card">
          <div className="q-lobby-head">
            <QuarkLogo size={30} />
            <div>
              <h1>Ready to join?</h1>
              <p>
                Room <strong>{props.roomName}</strong>. Check your camera, type your name, and join.
              </p>
            </div>
          </div>
          <PreJoin
            defaults={{ username: '', videoEnabled: true, audioEnabled: true }}
            onSubmit={onSubmit}
            onError={(e) => console.error(e)}
            joinLabel="Join"
            userLabel="Your name"
          />
        </div>
      </main>
    );
  }

  return <Call details={details} choices={choices} codec={props.codec} />;
}

function Call(props: { details: ConnectionDetails; choices: LocalUserChoices; codec: VideoCodec }) {
  const router = useRouter();
  const options = React.useMemo(
    (): RoomOptions => ({
      videoCaptureDefaults: {
        deviceId: props.choices.videoDeviceId ?? undefined,
        resolution: VideoPresets.h720.resolution,
      },
      publishDefaults: {
        videoCodec: props.codec || 'vp9',
        videoSimulcastLayers: [VideoPresets.h360, VideoPresets.h180],
        red: true,
        dtx: false,
      },
      audioCaptureDefaults: { deviceId: props.choices.audioDeviceId ?? undefined },
      adaptiveStream: true,
      dynacast: true,
    }),
    [props.choices, props.codec],
  );
  const room = React.useMemo(() => new Room(options), [options]);

  React.useEffect(() => {
    const onErr = (e: Error) =>
      toast.error(
        e.name === 'NotAllowedError'
          ? 'Your browser blocked the camera or mic. Allow it in the address bar.'
          : `Something went wrong: ${e.message}`,
        { id: e.name === 'NotAllowedError' ? 'media-blocked' : 'call-error' },
      );
    room.on(RoomEvent.MediaDevicesError, onErr);
    room
      .connect(props.details.serverUrl, props.details.participantToken, { autoSubscribe: true })
      .then(async () => {
        if (props.choices.videoEnabled) await room.localParticipant.setCameraEnabled(true).catch(onErr);
        if (props.choices.audioEnabled)
          await room.localParticipant.setMicrophoneEnabled(true).catch(onErr);
      })
      .catch(onErr);
    return () => {
      room.off(RoomEvent.MediaDevicesError, onErr);
      room.disconnect();
    };
  }, [room, props.details, props.choices]);

  const nekoSrc = `${props.details.nekoUrl}?embed=1&usr=${encodeURIComponent(
    props.details.nekoName,
  )}&pwd=${encodeURIComponent(props.details.nekoPassword)}`;

  return (
    <RoomContext.Provider value={room}>
      <QuarkRoom
        roomName={props.details.roomName}
        nekoName={props.details.nekoName}
        nekoSrc={nekoSrc}
        onLeave={() => router.push('/')}
      />
    </RoomContext.Provider>
  );
}
