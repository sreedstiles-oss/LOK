// Every sound is made here, from tones and noise. There are no sound files.

let ctx = null;
let out = null;
let volume = 0.5;
let hiss = null;
const last = new Map();

export function setVolume(v) {
  volume = v;
  if (out) out.gain.value = v * 0.5;
}

// Browsers only allow sound after a click or key press.
export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return;
  ctx = new Audio();
  out = ctx.createGain();
  out.gain.value = volume * 0.5;
  const squash = ctx.createDynamicsCompressor();
  out.connect(squash).connect(ctx.destination);
  hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}

function shape(at, length, loud) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(loud, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  g.connect(out);
  return g;
}
function tone(from, to, length, { type = 'sine', loud = 0.4, delay = 0 } = {}) {
  const at = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length);
  o.connect(shape(at, length, loud));
  o.start(at);
  o.stop(at + length + 0.02);
}
function noise(from, to, length, { loud = 0.4, delay = 0, q = 1, type = 'bandpass' } = {}) {
  const at = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  s.buffer = hiss;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + length);
  s.connect(f).connect(shape(at, length, loud));
  s.start(at, Math.random() * 0.5);
  s.stop(at + length + 0.02);
}
const chime = (notes, gap, loud = 0.25, type = 'triangle') => notes.forEach((n, i) => tone(n, n, 0.5, { type, loud, delay: i * gap }));

const SOUNDS = {
  hit: () => { noise(3200, 700, 0.12, { loud: 0.5 }); tone(170, 70, 0.1, { type: 'square', loud: 0.15 }); },
  thud: () => { noise(700, 150, 0.14, { loud: 0.6 }); tone(120, 45, 0.16, { loud: 0.5 }); },
  miss: () => noise(900, 2600, 0.13, { loud: 0.14, q: 2 }),
  arrow: () => { noise(2400, 5200, 0.12, { loud: 0.18, q: 3 }); tone(420, 210, 0.07, { type: 'triangle', loud: 0.2 }); },
  net: () => { noise(1500, 4200, 0.2, { loud: 0.22, q: 2 }); tone(240, 130, 0.12, { type: 'triangle', loud: 0.15, delay: 0.05 }); },
  hurt: () => { tone(190, 90, 0.16, { type: 'sawtooth', loud: 0.22 }); noise(500, 200, 0.1, { loud: 0.3 }); },
  death: () => { tone(210, 45, 0.45, { type: 'sawtooth', loud: 0.18 }); noise(900, 120, 0.35, { loud: 0.25 }); },
  bossdeath: () => { tone(130, 28, 1.6, { type: 'sawtooth', loud: 0.4 }); noise(700, 60, 1.4, { loud: 0.5, type: 'lowpass' }); chime([196, 247, 294, 392], 0.16); },
  roar: () => { tone(95, 55, 0.7, { type: 'sawtooth', loud: 0.35 }); noise(320, 110, 0.7, { loud: 0.4 }); },
  warcry: () => { tone(150, 260, 0.35, { type: 'sawtooth', loud: 0.3 }); tone(225, 390, 0.35, { type: 'sawtooth', loud: 0.2 }); tone(260, 170, 0.6, { type: 'sawtooth', loud: 0.3, delay: 0.33 }); noise(500, 900, 0.8, { loud: 0.35 }); },
  force: () => { tone(500, 1200, 0.16, { type: 'triangle', loud: 0.25 }); tone(760, 1700, 0.13, { loud: 0.12, delay: 0.03 }); },
  fire: () => noise(500, 1800, 0.4, { loud: 0.4, q: 0.7 }),
  ice: () => { chime([1760, 2217, 2637], 0.03, 0.1, 'sine'); noise(5000, 7500, 0.25, { loud: 0.12, q: 4 }); },
  dark: () => { tone(120, 38, 0.8, { type: 'sine', loud: 0.35 }); noise(260, 60, 0.7, { loud: 0.3 }); },
  curse: () => { tone(330, 150, 0.35, { type: 'square', loud: 0.1 }); tone(347, 142, 0.35, { type: 'square', loud: 0.1 }); },
  lightning: () => { noise(6000, 400, 0.35, { loud: 0.6, q: 0.5 }); tone(90, 40, 0.4, { type: 'sawtooth', loud: 0.2 }); },
  boom: () => { noise(900, 60, 0.5, { loud: 0.7, type: 'lowpass' }); tone(100, 32, 0.45, { loud: 0.5 }); },
  holy: () => chime([523, 784, 1047], 0.06, 0.14, 'sine'),
  heal: () => chime([392, 523, 659], 0.07, 0.2, 'sine'),
  level: () => chime([392, 494, 587, 784, 988], 0.09, 0.3),
  skill: () => chime([659, 880], 0.07, 0.14),
  quest: () => chime([440, 554, 659, 880], 0.12, 0.25),
  coins: () => { tone(2100, 2100, 0.09, { loud: 0.14 }); tone(2800, 2800, 0.12, { loud: 0.14, delay: 0.06 }); },
  pick: () => tone(520, 780, 0.09, { type: 'triangle', loud: 0.2 }),
  door: () => { noise(260, 420, 0.18, { loud: 0.3, q: 5 }); tone(95, 65, 0.09, { loud: 0.25, delay: 0.14 }); },
  secret: () => { noise(140, 90, 0.7, { loud: 0.6, type: 'lowpass' }); chime([330, 392, 494], 0.12, 0.15); },
  stairs: () => [0, 0.11, 0.22, 0.33].forEach((d, i) => tone(150 - i * 14, 80, 0.08, { loud: 0.35, delay: d })),
  portal: () => { tone(220, 880, 0.7, { loud: 0.2 }); tone(330, 1320, 0.7, { loud: 0.12 }); },
  fall: () => { tone(294, 147, 0.6, { type: 'triangle', loud: 0.35 }); tone(220, 73, 1.4, { type: 'triangle', loud: 0.35, delay: 0.35 }); },
};

export function play(name) {
  if (!ctx || !volume || ctx.state !== 'running' || !SOUNDS[name]) return;
  // The same sound twice at once is only louder, not better.
  if (ctx.currentTime - (last.get(name) ?? -1) < 0.05) return;
  last.set(name, ctx.currentTime);
  SOUNDS[name]();
}
