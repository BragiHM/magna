// Sons sintetizados: madeira por modos ressonantes, cordas por Karplus-Strong. Zero ficheiros.
import { S } from './store.js';
let ctx, bank = {}, out;
const SR = 44100;
const buf = (sec, f) => { const b = ctx.createBuffer(1, SR * sec | 0, SR), d = b.getChannelData(0); f(d); return b; };
function knock(d, { f = 1, amp = 1, at = 0, body = 1, bright = 1 }) {
  const modes = [[196, .055, .9 * body], [437, .040, .7], [823, .026, .5 * bright], [1490, .016, .34 * bright], [2680, .008, .22 * bright]], s0 = at * SR | 0;
  for (const [hz, tau, a] of modes) { const w = 2 * Math.PI * hz * f * (.97 + Math.random() * .06) / SR, ph = Math.random(); for (let i = 0; i < tau * 7 * SR && s0 + i < d.length; i++) d[s0 + i] += Math.sin(w * i + ph) * Math.exp(-i / (tau * SR)) * a * amp * .42; }
  for (let i = 0; i < 260 && s0 + i < d.length; i++) d[s0 + i] += (Math.random() * 2 - 1) * Math.exp(-i / 50) * .30 * amp * bright;
}
function pluck(d, hz, at, amp = .5, damp = .996) { const N = Math.round(SR / hz), r = Array.from({ length: N }, () => Math.random() * 2 - 1); let p = 0, l = 0; for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) r[i] = (r[i] + r[(i + 1) % N]) / 2; const s0 = at * SR | 0; for (let i = s0; i < d.length; i++) { const v = r[p], n = (v + r[(p + 1) % N]) / 2 * damp; r[p] = n; p = (p + 1) % N; l += (v - l) * .5; d[i] += l * amp; } }
const chord = (hz, gap = .05, sec = 2.4, amp = .5) => buf(sec, d => { hz.forEach((h, i) => pluck(d, h, i * gap, amp)); const n = d.length; for (let i = n - SR * .4 | 0; i < n; i++) d[i] *= (n - i) / (SR * .4); });
export function initSound() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = globalThis.AudioContext; if (!AC) return;
  ctx = new AC({ latencyHint: 'interactive' }); out = ctx.createDynamicsCompressor(); out.threshold.value = -10; const g = ctx.createGain(); g.gain.value = .9; out.connect(g).connect(ctx.destination);
  bank.move = [1, 1.06, .95, 1.02].map(f => buf(.4, d => knock(d, { f })));
  bank.capture = [1, .94].map(f => buf(.5, d => { knock(d, { f: f * 1.25, amp: .8, bright: 1.5 }); knock(d, { f: f * .86, amp: 1.1, at: .045, body: 1.4 }); }));
  bank.castle = [buf(.5, d => { knock(d, {}); knock(d, { f: 1.08, at: .12, amp: .9 }); })];
  bank.lift = [buf(.1, d => knock(d, { f: 1.9, amp: .16, body: .2 }))];
  bank.check = [chord([329.6, 493.9], .03, 1.1, .34)];
  bank.promo = [chord([392, 493.9, 587.3, 784], .06, 1.8, .4)];
  bank.win = [chord([164.8, 246.9, 329.6, 415.3, 493.9, 659.3], .055, 3.2, .42)];
  bank.lose = [chord([164.8, 246.9, 329.6, 392], .09, 2.8, .4)];
  bank.draw = [chord([220, 329.6, 440], .07, 2.2, .36)];
  bank.ok = [chord([659.3, 987.8], .06, .9, .3)]; bank.bad = [buf(.3, d => knock(d, { f: .55, amp: .9, body: 1.6, bright: .3 }))];
  bank.tick = [buf(.06, d => knock(d, { f: 2.6, amp: .3, body: 0 }))]; bank.star = [chord([987.8, 1318.5], .05, .8, .3)];
}
export function play(name, vol = 1) { if (!S.set.sound || !ctx || !bank[name]) return; if (ctx.state === 'suspended') ctx.resume(); const b = bank[name], s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b[Math.random() * b.length | 0]; g.gain.value = vol; s.connect(g).connect(out); s.start(); }
addEventListener('pointerdown', initSound, { capture: true });
addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
