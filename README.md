<p align="center">
  <img src="docs/quark-logo.svg" width="88" alt="Quark logo: three colour charges in one orbit">
</p>

<h1 align="center">Quark</h1>

<p align="center"><b>Talk face to face and drive one shared browser together.</b><br>
A video call with a real Chrome in the middle. Anyone on the call can take the wheel.</p>

<p align="center">
  <a href="https://anshmamgain.com/quark"><b>Live demo</b></a> ·
  <a href="#run-it-on-your-own-box">Self-host in 10 minutes</a> ·
  <a href="#how-it-works">How it works</a>
</p>

<p align="center"><img src="docs/room.jpg" alt="A Quark call: a shared Chrome showing Wikipedia's Quark page on the left, two people on the right, a glass control bar at the bottom"></p>

---

## The problem

Every client call hits the same wall.

You share your screen, and the client watches. They point at something, and you hunt for it. They want to try it themselves, so you hand over remote control in an app they never installed. Or you paste a link and hope you both see the same page, logged in as the same person.

Screen sharing is one-way. Remote-control tools need installs and expose your own machine. Co-browsing tools need a script on the site you want to show.

## The 30-second pitch

Quark is a video call with **one shared browser in the middle**.

1. You click **Start a meeting** and send the link.
2. Your client types their name and joins. No account, no download.
3. You both see the same live Chrome. Either of you clicks into it, or presses **Drive**, to take the wheel. A pill shows who is driving, and you see each other's named cursors.
4. When you just want to talk, hide the browser with one click (or the <kbd>B</kbd> key) and the call becomes two big faces.

The browser runs on your server, not on your laptop, so your own tabs, cookies and passwords never enter the call.

## Built for

- **Sales demos.** Open the prospect's real site or tool and let them click.
- **Building live with a client.** Open a preview together and fix things while they point.
- **Onboarding.** Set up a client's tools with them watching, in a browser you throw away after the call.

## Features

| | |
|---|---|
| **A real shared Chrome** | Streamed over WebRTC at 720p/30, H.264, tuned for low latency. Click-to-take control, a "who is driving" pill, named cursors for everyone. |
| **Video, audio and chat** | Self-hosted LiveKit. Faces get a speaking glow; chat and people panels slide in from the right. |
| **Layouts like Google Meet** | Auto, Tiled, Spotlight and Sidebar, a max-tiles slider, and pin on any tile. Tiles spring between layouts; the browser never reloads. |
| **Browser on / off for everyone** | One button (or <kbd>B</kbd>) hides the browser for the whole room. The session stays alive, so tabs and logins survive. |
| **Works behind strict firewalls** | A TURN/TLS relay on port 443, so calls connect on office networks that block UDP and high ports. |
| **No sign-up, no install** | A room is a link. Names are typed in the lobby. |
| **Liquid Glass UI** | Frosted, refracting controls that rest out of sight until you move the mouse. Light theme, Inter type. |

<table>
  <tr>
    <td><img src="docs/tiled.jpg" alt="Tiled layout: the shared browser and two people in an even grid"></td>
    <td><img src="docs/browser-off.jpg" alt="Browser hidden: two faces side by side"></td>
  </tr>
  <tr>
    <td align="center">Tiled: the browser is just another tile</td>
    <td align="center">Browser off: just the two of you</td>
  </tr>
  <tr>
    <td><img src="docs/layouts.jpg" alt="The Change layout menu: Auto, Tiled, Spotlight, Sidebar and a tiles slider"></td>
    <td><img src="docs/lobby.jpg" alt="The lobby: camera preview, microphone and camera pickers, a name field and a Join button"></td>
  </tr>
  <tr>
    <td align="center">Change layout, Meet-style</td>
    <td align="center">The lobby: check your camera, type a name, join</td>
  </tr>
</table>

## How it works

One box runs everything. [`deploy/docker-compose.yml`](deploy/docker-compose.yml)

```
                ┌──────────────── one Linux box ────────────────┐
 browser ──443──┤ edge (nginx, SNI) ─┬─ turn.*  → coturn (TURN/TLS relay)
                │                    └─ else    → Caddy (HTTPS)
                │                                  ├─ /quark → app (Next.js)
                │                                  ├─ /rtc   → LiveKit (video, audio, chat)
                │                                  └─ /neko  → Neko (the shared Chrome)
 media ── UDP ──┤ LiveKit :7882   Neko :52000   (direct; the relay is the fallback)
                └───────────────────────────────────────────────┘
```

