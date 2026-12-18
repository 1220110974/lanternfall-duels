// Tiny synthesized sound: no audio files, just WebAudio oscillators.
// A soft pluck for playing a card, a thud for hits, a chime arpeggio for
// victory and a low toll for defeat.

let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function tone(freq, dur, type = "sine", gain = 0.12, delay = 0, slideTo = null) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  select() { tone(660, 0.08, "triangle", 0.06); },
  play() { tone(392, 0.16, "triangle", 0.12); tone(587, 0.2, "triangle", 0.1, 0.06); },
  kindled() { tone(880, 0.22, "sine", 0.12); tone(1175, 0.3, "sine", 0.1, 0.08); },
  hit() { tone(160, 0.18, "square", 0.07, 0, 70); },
  heroHit() { tone(110, 0.3, "sawtooth", 0.09, 0, 55); tone(440, 0.12, "triangle", 0.06, 0.02); },
  death() { tone(520, 0.35, "triangle", 0.1, 0, 130); },
  ward() { tone(1046, 0.25, "sine", 0.1); },
  draw() { tone(740, 0.07, "triangle", 0.05); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, "triangle", 0.13, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, "sine", 0.13, i * 0.2)); },
};
