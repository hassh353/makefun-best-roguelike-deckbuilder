// Synthesised sound for Ember Archive: small WebAudio tones, no audio files.
// Everything is created lazily after the first user gesture.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (context) {
    if (context.state === "suspended") context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  return context;
}

function tone(freq, seconds, type = "sine", gainValue = 0.12, delay = 0, slideTo = null) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function playCardSound(kind) {
  if (kind === "attack") tone(520, 0.14, "sawtooth", 0.06, 0, 180);
  else if (kind === "skill") tone(340, 0.18, "triangle", 0.1, 0, 520);
  else tone(440, 0.3, "sine", 0.12), tone(660, 0.3, "sine", 0.1, 0.09);
}

export function playHitSound(big = false) {
  tone(big ? 90 : 140, 0.16, "square", 0.1, 0, 60);
}

export function playBlockSound() {
  tone(220, 0.12, "triangle", 0.1, 0, 330);
}

export function playCoinSound() {
  tone(990, 0.09, "square", 0.05);
  tone(1320, 0.14, "square", 0.05, 0.07);
}

export function playHealSound() {
  tone(523, 0.22, "sine", 0.1);
  tone(784, 0.28, "sine", 0.1, 0.11);
}

export function playTurnSound() {
  tone(392, 0.12, "triangle", 0.08);
}

export function playVictorySound() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.32, "triangle", 0.12, i * 0.13));
}

export function playDefeatSound() {
  [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.4, "sine", 0.12, i * 0.18));
}

export function playClickSound() {
  tone(700, 0.05, "triangle", 0.05);
}
