# dsh-siri-aura

**English** · [简体中文](README.zh-CN.md)

Apple Intelligence-inspired luminous aura shockwave, ambient edge marquee, and voice-reactive glow for **DeepSeek Harness (DSH)** — with a built-in settings page in the DSH Settings sidebar.

![Luminous aura cloud filling the Harness window during expansion](docs/images/aura-cloud.png)

> Real screenshots taken from a running DSH client (macOS, light theme). No rendered or synthetic mockups.

---

## Features

- **Synchronized send shockwave** — submitting a message (Send click or Enter) erupts a full luminous color aura from the **Send button**. Because the button sits near the bottom edge, the **bottom window border ignites first**; the light bands climb both sides and converge at the **corner farthest from the button** exactly as the interior expansion arrives.
- **Full-area aura cloud** — during expansion the whole region inside the wavefront is **filled with a liquid colored glow**, not a thin ring. Only after the screen is fully covered and the farthest corner converges does the interior dissolve from the center outward, leaving just the perimeter marquee.
- **Ambient edge marquee** — while the task runs, a tasteful low-saturation colored band stays on all four window edges, rotating clockwise (or completely static in a solid color).
- **Voice mode** — starting DSH's built-in voice input launches the effect from the **Voice button**, and the halo answers the voice with a band that **reaches further inward from the left and right edges as your volume rises** — one soft gradient, deeper when you speak louder, with no ridge and no extra line (top and bottom edges stay clean). It is the same light, not a second waveform line. Amplitude is read from the voice waveform itself, so no extra microphone permission is requested.
- **Mic during a running task** — if the marquee is already lit because a task is running, pressing the mic does **not** fire a second shockwave: the band on screen simply switches into voice mode, and the retraction still returns to the Send button when everything finishes.
- **Bundled chime** — the audio is inlined as base64 inside the plugin, so a redistributed install plays it with no external file path.
- **Reverse retraction** — stays active during task execution or dictation, then plays the entire animation **in reverse** along the same easing curve back into the Send button (after a task) or the Voice button (after voice).
- **Smooth by construction** — the whole effect renders on an **OffscreenCanvas worker thread**, so DSH re-rendering its React tree on the main thread can no longer stall the animation (see below).
- **Accessibility & fallback** — the overlay is `pointer-events: none` and never blocks input; if WebGL is unavailable or the context is lost, a Canvas 2D renderer takes over with matching visuals.

## Why it stays smooth

The effect used to be animated from the main thread, which is exactly the thread DSH uses to commit a message: the composer flips from hero to docked mode, the transcript mounts, Markdown streaming starts. Those frames block `requestAnimationFrame`, so the shockwave stuttered at the very moment it started.

The rendering path now works like this:

1. The overlay canvas is handed to a **Web Worker** via `canvas.transferControlToOffscreen()`, and the worker owns the WebGL context, the animation clock and the whole state machine.
2. The worker runs its own tick loop and derives progress from **absolute timestamps** (`(now - start) / duration`), so a stalled or throttled frame never accumulates lag, and the reverse retraction is an exact time-reversal.
3. The main thread only sends small events (`trigger`, `pulse`, `release`, `demo`, `voice`, `settings`, `theme`, `resize`) — never per-frame state. Anchor rectangles for the Send/Voice buttons are measured on `pointerdown` *before* DSH commits, so no layout is forced inside the send frame.
4. Voice amplitude still comes from the live waveform, sampled at 20 Hz on the main thread and streamed to the worker.
5. If `OffscreenCanvas` or `Worker` is unavailable (or WebGL fails inside the worker), the **same engine** runs in-process through `AuraBridge`, and its measured frame rate is reported back.

The GPU work is budgeted to the actual display instead of a fixed pixel count: the render target is sized from the CSS window area multiplied by `devicePixelRatio`, clamped between 900k and 2.4M pixels, so a 1080p window renders at native resolution. Thin details are protected in the shader too — the perimeter rim is held to a minimum of 1.25 *buffer* pixels — and that is what stopped the edge band from sparkling frame to frame on high-refresh (240Hz+) Windows displays, where a fixed 640k cap had left the 1px rim well below one buffer pixel. The overlay also renders through the compositor's normal synchronized path (`desynchronized: false`), so it cannot tear on Windows; the compositor only bilinearly upscales when the window exceeds the ceiling.

