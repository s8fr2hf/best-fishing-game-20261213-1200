// All sound is synthesized with WebAudio: no files, no network.
// The context is created lazily on the first user gesture, as browsers require.

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, volume, delay = 0) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const frames = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.start(t0);
}

export const sfx = {
  cast() {
    noiseBurst(0.35, 1400, 0.12);
    tone(520, 180, 0.3, 'sine', 0.05);
  },
  plop() {
    tone(340, 90, 0.18, 'sine', 0.22);
    noiseBurst(0.12, 700, 0.1);
  },
  nibble() {
    tone(880, 660, 0.07, 'triangle', 0.08);
  },
  bite() {
    tone(1180, 1180, 0.09, 'square', 0.07);
    tone(1560, 1560, 0.12, 'square', 0.07, 0.09);
  },
  hook() {
    tone(300, 720, 0.14, 'triangle', 0.16);
    noiseBurst(0.2, 900, 0.14);
  },
  reelClick() {
    noiseBurst(0.03, 2600, 0.05);
  },
  surge() {
    noiseBurst(0.4, 500, 0.16);
    tone(160, 90, 0.35, 'sawtooth', 0.05);
  },
  splash(big = false) {
    noiseBurst(big ? 0.55 : 0.3, big ? 600 : 900, big ? 0.26 : 0.15);
    tone(big ? 220 : 300, 70, 0.3, 'sine', 0.12);
  },
  snap() {
    tone(1400, 200, 0.16, 'square', 0.12);
    noiseBurst(0.15, 3000, 0.12);
  },
  escape() {
    tone(600, 240, 0.4, 'sine', 0.1);
  },
  catchChime(rarity = 1) {
    const base = 523 + rarity * 40;
    tone(base, base, 0.16, 'triangle', 0.14);
    tone(base * 1.25, base * 1.25, 0.16, 'triangle', 0.14, 0.11);
    tone(base * 1.5, base * 1.5, 0.3, 'triangle', 0.16, 0.22);
    if (rarity >= 4) tone(base * 2, base * 2, 0.45, 'sine', 0.14, 0.36);
  },
  coin() {
    tone(1320, 1320, 0.07, 'square', 0.06);
    tone(1760, 1760, 0.14, 'square', 0.06, 0.07);
  },
  uiClick() {
    tone(700, 560, 0.05, 'triangle', 0.06);
  },
  quest() {
    tone(784, 784, 0.14, 'triangle', 0.12);
    tone(1046, 1046, 0.28, 'triangle', 0.12, 0.13);
  },
};
