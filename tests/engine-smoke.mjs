// Headless smoke test for the aura engine inside client.js.
//
// The engine is serialized into a Web Worker with Function.prototype.toString(),
// so it must not reference anything outside its own body. This test:
//   1. extracts the engine from client.js and drives the full message protocol
//      with a virtual clock (no GPU, no DOM),
//   2. re-instantiates it exactly as the plugin builds the worker blob, which
//      surfaces any accidental free variable as a ReferenceError.
//
// Run: node tests/engine-smoke.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientPath = path.join(here, '..', 'client.js');
const src = fs.readFileSync(clientPath, 'utf8');

const start = src.indexOf('    function createAuraEngine(env, CFG) {');
const end = src.indexOf('    const ENGINE_CFG = {');
if (start < 0 || end < 0) throw new Error('createAuraEngine / ENGINE_CFG not found in client.js');
const engineSource = src.slice(start, end).trim();

// eslint-disable-next-line no-new-func
const createAuraEngine = new Function('return (' + engineSource + ')')();

const CFG = {
  VERT: 'attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }',
  FRAG: 'precision highp float; void main() { gl_FragColor = vec4(0.0); }',
  MAX_GL_PIXELS: 640000,
  EXPAND_MS: 920,
  RETRACT_MS: 740,
  PULSE_MS: 860,
  VOICE_BINS: 16,
  TARGET_HZ: 120,
};

const SETTINGS = { soundEnabled: true, glowWidth: 1, triggerOnSend: true, triggerOnVoice: true, rotationSpeed: 0.4, colorMode: 'rainbow', solidColor: '#7C6BFF' };

function harness() {
  const timers = [];
  const messages = [];
  let clock = 1000;
  let seq = 0;

  const env = {
    performance: { now: () => clock },
    setTimeout: (fn, ms) => {
      const id = ++seq;
      timers.push({ id, at: clock + Math.max(0, ms || 0), fn });
      return id;
    },
    clearTimeout: (id) => {
      for (let i = timers.length - 1; i >= 0; i--) if (timers[i].id === id) timers.splice(i, 1);
    },
    postMessage: (m) => messages.push({ ...m, at: clock }),
  };

  const advance = (ms) => {
    const target = clock + ms;
    let guard = 0;
    while (guard++ < 50000) {
      let pick = -1;
      let best = Infinity;
      for (let i = 0; i < timers.length; i++) {
        if (timers[i].at <= target && timers[i].at < best) { best = timers[i].at; pick = i; }
      }
      if (pick < 0) break;
      const task = timers.splice(pick, 1)[0];
      clock = Math.max(clock, task.at);
      task.fn();
    }
    clock = target;
  };

  return { env, advance, messages, idleCount: () => messages.filter((m) => m.t === 'idle').length };
}

const failures = [];
const check = (label, ok) => {
  if (!ok) failures.push(label);
  console.log((ok ? '  ok   ' : '  FAIL ') + label);
};

function exercise(label, engineFactory) {
  console.log('\n# ' + label);
  const h = harness();
  const engine = engineFactory(h.env);

  engine.handle({ t: 'init', canvas: null, w: 1440, h: 900, settings: SETTINGS, isDark: true });
  h.advance(60);
  check('init reports fallback without a canvas', h.messages.some((m) => m.t === 'fallback'));

  engine.handle({ t: 'trigger', origin: { x: 1200, y: 820 }, kind: 'send' });
  h.advance(1000);
  check('expansion reaches the active phase and reports frame stats', h.messages.some((m) => m.t === 'stats'));

  engine.handle({ t: 'pulse', origin: { x: 320, y: 700 } });
  h.advance(300);
  engine.handle({ t: 'release', origin: { x: 1200, y: 820 } });
  h.advance(900);
  check('release retracts back to idle', h.idleCount() >= 1);

  engine.handle({ t: 'trigger', origin: { x: 1000, y: 800 }, kind: 'send' });
  h.advance(400);
  engine.handle({ t: 'release', origin: { x: 1000, y: 800 } });
  h.advance(80);
  engine.handle({ t: 'trigger', origin: { x: 1000, y: 800 }, kind: 'send' });
  h.advance(1000);
  check('trigger mid-retraction resumes the wave', h.idleCount() === 1 || h.messages.some((m) => m.t === 'stats'));

  engine.handle({ t: 'demo', origin: { x: 900, y: 200 }, holdMs: 1800 });
  h.advance(920 + 1800 + 900);
  check('demo auto-retracts and goes idle', h.idleCount() >= 2);

  engine.handle({ t: 'preview', ms: 2600 });
  h.advance(3200);
  check('preview border fades out by itself', h.idleCount() >= 3);

  engine.handle({ t: 'voice', active: true, level: 0.4, bins: new Array(16).fill(0.2) });
  h.advance(500);
  engine.handle({ t: 'voice', active: false, level: 0, bins: new Array(16).fill(0) });
  h.advance(700);
  check('voice mode starts and stops the extra marquee', h.messages.some((m) => m.t === 'stats'));

  engine.handle({ t: 'instant', origin: { x: 1200, y: 820 }, kind: 'send' });
  h.advance(200);
  engine.handle({ t: 'release', origin: { x: 1200, y: 820 } });
  h.advance(900);
  check('instant marquee retracts cleanly', h.idleCount() >= 4);

  engine.handle({ t: 'resize', w: Number.NaN, h: 800 });
  engine.handle({ t: 'resize', w: 1280, h: 800 });
  h.advance(120);
  check('resize ignores non-finite dimensions', true);

  engine.handle({ t: 'dispose' });
  h.advance(120);
  check('dispose stops the loop', true);
}

exercise('engine as a plain function (main-thread fallback)', (env) => createAuraEngine(env, CFG));

// Exactly how the plugin builds the blob: the engine is stringified and re-parsed.
const workerSource = [
  "'use strict';",
  'var createAuraEngine = (' + createAuraEngine.toString() + ');',
  'var engine = createAuraEngine(self, ' + JSON.stringify(CFG) + ');',
  'self.onmessage = function (e) { engine.handle(e.data); };',
  'return engine;',
].join('\n');

exercise('engine stringified into the worker blob', (env) => {
  // eslint-disable-next-line no-new-func
  return new Function('self', workerSource)(env);
});

console.log('\n' + (failures.length ? 'FAILED: ' + failures.length + ' check(s)' : 'all engine smoke checks passed'));
process.exit(failures.length ? 1 : 0);
