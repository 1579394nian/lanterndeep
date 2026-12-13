// Synthesized sound, no files: soft footsteps, a bump you can feel, shard
// chimes that rise as the gate nears opening, and a small win fanfare.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx || muted) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) ctx = new AC();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, 0.05, 'triangle', 0.03); },
  bump() { tone(90, 0.09, 'sine', 0.09, 0, 60); },
  chalk() { tone(1400, 0.04, 'square', 0.015); },
  shard(n) { tone(660 * Math.pow(1.25, n), 0.22, 'sine', 0.08); tone(990 * Math.pow(1.25, n), 0.3, 'sine', 0.05, 0.07); },
  gateOpen() { [523, 659, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.07, i * 0.09)); },
  brazier() { tone(320, 0.25, 'triangle', 0.05, 0, 520); },
  locked() { tone(220, 0.12, 'square', 0.04); tone(196, 0.16, 'square', 0.04, 0.1); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.08, i * 0.11)); },
  click() { tone(880, 0.05, 'sine', 0.04); },
};