| Part | What it does | Project |
|---|---|---|
| `app` | This Next.js app, served under `/quark`: the lobby, the room, layouts, drive and let-go, chat and people. | Forked from [LiveKit Meet](https://github.com/livekit-examples/meet) |
| `livekit` | Video, audio and chat (WebRTC SFU). | [LiveKit](https://github.com/livekit/livekit) |
| `neko` | The shared Chromium in Docker, streamed over WebRTC, with click-to-take control. | [Neko](https://github.com/m1k1o/neko) |
| `caddy` | Automatic HTTPS and routing. | [Caddy](https://caddyserver.com) |
| `edge` | nginx on `:443`. Reads the TLS server name without decrypting and sends `turn.*` to coturn, everything else to Caddy. | [nginx](https://nginx.org) |
| `coturn` | TURN/TLS relay for LiveKit and Neko. | [coturn](https://github.com/coturn/coturn) |

A few details worth knowing:

- **The admin password never reaches a browser.** The app asks Neko who is driving, and hands over the wheel, on the server (`/quark/api/driver`, `/quark/api/control`).
- **"Browser on/off" lives in LiveKit room metadata**, so everyone in the room, including late joiners, sees the same thing.
- **Layouts are computed, not CSS grids.** Every tile is absolutely positioned and springs to its new place, so the shared browser's iframe is never re-mounted and its session never drops.
- **The page can live on another site.** A plain HTTP rewrite works (for example a Vercel rewrite from `yoursite.com/quark` to `https://quark.yoursite.com/quark`). Video and the shared browser always connect straight to the box, because rewrites cannot carry WebSockets or WebRTC.

## Run it on your own box

You need one Linux box with Docker and a public, fixed IP. A 4 vCPU / 8 GB machine (for example AWS `c7i.xlarge`, about $0.18 an hour) runs a call easily: the shared browser uses about a quarter of one core while scrolling.

**1. Open these ports** in the firewall: `80/tcp`, `443/tcp`, `7881/tcp`, `7882/udp` (LiveKit) and `52000/tcp+udp` (Neko). Also allow all traffic from the box's own public IP, so the TURN relay can reach LiveKit and Neko.

**2. Point two hostnames at the box** (A records): one for the app, one for the relay, for example `quark.example.com` and `turn.example.com`. No domain yet? `quark-1-2-3-4.sslip.io` works for IP `1.2.3.4`.

**3. Configure and start:**

```bash
git clone https://github.com/Anshmamgain/quark.git && cd quark/deploy
cp .env.example .env      # fill in hostnames, IPs and long random secrets (openssl rand -hex 32)
./up.sh                   # renders the LiveKit and coturn configs, builds the app, starts everything
```

**4. Open** `https://quark.example.com/quark`, click **Start a meeting**, and send the invite link.

**Wipe the shared browser after every call** (cookies, history, logins):

```bash
docker compose up -d --force-recreate neko
```

## Security

The shared browser is a real Chrome that every person on the call can drive. Treat it that way.

- **Never log your own accounts into it.** Use demo accounts, or let the client log into theirs, then wipe it after the call.
- **Anyone with the room link can join and drive.** Room IDs are random; share links only with the people on the call.
- **The box holds nothing else.** No cloud keys, no IAM role. On AWS, require IMDSv2 with hop limit 1, so the browser cannot reach the metadata endpoint.
- **Chromium is locked down** ([`chromium-policies.json`](deploy/chromium-policies.json)): no DevTools, no password manager, no downloads, no extensions; `file://`, internal `chrome://` pages, localhost and the cloud metadata IP are blocked.
- **Secrets live in `deploy/.env`** (git-ignored). The TURN credential is sent to clients so they can use the relay; rotate it if a room link leaks.

## Roadmap

- **Claude drives the browser.** Type `/claude open their pricing page and draft a FAQ` in chat; Claude acts in the same browser over CDP while everyone watches.
- A fresh browser per room, created on join and destroyed on leave.
- A lobby where the host admits guests.
- One-click recording.
- Pick the server region per call (latency follows distance: put the box between the people on the call).

## License

[Apache-2.0](LICENSE). Quark is a fork of LiveKit Meet (Apache-2.0, © LiveKit, Inc.), so it keeps the same licence; see [NOTICE](NOTICE). It runs LiveKit server, Neko, Caddy, nginx and coturn as unmodified Docker images under their own licences.

Built by [Ansh Mamgain](https://anshmamgain.com).
