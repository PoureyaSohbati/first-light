// Small synthesised sounds, so the game needs no audio files. Starts on the first tap or key press.
let ctx = null, master = null, muted = false;
try { muted = localStorage.getItem("firstlight.muted") === "1"; } catch {}

export function unlock() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
}
export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem("firstlight.muted", muted ? "1" : "0"); } catch {}
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, { type = "sine", vol = 0.25, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.2, from = 2000, to = 300 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.type = "bandpass"; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
export const sfx = {
  shard(combo) { const n = SCALE[Math.min(SCALE.length - 1, combo % 10)]; tone(660 * Math.pow(2, n / 12), 0.18, { type: "triangle", vol: 0.18 }); },
  jump() { noise(0.22, { vol: 0.12, from: 600, to: 2400 }); },
  slide() { noise(0.3, { vol: 0.12, from: 1800, to: 300 }); },
  lane() { tone(220, 0.06, { type: "sine", vol: 0.05, slide: 1.3 }); },
  hit() { tone(140, 0.4, { type: "sawtooth", vol: 0.22, slide: 0.4 }); noise(0.35, { vol: 0.25, from: 900, to: 120 }); },
  rift() { [0, 4, 7, 12].forEach((n, i) => tone(330 * Math.pow(2, n / 12), 0.9, { type: "triangle", vol: 0.12, delay: i * 0.07 })); },
  over() { [12, 7, 3, 0].forEach((n, i) => tone(330 * Math.pow(2, n / 12), 0.5, { type: "sine", vol: 0.14, delay: i * 0.12 })); },
};
