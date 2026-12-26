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
- **Voice mode** — starting DSH's built-in voice input launches the effect from the **Voice button** with an extra **inner marquee rippling with live speech amplitude**, sampled from the voice waveform itself (no extra microphone permission).
- **Bundled chime** — the audio is inlined as base64 inside the plugin, so a redistributed install plays it with no external file path.
- **Reverse retraction** — stays active during task execution or dictation, then plays the entire animation **in reverse** along the same easing curve back into the Send button (after a task) or the Voice button (after voice).
- **60–120 fps** — WebGL fragment shader with a ≈640k-pixel budget and hardware bilinear upscaling, zero DOM reflow inside the rAF loop, idle-time audio pre-decode, and first-frame dt clamping.
- **Accessibility & fallback** — the overlay is `pointer-events: none` and never blocks input; if WebGL is unavailable or the context is lost, a Canvas 2D renderer takes over with matching visuals.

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

## Install

Requires DSH `0.3.0-rc.5` or newer (`engines.dsh`).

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
└── assets/chime.wav     # Original chime asset (kept for provenance, not shipped in npm files)
```

## Audio provenance

The chime comes from the aigei.com free sound library (`newemail`), originally Microsoft ADPCM and transcoded to 16-bit PCM WAV (22050 Hz mono, ~1.6 s) for Web Audio compatibility, then inlined as base64 into `client.js`. To swap it, replace `assets/chime.wav` and re-inline.

## License

[MIT](LICENSE) © 2026 Mr-Poole3
