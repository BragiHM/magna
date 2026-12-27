// Cérebro dos adversários: instinto humano (Maia) + cálculo (Stockfish) + personalidade.
import { Chess } from './vendor/chess.js';
import { policy } from './maia.js';

export const winp = cp => 1 / (1 + Math.exp(-0.00368208 * cp));
export const scoreToWin = s => s.mate !== undefined ? (s.mate > 0 ? 1 : 0) : winp(s.cp);
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// Força: cada linha é [elo medido, rede, temperatura, ruído, k (peso do cálculo), profundidade, peso do instinto]
export let LADDER = [
  [50, 1100, 3.2, 0.22, 0, 0, 1],
  [300, 1100, 2.6, 0.10, 0, 0, 1],
  [520, 1100, 2.0, 0.05, 0, 0, 1],
  [770, 1100, 1.5, 0.02, 0, 0, 1],
  [910, 1100, 1.15, 0, 0, 0, 1],
  [1290, 1100, 0.95, 0, 2, 5, 1],
  [1690, 1300, 0.85, 0, 5, 6, 1],
  [2000, 1500, 0.80, 0, 9, 7, 1],
  [2210, 1700, 0.75, 0, 15, 8, 1],
  [2550, 1900, 0.70, 0, 25, 9, 1],
  [2700, 1900, 0.65, 0, 45, 10, 1],
  [2790, 1900, 0.60, 0, 80, 12, 0.7],
  [2850, 1900, 0.60, 0, 200, 14, 0.25],
];
export const setLadder = l => { LADDER = l; };

export function params(elo) {
  const L = LADDER; if (elo >= 3000) return { pure: true };
  let i = 0; while (i < L.length - 2 && elo > L[i + 1][0]) i++;
  const a = L[i], b = L[i + 1], t = Math.max(0, Math.min(1, (elo - a[0]) / (b[0] - a[0]))), m = k => a[k] + (b[k] - a[k]) * t;
  return { net: t < .5 ? a[1] : b[1], T: m(2), eps: m(3), k: m(4), depth: Math.round(m(5)), w: m(6) };
}

// Personalidades: bónus em "nats" sobre a probabilidade humana de cada lance.
export const STYLES = {
  equilibrado: {},
  apressado:   { queen: .9, check: .7, capture: .5, castle: -.6, nearKing: .3 },
  cavaleiro:   { knight: .7, bishopTake: -.2, trade: -.2 },
  trocador:    { trade: 1.4, capture: .5, nearKing: -.2 },
  relampago:   { check: .8, nearKing: .45, capture: .3, sac: .5, trade: -.6 },
  muralha:     { castle: .9, solid: .6, trade: .3, sac: -1.2, pawnStorm: -.6, nearKing: -.25 },
  professor:   { develop: .6, castle: .6, center: .4, queen: -.4 },
  gambito:     { sac: 1.0, develop: .4, nearKing: .4, check: .4, pawnStorm: .2, trade: -.5 },
  atacante:    { nearKing: .6, check: .6, pawnStorm: .5, sac: .9, trade: -.8 },
  jiboia:      { solid: .5, quiet: .5, center: .3, trade: .1, sac: -.7 },
  carrasco:    { check: .5, capture: .4, nearKing: .4, sac: .5 },
  cristal:     { quiet: .2, solid: .3, center: .2 },
  finalista:   { trade: 1.0, pawnStorm: .3, solid: .2 },
};

