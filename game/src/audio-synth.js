// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// A cast whoosh, a plip when the bobber lands, a bright blip on the bite,
// creaking tension while reeling, and a little arpeggio when a fish lands
// in the net. Created lazily on the first input so browsers allow it.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.5, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain = 0.4, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.28, 1400, 0.25); tone(520, 0.22, 'sine', 0.12, 980); },
  plip() { tone(660, 0.14, 'sine', 0.4, 220); noiseBurst(0.1, 900, 0.2); },
  nibble() { tone(880, 0.07, 'triangle', 0.25); },
  bite() { tone(1180, 0.12, 'square', 0.22); tone(1560, 0.16, 'square', 0.2, null, 0.09); },
  hook() { noiseBurst(0.2, 700, 0.45); tone(300, 0.2, 'sawtooth', 0.15, 520); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.3, big ? 500 : 800, big ? 0.6 : 0.35); },
  creak(tension) { tone(90 + tension * 160, 0.09, 'sawtooth', 0.05 + tension * 0.08); },
  snap() { noiseBurst(0.12, 2600, 0.6); tone(1400, 0.3, 'sawtooth', 0.2, 180); },
  escape() { tone(500, 0.4, 'sine', 0.3, 160); noiseBurst(0.3, 600, 0.3); },
  catchFish(rare = false) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.4, null, i * 0.09));
    noiseBurst(0.35, 700, 0.3);
  },
  coin() { tone(1568, 0.1, 'square', 0.18); tone(2093, 0.18, 'square', 0.16, null, 0.07); },
  buy() { sfx.coin(); tone(1046, 0.2, 'triangle', 0.3, null, 0.14); },
  denied() { tone(196, 0.18, 'square', 0.2); tone(147, 0.24, 'square', 0.2, null, 0.12); },
  dayEnd() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.32, null, i * 0.16)); },
};
