// Exércitos da Expedição e da Escada da Máquina: posições de partida, batalhas e cartas. Sem interface, para se poder simular.
import { VAL } from './san.js';
const HOME = { q: ['d1'], r: ['a1', 'h1'], b: ['c1', 'f1'], n: ['b1', 'g1'] }, PAWNS = 'edcfbgah';
// Casas de reserva para peças a mais, da mais natural para a menos.
const SPARE = ['d1', 'c1', 'f1', 'b1', 'g1', 'a1', 'h1', 'd2', 'e2', 'c2', 'f2', 'b2', 'g2', 'a2', 'h2', 'd3', 'c3', 'f3', 'b3', 'g3', 'a3', 'h3'];
// army: { p, n, b, r, q } (quantidades), adv: peões centrais já na 4.ª fila. Devolve { casa: tipo } visto das brancas.
export function place(army, adv) {
  const o = { e1: 'k' };
  for (const t of 'qrbn') for (let i = 0; i < (army[t] || 0); i++) { const s = HOME[t].find(x => !o[x]) || SPARE.find(x => !o[x] && x[1] === '1') || SPARE.find(x => !o[x]); o[s] = t; }
  let k = 0; for (const f of PAWNS) { if (k >= (army.p || 0)) break; const r = adv && 'ed'.includes(f) ? 4 : 2, s = f + r; if (o[s]) { const s3 = f + '3'; if (o[s3]) continue; o[s3] = 'p'; } else o[s] = 'p'; k++; }
  return o;
}
const flip = s => s[0] + (9 - s[1]);
export function fenOf(white, black, turn = 'w') {
  const g = {}; for (const s in white) g[s] = white[s].toUpperCase(); for (const s in black) g[flip(s)] = black[s];
  const rows = []; for (let r = 8; r > 0; r--) { let row = '', e = 0; for (const f of 'abcdefgh') { const p = g[f + r]; if (p) { if (e) row += e; e = 0; row += p; } else e++; } rows.push(row + (e || '')); }
  const c = (g.h1 === 'R' ? 'K' : '') + (g.a1 === 'R' ? 'Q' : '') + (g.h8 === 'r' ? 'k' : '') + (g.a8 === 'r' ? 'q' : '');
  return `${rows.join('/')} ${turn} ${c || '-'} - 0 1`;
}
export const worth = a => Object.keys(a).reduce((s, k) => s + VAL[k] * a[k], 0);

/* ---------- Escada da Máquina ---------- */
// O que a Máquina tem em cada degrau. Tu tens sempre o exército completo e as brancas.
export const RUNGS = [
  ['Dois cavalos', { p: 8, n: 2 }], ['Dois cavalos e um bispo', { p: 8, n: 2, b: 1 }], ['Cavalos e bispos', { p: 8, n: 2, b: 2 }], ['Uma torre, dois bispos e um cavalo', { p: 8, n: 1, b: 2, r: 1 }],
  ['Sem a dama e sem uma torre', { p: 8, n: 2, b: 2, r: 1 }], ['Sem a dama', { p: 8, n: 2, b: 2, r: 2 }], ['Sem uma torre', { p: 8, n: 2, b: 2, r: 1, q: 1 }], ['Exército completo', { p: 8, n: 2, b: 2, r: 2, q: 1 }],
];
const FULL = { p: 8, n: 2, b: 2, r: 2, q: 1 };
export const rungFen = i => fenOf(place(FULL), place(RUNGS[i][1]));

