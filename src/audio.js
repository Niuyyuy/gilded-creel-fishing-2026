// Generated sounds only — oscillators and filtered noise, no audio files.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  const c = ensure(); if (!c) return;
  const t0 = c.currentTime + (delay || 0);
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, filterFreq, delay) {
  const c = ensure(); if (!c) return;
  const t0 = c.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 900; f.Q.value = 0.7;
  const g = c.createGain(); g.gain.value = gain || 0.15;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.08, 1600); tone(520, 0.3, 'sine', 0.04, 190); },
  plip() { tone(760, 0.16, 'sine', 0.12, 240); noiseBurst(0.12, 0.06, 1100); },
  nibble() { tone(980, 0.08, 'triangle', 0.06, 700); },
  bite() { tone(1180, 0.12, 'square', 0.07, 880); tone(1180, 0.14, 'square', 0.07, 880, 0.13); noiseBurst(0.25, 0.14, 700); },
  hook() { tone(300, 0.18, 'triangle', 0.14, 620); noiseBurst(0.2, 0.12, 800); },
  perfect() { [988, 1319, 1760].forEach((f, i) => tone(f, 0.22, 'sine', 0.11, null, i * 0.06)); },
  quest() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, null, i * 0.1)); },
  reelTick() { tone(1400 + Math.random() * 300, 0.03, 'square', 0.025); },
  splash() { noiseBurst(0.4, 0.18, 620); noiseBurst(0.3, 0.1, 1400, 0.05); },
  landed() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, null, i * 0.09)); },
  rare() { [784, 988, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, i * 0.1)); },
  snap() { noiseBurst(0.12, 0.2, 2600); tone(220, 0.35, 'sawtooth', 0.06, 70, 0.03); },
  escape() { tone(440, 0.4, 'sine', 0.09, 180); noiseBurst(0.3, 0.1, 700); },
  coin() { tone(1568, 0.1, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.07); },
  buy() { tone(880, 0.12, 'triangle', 0.1); tone(1318, 0.2, 'triangle', 0.1, null, 0.08); },
  denied() { tone(196, 0.22, 'square', 0.06, 147); },
  click() { tone(700, 0.05, 'triangle', 0.05); },
  dusk() { [392, 523, 659, 523].forEach((f, i) => tone(f, 0.6, 'sine', 0.08, null, i * 0.22)); },
  birdsong() { [1568, 1865, 1568].forEach((f, i) => tone(f, 0.14, 'sine', 0.035, f * 1.18, i * 0.16)); },
};
