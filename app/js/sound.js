// Sons sintetizados: cada material tem os seus modos ressonantes e cada efeito o seu estrondo. Cordas por Karplus-Strong. Zero ficheiros.
import { S } from './store.js'; import { PIECES } from './mundos.js';
let ctx, bank = {}, out;
const SR = 44100;
const buf = (sec, f) => { const b = ctx.createBuffer(1, SR * sec | 0, SR), d = b.getChannelData(0); f(d); return b; };
// materiais: modos [frequência, duração, força] e ruído do toque [força, queda]
const MAT = {
  madeira: { m: [[196, .055, .9], [437, .040, .7], [823, .026, .5], [1490, .016, .34], [2680, .008, .22]], r: [.30, 50] },
  barro: { m: [[262, .034, .9], [590, .030, .7], [1130, .020, .4], [1720, .012, .2]], r: [.34, 70] },
  louca: { m: [[420, .020, .5], [1310, .070, .5], [2480, .055, .4], [3910, .040, .26]], r: [.22, 26] },
  cortica: { m: [[150, .030, 1], [290, .020, .6], [480, .010, .3]], r: [.12, 120] },
  fibra: { m: [[340, .016, .8], [910, .012, .6], [2100, .008, .4]], r: [.38, 30] },
  pedra: { m: [[128, .040, 1], [310, .026, .7], [1220, .010, .35], [2300, .006, .25]], r: [.5, 60] },
  metal: { m: [[233, .05, .5], [641, .15, .34], [1257, .13, .27], [2077, .10, .2], [3110, .07, .12]], r: [.26, 24] },
  vidro: { m: [[520, .02, .35], [1780, .10, .36], [2930, .085, .28], [4620, .06, .18]], r: [.16, 20] },
  doce: { m: [[380, .018, .8], [1020, .016, .6], [1900, .010, .4]], r: [.42, 34] },
  giz: { m: [[270, .014, .6], [1500, .010, .35], [3200, .006, .3]], r: [.62, 110] },
  papel: { m: [[180, .012, .35]], r: [.52, 330] },
};
function knock(d, { f = 1, amp = 1, at = 0, body = 1, bright = 1, mat = 'madeira' }) {
  if (mat === 'digital') return bip(d, [[220 * f, .03], [440 * f, .035]], at, amp * .34);
  const M = MAT[mat], modes = M.m.map(([h, t, a], i) => [h, t, a * (i < 1 ? body : i > 1 ? bright : 1)]), s0 = at * SR | 0;
  for (const [hz, tau, a] of modes) { const w = 2 * Math.PI * hz * f * (.97 + Math.random() * .06) / SR, ph = Math.random(); for (let i = 0; i < tau * 7 * SR && s0 + i < d.length; i++) d[s0 + i] += Math.sin(w * i + ph) * Math.exp(-i / (tau * SR)) * a * amp * .42; }
  const [ra, rq] = M.r; for (let i = 0; i < rq * 6 && s0 + i < d.length; i++) d[s0 + i] += (Math.random() * 2 - 1) * Math.exp(-i / rq) * ra * amp * bright;
}
// Onda quadrada em degraus, para o que é digital.
function bip(d, notas, at, amp) { let s0 = at * SR | 0; for (const [hz, dur] of notas) { const n = dur * SR | 0; for (let i = 0; i < n && s0 + i < d.length; i++) d[s0 + i] += (Math.sin(2 * Math.PI * hz * i / SR) > 0 ? 1 : -1) * amp * (1 - i / n) ** .5 * .5; s0 += n; } }
// Ruído com cor: passa-baixo e passa-alto simples, com ataque e queda.
function sopro(d, { at = 0, dur = .4, lo = .2, hi = 0, amp = .5, atk = .01, pw = 2, cor }) { const s0 = at * SR | 0, n = dur * SR | 0; let l = 0, h = 0; for (let i = 0; i < n && s0 + i < d.length; i++) { const k = i / n, a = cor ? cor(k) : lo; l += (Math.random() * 2 - 1 - l) * a; h += (l - h) * hi; d[s0 + i] += (hi ? l - h : l) * amp * Math.min(1, i / (atk * SR)) * (1 - k) ** pw / Math.sqrt(a); } }
const pings = (d, n, [a, b], dur, amp, tau = .05) => { for (let q = 0; q < n; q++) { const hz = a + Math.random() * (b - a), s0 = Math.random() ** 1.6 * dur * SR | 0, v = amp * (.4 + Math.random() * .6); for (let i = 0; i < tau * 6 * SR && s0 + i < d.length; i++) d[s0 + i] += Math.sin(2 * Math.PI * hz * i / SR) * Math.exp(-i / (tau * SR)) * v; } };
const EFS = {
  madeira: [.5, d => { for (let i = 0; i < 7; i++) knock(d, { f: 1.2 + Math.random() * 1.3, at: .02 + Math.random() * .22, amp: .16, bright: 1.6 }); }],
  louca: [.8, d => { sopro(d, { dur: .1, lo: .9, amp: .3 }); pings(d, 16, [1500, 5200], .34, .09, .035); }],
  vidro: [1, d => { sopro(d, { dur: .07, lo: .95, amp: .34 }); pings(d, 24, [2400, 8200], .5, .08, .045); }],
  pedra: [.9, d => { sopro(d, { dur: .8, lo: .035, amp: .55, pw: 1.8 }); for (let i = 0; i < 6; i++) knock(d, { mat: 'pedra', f: .6 + Math.random() * .7, at: Math.random() * .4, amp: .34 }); }],
  fogo: [1, d => { sopro(d, { dur: .9, lo: .1, amp: .4, atk: .03, pw: 1.7, cor: k => .3 - k * .24 }); for (let i = 0; i < 26; i++) sopro(d, { at: Math.random() * .7, dur: .012, lo: .9, amp: .3 * Math.random() }); }],
  trovao: [1.3, d => { sopro(d, { dur: .06, lo: .95, amp: .55 }); sopro(d, { at: .03, dur: 1.2, lo: .03, amp: .7, pw: 2.2 }); }],
  sopro: [.7, d => sopro(d, { dur: .6, amp: .28, atk: .12, pw: 1.6, cor: k => .08 + .22 * Math.sin(k * Math.PI) })],
  moedas: [1, d => pings(d, 13, [2300, 4600], .5, .10, .09)],
  agua: [.8, d => { for (let q = 0; q < 8; q++) { const s0 = Math.random() * .5 * SR | 0, f0 = 300 + Math.random() * 500; let ph = 0; for (let i = 0; i < .07 * SR && s0 + i < d.length; i++) { ph += (f0 + i * .16) / SR * 2 * Math.PI; d[s0 + i] += Math.sin(ph) * Math.exp(-i / (.018 * SR)) * .26; } } sopro(d, { dur: .5, lo: .12, amp: .12, atk: .05 }); }],
  digital: [.4, d => bip(d, [[880, .03], [1320, .03], [660, .03], [1760, .03], [440, .05], [220, .08]], 0, .17)],
  arcada: [.5, d => bip(d, [[523, .05], [659, .05], [784, .05], [1047, .16]], 0, .2)],
  doce: [.6, d => pings(d, 12, [1000, 2600], .3, .09, .02)],
  giz: [.4, d => sopro(d, { dur: .3, lo: .7, hi: .3, amp: .3, atk: .02 })],
  papel: [.5, d => { for (let i = 0; i < 5; i++) sopro(d, { at: i * .05 + Math.random() * .03, dur: .09, lo: .6, hi: .12, amp: .32 }); }],
};
const toque = {}; // sons das peças por material, feitos à primeira utilização
function doMat(nome, mat) { const k = nome + mat; return toque[k] ||= nome === 'move' ? [1, 1.05, .95].map(f => buf(.9, d => knock(d, { f, mat }))) : nome === 'capture' ? [buf(.9, d => { knock(d, { mat, f: 1.22, amp: .8, bright: 1.4 }); knock(d, { mat, f: .84, amp: 1.05, at: .045, body: 1.3 }); })] : nome === 'castle' ? [buf(.9, d => { knock(d, { mat }); knock(d, { mat, f: 1.08, at: .12, amp: .9 }); })] : [buf(.2, d => knock(d, { mat, f: 1.8, amp: .16, body: .2 }))]; }
// Prepara os sons de uma partida antes de serem precisos.
export function afinar(mats, efs = []) { if (!ctx) return; for (const m of mats) if (m !== 'madeira') for (const n of ['move', 'capture', 'lift']) doMat(n, m); for (const e of efs) doEf(e); }
const doEf = e => bank['ef-' + e] ||= [buf(EFS[e][0], EFS[e][1])];
export function estrondo(e, vol = .8) { if (!S.set.sound || !ctx || !EFS[e]) return; doEf(e); play('ef-' + e, vol); }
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
  bank.novo = [buf(3, d => { [392, 523.3, 659.3, 784, 1046.5].forEach((h, i) => pluck(d, h, .1 + i * .075, .36)); sopro(d, { dur: .5, amp: .22, atk: .3, pw: .6, cor: k => .04 + k * .3 }); pings(d, 14, [2600, 5600], 1.1, .035, .12); const n = d.length; for (let i = n - SR * .5 | 0; i < n; i++) d[i] *= (n - i) / (SR * .5); })];
  bank.tick = [buf(.06, d => knock(d, { f: 2.6, amp: .3, body: 0 }))]; bank.star = [chord([987.8, 1318.5], .05, .8, .3)];
}
// mat: material das peças que tocam (por omissão, o das tuas).
export function play(name, vol = 1, mat = PIECES[S.set.pieces]?.[1]) { if (!S.set.sound || !ctx || !bank[name]) return; if (ctx.state === 'suspended') ctx.resume(); const b = mat && mat !== 'madeira' && /^(move|capture|castle|lift)$/.test(name) ? doMat(name, mat) : bank[name], s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b[Math.random() * b.length | 0]; g.gain.value = vol; s.connect(g).connect(out); s.start(); }
addEventListener('pointerdown', initSound, { capture: true });
addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
