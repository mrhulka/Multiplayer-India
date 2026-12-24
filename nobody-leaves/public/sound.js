// Every sound is made here, nothing is downloaded. amb(kind) runs until the next amb(); sfx(kind) plays once.
let c, out, noise, live = [], beat; export let muted = false; try { muted = localStorage['nl-mute'] === '1'; } catch {}
const ready = () => { if (!c) { c = new AudioContext(); out = c.createGain(); out.gain.value = muted ? 0 : .9; out.connect(c.destination); noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (c.state === 'suspended') c.resume(); return c; };
export const wake = () => { try { ready(); } catch {} };
export const mute = v => { muted = v; try { localStorage['nl-mute'] = v ? '1' : ''; } catch {} if (c) out.gain.setTargetAtTime(v ? 0 : .9, c.currentTime, .05); };
const hiss = (type, f, q, g, to = out) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = g; s.connect(b).connect(a).connect(to); s.start(0, Math.random() * 3); return { s, b, a }; };
const tone = (f, g, len, type = 'sine', t = 0, to = out) => { const o = c.createOscillator(), a = c.createGain(), n = c.currentTime + t; o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, n); a.gain.linearRampToValueAtTime(g, n + .008); a.gain.exponentialRampToValueAtTime(.0001, n + len); o.connect(a).connect(to); o.start(n); o.stop(n + len + .05); };
const puff = (type, f, g, len, t = 0, end = f) => { const h = hiss(type, f, .7, 0), n = c.currentTime + t; h.a.gain.setValueAtTime(0, n); h.a.gain.linearRampToValueAtTime(g, n + Math.min(.05, len / 4)); h.a.gain.exponentialRampToValueAtTime(.0001, n + len); h.b.frequency.setValueAtTime(f, n); h.b.frequency.exponentialRampToValueAtTime(end, n + len); h.s.stop(n + len + .1); };
export const amb = kind => { try { ready(); } catch { return; } clearInterval(beat); live.forEach(n => { n.g.gain.setTargetAtTime(0, c.currentTime, .5); n.stop.forEach(s => s.stop(c.currentTime + 3)); }); live = []; if (!kind) return;
  const g = c.createGain(), stop = [], on = h => { stop.push(h.s); return h; }; g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, 1.2); g.connect(out); live.push({ g, stop });
  const wob = (p, rate, depth) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = rate; a.gain.value = depth; o.connect(a).connect(p); o.start(); stop.push(o); };
  for (const [f, v, r] of ({ rain: [[55, .05, .07], [82.6, .03, .11], [130.8, .012, .05]], wind: [[49, .05, .05], [73.6, .03, .09], [116.5, .014, .07]], train: [[41.2, .06, .06], [61.9, .03, .1], [98, .014, .05]] })[kind]) { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = f; a.gain.value = v; o.connect(a).connect(g); o.start(); stop.push(o); wob(a.gain, r, v * .6); }
  if (kind === 'rain') { on(hiss('highpass', 2600, .4, .035, g)); on(hiss('lowpass', 420, .5, .09, g)); beat = setInterval(() => Math.random() < .5 && tone(900 + Math.random() * 1400, .012, .07, 'sine', 0, g), 260); }
  if (kind === 'wind') { const h = on(hiss('bandpass', 420, 4, .22, g)); wob(h.b.frequency, .07, 190); wob(h.a.gain, .11, .12); const k = on(hiss('bandpass', 900, 9, .05, g)); wob(k.b.frequency, .13, 320); }
  if (kind === 'train') { on(hiss('lowpass', 240, .6, .24, g)); let n = 0; beat = setInterval(() => { if (c.state !== 'running' || document.hidden) return; n++; for (const t of [0, .13]) { puff('bandpass', 170 + (n % 2) * 30, .3, .09, t); puff('highpass', 1800, .02, .05, t); } }, 1150); }
};
export const sfx = k => { if (!c || muted) return; ({
  tick: () => tone(620, .05, .05, 'triangle'), paper: () => { puff('highpass', 1700, .09, .13); puff('highpass', 2600, .07, .16, .09); },
  thunder: () => { puff('lowpass', 900, .9, .5, .25, 200); puff('lowpass', 260, .9, 3.6, .4, 50); }, wind: () => puff('bandpass', 300, .5, 2.6, 0, 900),
  phone: () => { for (const r of [0, .55, 1.9, 2.45]) for (let i = 0; i < 9; i++) { tone(i % 2 ? 1180 : 1420, .05, .1, 'sine', r + i * .045); } },
  bell: () => { for (const [m, g, l] of [[1, .2, 2.8], [2.01, .11, 1.9], [2.98, .08, 1.3], [4.2, .05, .8]]) { tone(690 * m, g, l); tone(690 * m, g * .5, l * .8, 'sine', .32); } },
  horn: () => { for (const f of [311, 370, 466]) { tone(f, .06, 1.9, 'sawtooth'); } }, good: () => [262, 311, 392, 523].forEach((f, i) => { tone(f, .13, 1.7, 'sine', i * .11); tone(f * 2, .03, 1.1, 'triangle', i * .11); }),
  bad: () => { tone(98, .28, .7, 'triangle'); tone(92, .28, .9, 'triangle', .13); }, found: () => { tone(392, .09, .5); tone(587, .09, .9, 'sine', .1); }, open: () => { puff('bandpass', 1300, .3, .06); puff('lowpass', 300, .6, .3, .1); tone(150, .12, .3, 'triangle', .1); },
})[k]?.(); };