export const BOOKS = {
  gambito: ['e4 e5 f4 exf4 Nf3 g5 h4', 'e4 e5 d4 exd4 c3 dxc3 Bc4', 'e4 c5 d4 cxd4 c3 dxc3 Nxc3', 'd4 d5 e4 dxe4 Nc3', 'e4 e6 d4 d5 Nc3', 'd4 e5 dxe5 Nc6 Nf3 Qe7', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'd4 Nf6 c4 e5', 'd4 Nf6 c4 c5 d5 b5', 'e4 e5 Nf3 f5'],
  professor: ['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3', 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5', 'c4 e5 Nc3 Nf6 Nf3 Nc6'],
  apressado: ['e4 e5 Qh5 Nc6 Bc4', 'e4 e5 Bc4 Nc6 Qf3', 'e4 c5 Qf3', 'd4 d5 Bf4', 'e4 e5 Nf3 Qf6'],
  muralha: ['d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3', 'd4 Nf6 Bf4 e6 e3 c5 c3', 'e4 c6 d4 d5 e5 Bf5', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6', 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3'],
  cavaleiro: ['Nc3 d5 e4 d4 Nce2', 'Nf3 d5 d4 Nf6 Nc3', 'e4 Nf6 e5 Nd5', 'e4 e5 Nf3 Nc6 Nc3 Nf6', 'd4 Nf6 c4 Nc6'],
  atacante: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 O-O-O', 'e4 d5 exd5 Qxd5 Nc3', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 b5', 'd4 f5 g3 Nf6 Bg2 e6', 'e4 g6 d4 Bg7 Nc3 d6 f4', 'd4 Nf6 c4 g6 Nc3 d5'],
  jiboia: ['Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3', 'c4 e5 g3 Nf6 Bg2 d5 cxd5 Nxd5 Nc3', 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O', 'e4 c6 d4 d5 Nd2 dxe4 Nxe4 Nd7', 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O'],
  relampago: ['e4 e5 Nc3 Nf6 f4', 'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bc4', 'e4 e5 Bc4 Nf6 d3', 'd4 Nf6 c4 e5 dxe5 Ng4', 'e4 d5 exd5 Nf6'],
  carrasco: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3', 'e4 e6 d4 d5 Nc3 Nf6 Bg5'],
  trocador: ['e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6', 'e4 e6 d4 d5 exd5 exd5', 'd4 d5 c4 e6 cxd5 exd5', 'e4 d5 exd5 Qxd5'],
};

function features(g, mv, king) {
  // g já está DEPOIS do lance; king = casa do rei adversário
  const f = {}, me = mv.color, op = me === 'w' ? 'b' : 'w', val = VAL[mv.promotion || mv.piece];
  const att = g.attackers(mv.to, op), def = g.attackers(mv.to, me);
  const minAtt = att.length ? Math.min(...att.map(s => VAL[g.get(s).type] || 99)) : 99;
  const taken = mv.captured ? VAL[mv.captured] : 0;
  if (taken) f.capture = 1;
  if (taken && att.length && Math.abs(taken - val) <= 1) f.trade = 1;
  if (att.length && (minAtt < val || !def.length) && taken < val && mv.piece !== 'k') f.sac = Math.min(1, (val - taken) / 4);
  if (mv.san.includes('+')) f.check = 1;
  const kf = king.charCodeAt(0) - 97, kr = +king[1], dist = (s) => Math.max(Math.abs(s.charCodeAt(0) - 97 - kf), Math.abs(+s[1] - kr));
  const d0 = dist(mv.from), d1 = dist(mv.to);
  if (mv.piece !== 'p' && mv.piece !== 'k') f.nearKing = Math.max(-1, Math.min(1, (d0 - d1) / 3)) + (d1 <= 2 ? .5 : 0);
  const adv = me === 'w' ? +mv.to[1] - 2 : 7 - +mv.to[1];
  if (mv.piece === 'p') { if (Math.abs(mv.to.charCodeAt(0) - 97 - kf) <= 2 && adv >= 2) f.pawnStorm = 1; if ('de'.includes(mv.to[0]) && adv === 2) f.center = 1; }
  if (mv.piece === 'n') f.knight = 1;
  if (mv.piece === 'q') f.queen = 1;
  if (mv.piece === 'b' && mv.captured === 'n') f.bishopTake = 1;
  if (mv.san.startsWith('O-O')) f.castle = 1;
  const home = me === 'w' ? '1' : '8'; if ((mv.piece === 'n' || mv.piece === 'b') && mv.from[1] === home) f.develop = 1;
  if (!taken && !f.check) f.quiet = 1;
  if (def.length > att.length) f.solid = 1;
  return f;
}
const styleBonus = (style, f) => { let b = 0; for (const k in style) if (f[k]) b += style[k] * f[k]; return b; };
const uciOf = m => m.from + m.to + (m.promotion || '');

function pick(list, rnd) { let r = rnd() * list.reduce((s, x) => s + x.w, 0); for (const x of list) if ((r -= x.w) <= 0) return x; return list[list.length - 1]; }

