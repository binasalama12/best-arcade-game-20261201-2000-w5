// audio.js — tiny procedural WebAudio beeps: bounce, break, core, boon, descent
// warning, life lost, game over. No audio files; starts after the first interaction.

let ctx = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch { ctx = null; }
}

function beep(freq, dur, type = 'square', vol = 0.05, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t); osc.stop(t + dur);
}

export const sfx = {
  bounce() { beep(220, 0.05, 'square', 0.03); },
  paddle() { beep(330, 0.06, 'square', 0.04); },
  breakCell(core) { beep(core ? 880 : 520, 0.09, 'sawtooth', 0.05, core ? 500 : 160); },
  immune() { beep(140, 0.07, 'square', 0.035, -60); },
  boon() { beep(660, 0.12, 'triangle', 0.06, 330); },
  warn() { beep(980, 0.08, 'square', 0.045); },
  descend() { beep(180, 0.14, 'sawtooth', 0.05, -80); },
  lose() { beep(300, 0.25, 'sawtooth', 0.06, -220); },
  over() { beep(440, 0.5, 'triangle', 0.07, -360); },
  round() { beep(523, 0.1, 'triangle', 0.06); setTimeout(() => beep(784, 0.14, 'triangle', 0.06), 90); },
};