/* ---------- Expedição ---------- */
export const START = { p: 5, n: 1, b: 0, r: 0, q: 0 }, MAX = { p: 8, n: 2, b: 2, r: 2, q: 1 }; // nunca mais do que um jogo normal: o motor recusa posições impossíveis
// [adversário, exército, diferença de força em relação ao teu rating]
export const STAGES = [
  ['to', { p: 4 }, -350], ['amelia', { p: 4, n: 1 }, -300], ['abilio', { p: 5, r: 1 }, -250], ['beatriz', { p: 6, n: 1, b: 1 }, -200],
  ['irina', { p: 7, n: 1, b: 1, r: 1 }, -150], ['duque', { p: 8, n: 2, b: 1, r: 1 }, -120], ['condessa', { p: 8, n: 2, b: 1, r: 2 }, -120], ['rei', { p: 8, n: 2, b: 2, r: 1, q: 1 }, -150],
];
export const PICKS = 2; // cartas por vitória, escolhidas entre quatro
export const CARDS = {
  peoes: { t: 'Dois peões', d: 'Mais corpo na frente. Os peões que perderes voltam sempre.', i: 'p', add: { p: 2 }, w: 3 },
  cavalo: { t: 'Um cavalo', d: 'Entra em combate já na próxima batalha.', i: 'n', add: { n: 1 }, w: 3 },
  bispo: { t: 'Um bispo', d: 'Alcance longo. Dois bispos valem mais do que a soma.', i: 'b', add: { b: 1 }, w: 3 },
  torre: { t: 'Uma torre', d: 'Lenta a entrar, decisiva no fim.', i: 'r', add: { r: 1 }, w: 2, from: 2 },
  dama: { t: 'A dama', d: 'Rara. Protege-a: se a perderes, não volta.', i: 'q', add: { q: 1 }, w: 1, from: 4 },
  vida: { t: 'Segunda vida', d: 'Se perderes uma batalha, repetes essa batalha.', i: 'k', relic: 'vida', w: 1.4, max: 2 },
  avanco: { t: 'Marcha forçada', d: 'Os teus peões do centro começam na quarta fila.', ic: 'next', relic: 'avanco', w: 1.2, max: 1 },
  espia: { t: 'Espia', d: 'Depois de cada lance dele, mostra a ameaça mais forte.', ic: 'eye', relic: 'espia', w: 1.3, max: 1 },
  retirada: { t: 'Retirada', d: 'Mais dois regressos por batalha, até ao fim da expedição.', ic: 'undo', relic: 'retirada', w: 1.2, max: 2 },
  conselho: { t: 'Conselho', d: 'Mais duas dicas por batalha, até ao fim da expedição.', ic: 'hint', relic: 'conselho', w: 1.1, max: 2 },
  sabota: { t: 'Sabotagem', d: 'O próximo adversário entra sem um cavalo, bispo ou torre.', ic: 'bolt', once: 'sabota', w: 1.6 },
  boato: { t: 'Boato', d: 'O próximo adversário joga desconcentrado: menos 250 de força.', ic: 'x', once: 'boato', w: 1.4 },
};
export const newRun = () => ({ n: 0, army: { ...START }, rel: {}, once: {}, picks: 0, offer: null, lost: 0, t: Date.now() });
const fits = (run, id) => { const c = CARDS[id]; if (c.from && run.n < c.from) return false; if (c.relic) return (run.rel[c.relic] || 0) < c.max; if (c.once) return run.n < STAGES.length && !run.once[c.once] && (id !== 'sabota' || worthOf(run.n)); for (const k in c.add) if ((run.army[k] || 0) >= MAX[k]) return false; return true; };
const worthOf = n => { const a = STAGES[n]?.[1]; return a && (a.n || a.b || a.r); };
// Quatro cartas diferentes; há sempre pelo menos dois reforços de peças, se couberem.
export function offer(run, rnd = Math.random) {
  const all = Object.keys(CARDS).filter(id => fits(run, id)), out = []; const draw = pool => { let r = rnd() * pool.reduce((s, id) => s + CARDS[id].w, 0); for (const id of pool) if ((r -= CARDS[id].w) <= 0) return id; return pool.at(-1); };
  for (let i = 0; i < 2; i++) { const men = all.filter(id => CARDS[id].add && !out.includes(id)); if (men.length) out.push(draw(men)); } while (out.length < 4) { const pool = all.filter(id => !out.includes(id)); if (!pool.length) break; out.push(draw(pool)); } return out.sort(() => rnd() - .5);
}
export function take(run, id) { const c = CARDS[id]; if (c.add) for (const k in c.add) run.army[k] = Math.min(MAX[k], (run.army[k] || 0) + c.add[k]); if (c.relic) run.rel[c.relic] = (run.rel[c.relic] || 0) + 1; if (c.once) run.once[c.once] = 1; }
export function battle(run, rating) {
  const [opp, a0, d] = STAGES[run.n], a = { ...a0 }; if (run.once.sabota) { const k = ['n', 'b', 'r'].filter(x => a[x]).sort((x, y) => a[y] - a[x])[0]; if (k) a[k]--; }
  return { opp, foe: a, elo: Math.max(100, Math.round((rating + d - (run.once.boato ? 250 : 0)) / 10) * 10), fen: fenOf(place(run.army, run.rel.avanco), place(a)) };
}
// Depois de uma vitória: as peças perdidas ficam para trás, os peões voltam.
export function survive(run, lost) { for (const k of 'nbrq') { const l = Math.min(run.army[k] || 0, lost[k] || 0); run.army[k] -= l; run.lost += l; } run.once = {}; run.n++; }
