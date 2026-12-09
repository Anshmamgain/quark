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

  React.useEffect(() => {
    if (props.serverUrl) new Room().prepareConnection(props.serverUrl);
  }, [props.serverUrl]);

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