/* game: Chess com histórico completo; persona: {elo, style, book}; nets: {1100: net, ...}
   sf.analyse(fen, {depth, multipv, moves}) -> [{uci, cp|mate}] (perspetiva de quem joga) */
export async function think(game, persona, nets, sf, rnd = Math.random) {
  const legal = game.moves({ verbose: true }); if (!legal.length) return null;
  if (legal.length === 1) return { uci: uciOf(legal[0]), forced: true, p: 1 };
  const P = params(persona.elo), style = STYLES[persona.style] || {}, fen = game.fen();
  const hist = game.history();
  if (persona.book !== false && hist.length < 16 && game.turn() && persona.style in BOOKS) {
    const ok = BOOKS[persona.style].map(l => l.split(' ')).filter(l => l.length > hist.length && hist.every((m, i) => l[i] === m) );
    if (ok.length && rnd() < .85) { const san = ok[Math.floor(rnd() * ok.length)][hist.length], m = legal.find(x => x.san === san); if (m) return { uci: uciOf(m), book: true, p: .5 }; }
  }
  if (P.pure) { const l = await sf.analyse(fen, { depth: persona.maxDepth || 16, multipv: 1, ms: persona.ms }); return { uci: l[0].uci, score: l[0], p: 1 }; }
  if (P.eps && rnd() < P.eps) return { uci: uciOf(legal[Math.floor(rnd() * legal.length)]), random: true, p: 0 };

  const pol = policy(nets[P.net], boardsOf(game), legal.map(uciOf));
  const byUci = Object.fromEntries(legal.map(m => [uciOf(m), m]));
  let cand = pol.filter((o, i) => i < 3 || o.p > .006).slice(0, 10);
  let evals = null;
  if (P.k > 0) {
    const top = P.k >= 25 ? await sf.analyse(fen, { depth: P.depth, multipv: 3, nodes: P.depth * 12000 }) : [];
    for (const l of top) if (!cand.some(c => c.uci === l.uci)) cand.push(pol.find(o => o.uci === l.uci));
    cand = cand.filter(Boolean);
    const lines = await sf.analyse(fen, { depth: P.depth, multipv: cand.length, moves: cand.map(c => c.uci), nodes: P.depth * 16000 });
    evals = Object.fromEntries([...lines, ...top].map(l => [l.uci, scoreToWin(l)]));
  }
  const best = evals ? Math.max(...Object.values(evals)) : 0;
  const op = game.turn() === 'w' ? 'b' : 'w', king = game.findPiece({ type: 'k', color: op })[0];
  const list = cand.map(c => {
    const m = byUci[c.uci]; let b = 0;
    if (persona.style && persona.style !== 'equilibrado') { game.move(m.san); b = styleBonus(style, features(game, m, king)); game.undo(); }
    const loss = evals ? best - (evals[c.uci] ?? best - .5) : 0;
    const s = P.w * Math.log(c.p + 1e-6) / P.T + b * Math.min(1, P.w + .3) - P.k * loss;
    return { uci: c.uci, s, p: c.p, loss, ev: evals?.[c.uci] };
  });
  const mx = Math.max(...list.map(x => x.s)); for (const x of list) x.w = Math.exp(x.s - mx);
  const ch = pick(list.filter(x => x.w > .01), rnd);
  return { uci: ch.uci, p: ch.p, loss: ch.loss, ev: ch.ev };
}

// Últimas 8 posições (mais recente primeiro) com marca de repetição, para alimentar a rede.
export function boardsOf(game) {
  const fens = [game.fen()], h = game.history({ verbose: true });
  for (let i = h.length - 1; i >= 0 && fens.length < 24; i--) fens.push(h[i].before);
  const key = f => f.split(' ').slice(0, 4).join(' '), ks = fens.map(key);
  const out = fens.slice(0, 8).map((fen, i) => ({ fen, rep: ks.indexOf(ks[i], i + 1) > 0 }));
  if (h.length && h.length < 8 && h[0].before !== new Chess().fen()) while (out.length < 8) out.push(out[out.length - 1]);
  if (!h.length && fens[0] !== new Chess().fen()) while (out.length < 8) out.push(out[0]);
  return out;
}
