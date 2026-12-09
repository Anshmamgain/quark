# Quark

**Stop saying "can you see my screen?"**

Every client call hits the same wall. You share your screen, and the client watches. They point at something, and you hunt for it. They want to try it themselves, so you hand over remote control in an app they never installed. Or you paste a link and hope you both see the same thing.

Quark is a video call with **one shared browser in the middle**. You and your client both drive it. Click to take the wheel. No installs, no sign-up, just a link.

- **One link.** Send `https://your-host/rooms/<id>`. The client types a name and joins. No account, no download.
- **Video, audio and chat.** Faces and chat sit on the right.
- **A real shared Chrome.** It runs on your server and streams to everyone over WebRTC. Click it, or press **Drive**, to take the wheel. A pill shows who is driving, and everyone sees each other's named cursors.
- **Colour charges.** Like the three colour charges of a real quark, each person wears red, green or blue: on their tile, their speaking glow and the driver pill.
- **Nothing on your laptop.** The browser runs on your box, not on your machine. Your own tabs, cookies and passwords stay out of the call.
- **Open source and self-hosted.** One box runs everything. No per-seat fees.

```
┌──────────────────────────────────────────────┬──────────────┐
│ (◎) Quark  abcd-1234                 ● Client is driving     │
│ ┌──────────────────────────────────────────┐   ┌──────────┐  │
│ │                                          │   │   you    │  │
│ │   shared Chromium (anyone can drive)     │   └──────────┘  │
│ │                                          │   ┌──────────┐  │
│ │                                          │   │  client  │  │
│ └──────────────────────────────────────────┘   └──────────┘  │
│        ( mic  cam │ Drive │ invite  chat  people │ leave )   │
└──────────────────────────────────────────────────────────────┘
```

## Built for

- **Sales demos.** Open the prospect's real site or tool and let them click.
- **Building live with a client.** Open a preview together and fix things while they point.
- **Onboarding.** Set up a client's tools with them watching, in a browser you throw away after the call.

## How it works

One box. Four containers. [docker-compose.yml](deploy/docker-compose.yml)

| Part | What it does | Project |
|---|---|---|
| `caddy` | Automatic HTTPS. Routes `/rtc` to LiveKit, `/neko` to the browser, `/quark` to the app. | [Caddy](https://caddyserver.com) |
| `livekit` | Video, audio and chat (WebRTC SFU). | [LiveKit](https://github.com/livekit/livekit), Apache-2.0 |
| `neko` | The shared Chromium, streamed over WebRTC, with click-to-take control. | [Neko](https://github.com/m1k1o/neko), Apache-2.0 |
| `edge` | nginx on `:443`. Reads the TLS name without decrypting: `turn.*` goes to coturn, everything else to Caddy. | [nginx](https://nginx.org) |
| `coturn` | TURN/TLS relay on `:443`, so calls still work on networks that block UDP and high ports. LiveKit and Neko both hand it to clients. | [coturn](https://github.com/coturn/coturn) |
| `app` | This Next.js app (served under `/quark`): the room, the lobby, drive and let-go, chat and people. | Forked from [LiveKit Meet](https://github.com/livekit-examples/meet), Apache-2.0 |

The app asks Neko who is driving, and hands over the wheel, on the server side (`/quark/api/driver`, `/quark/api/control`), so the Neko admin password never reaches a browser.

**Hosting the page somewhere else.** The page can live on another site through a plain HTTP rewrite (for example, a Vercel rewrite from `yoursite.com/quark` to `https://quark.yoursite.com/quark`). Video and the shared browser always connect straight to the box, because rewrites cannot carry WebSockets or WebRTC.

## Run it

You need one Linux box with Docker and a public IP. A 4 vCPU / 8 GB machine (for example AWS c7i.xlarge, about $0.18 an hour) runs a call easily. In testing, Neko used under half of 1 core with 2 viewers.

1. Open these ports: `80/tcp`, `443/tcp`, `7881/tcp`, `7882/udp` (LiveKit), and `52000/tcp+udp` (Neko). Also allow all traffic from the box's own public IP (the TURN relay reaches LiveKit and Neko through it).
2. Point two hostnames at the box (A records): one for the app (e.g. `quark.example.com`) and one for the TURN relay (e.g. `turn.example.com`). No domain? Use `quark-1-2-3-4.sslip.io` for IP `1.2.3.4`. Use a fixed IP (on AWS, an Elastic IP), or a restart breaks the URL.
3. Copy the repo to the box, then:

```bash
cd deploy
cp .env.example .env
```

4. Fill in `.env`: the hostname, the public IP, and long random secrets (`openssl rand -hex 32`).
5. Start everything:

```bash
./up.sh
```

6. Open `https://<your-host>/quark`, click **Start a meeting**, and send the invite link.

**Wipe the browser after a call** (cookies, history, logins):

```bash
docker compose up -d --force-recreate neko
```

## Security

The shared browser is a real Chrome that every person on the call can drive. Treat it that way.

- **Never log your own accounts into it.** Use demo accounts, or let the client log into theirs, then wipe it after the call.
- **Anyone with the room link can join and drive.** Room IDs are random. Share links only with the people on the call.
- **The box holds nothing else.** No cloud keys, no IAM role. On AWS, require IMDSv2 with hop limit 1, so the browser cannot reach the metadata endpoint.
- **Chromium is locked down** ([chromium-policies.json](deploy/chromium-policies.json)): no DevTools, no password manager, no downloads, no extensions, and `file://`, internal `chrome://` pages, localhost and the cloud metadata IP are blocked.
- **Secrets live in `deploy/.env`.** It is git-ignored. Never commit it.

## Roadmap

- **Claude drives the browser.** Type `/claude open their pricing page and draft a FAQ` in chat. Claude acts in the same browser over CDP while everyone watches.
- One fresh browser per room, created on join and destroyed on leave.
- A lobby where the host admits guests.
- One-click call recording.

## License

Apache-2.0. Quark is built on LiveKit Meet (Apache-2.0, © LiveKit, Inc.) and runs Neko (Apache-2.0) and LiveKit server (Apache-2.0).