The settings page reports the active path and the frame rate of the last animation, measured inside the worker (real screenshot above: `60 fps (min 57)` on a 60 Hz MacBook Pro 13" M1 display).

## Ambient edge marquee while a task runs

![Soft rainbow edge marquee around the Harness window while the task is running](docs/images/marquee.png)

## Settings

**Settings → Siri aura**, in the left sidebar next to *Antigravity ACP* and *Better Sidebar*. Every option applies live and persists locally.

![The Siri aura settings section: trigger switches, edge glow width and clockwise rotation speed](docs/images/settings.png)

![Color mode: multicolor rainbow or a solid color shared by the marquee and the aura cloud](docs/images/settings-color.png)

| Option | Description |
| --- | --- |
| Enable trigger sound | Toggle the bundled chime on send / voice start |
| Trigger on send | Independent control of the send trigger |
| Trigger on voice input | Independent control of the voice trigger |
| Edge glow width & intensity | `30%` – `240%` slider for feathered width and brightness |
| Clockwise rotation speed | `0` = completely static color; `> 0` rotates colors smoothly **clockwise** (integrated phase, no jump while dragging) |
| Effect color | **Multicolor (rainbow)** or **Solid color** (picker + presets); the marquee and the interior aura always share the exact same color |
| Preview effect / Reset defaults | One-click full expand → hold → reverse demo, or restore defaults |
| Render path status | Shows the active renderer (offscreen worker or main thread) and the measured frame rate of the last animation |

## Install

Requires DSH `0.4.0-rc.1` or newer (`engines.dsh: ^0.4.0-rc.1`). Verified on DSH 0.4.0-rc.1: the four slot names it registers (`conversation.input.overlay`, `shell.overlay`, `settings.section`, `settings.section.icon`) are unchanged, and none of the v0.3.0-rc.4 / v0.4.0-alpha.1–3 upgrade-guide items touch a surface this plugin uses.

```bash
git clone https://github.com/Mr-Poole3/dsh-siri-aura.git ~/dsh-siri-aura
```

Register the directory in your DSH profile — through the plugin manager, or in the profile's `package.json`:

```json
{
  "dependencies": {
    "dsh-siri-aura": "link:/Users/<you>/dsh-siri-aura"
  }
}
```

and add the entry to the profile's `cordis.patch.yml`:

```yaml
- insert:
    - id: dsh-siri-aura
      name: dsh-siri-aura
      config: {}
```

Restart DSH (or reload the client) and the overlay plus the settings section become available.

## Compatibility

Coexists with `dsh-claude-style`: buttons are located by semantics (`button[aria-busy]`, `[data-voice-activity]`) rather than layout order. The visual layer mounts in `shell.overlay`, the state probe in `conversation.input.overlay`, and the page in `settings.section` + `settings.section.icon`; no built-in UI is replaced. Disabling the plugin removes both overlay and audio.

## Verify the engine without DSH

The animation state machine is headless-testable:



It extracts `createAuraEngine` from `client.js`, drives the whole message protocol on a virtual clock (expansion, pulse, release, mid-retraction resume, demo auto-retract, preview fade, voice, resize, dispose), and re-instantiates the engine exactly as the worker blob is built — which turns any accidental free variable into a hard failure.

## Repository layout

```
dsh-siri-aura/
├── client.js            # Web Client module: shaders, state machine, settings page (audio inlined)
├── index.js             # Host entry (side-effect free)
├── cordis.patch.yml     # Patch that inserts the plugin
├── package.json
├── icon.svg             # Settings sidebar glyph
├── locale/{zh,en}.json  # Plugin detail-page copy
├── docs/
│   ├── DETAIL.md, DETAIL.zh.md
│   └── images/          # Real client screenshots
├── tests/engine-smoke.mjs  # Headless engine protocol test
└── assets/chime.wav     # Original chime asset (kept for provenance, not shipped in npm files)
```

## Audio provenance

The chime comes from the aigei.com free sound library (`newemail`), originally Microsoft ADPCM and transcoded to 16-bit PCM WAV (22050 Hz mono, ~1.6 s) for Web Audio compatibility, then inlined as base64 into `client.js`. To swap it, replace `assets/chime.wav` and re-inline.

## License

[MIT](LICENSE) © 2026 Mr-Poole3
