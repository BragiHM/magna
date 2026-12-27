// Mede a dificuldade dos modos novos com partidas automáticas. SF=<stockfish.js> node equilibrio.mjs <escada|expedicao> <seed> <segundos> <saida>
import fs from 'fs'; import { Chess } from '../app/js/vendor/chess.js'; import { initMaia, parseNet } from '../app/js/maia.js'; import { think } from '../app/js/brain.js'; import { OPP } from '../app/js/data.js'; import { SF } from './sfnode.mjs'; import * as X from '../app/js/exercito.js'; import { VAL } from '../app/js/san.js';
const [, , mode, seed, secs, out] = process.argv; let s = +seed * 7919 + 13; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const load = async p => { const b = fs.readFileSync(new URL('../app/' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
await initMaia(load); const nets = {}; for (const n of [1100, 1300, 1500]) nets[n] = parseNet(await load(`assets/maia/maia-${n}.bin`)); const sf = await new SF().init({ Hash: 16 }); const end = Date.now() + secs * 1000;
const bal = g => g.board().flat().reduce((t, p) => t + (p ? (p.color === 'w' ? 1 : -1) * VAL[p.type] : 0), 0);
// O "jogador" tem as brancas. Resultado: 1, .5, 0 e peças brancas perdidas.
async function game(fen, me, foe) {
  const g = new Chess(fen), lost = { n: 0, b: 0, r: 0, q: 0 }; let ply = 0;
  while (!g.isGameOver() && ply < 200) {
    const mine = g.turn() === 'w', u = mine ? (await think(g, me, nets, sf, rnd)).uci : foe.pure ? (await sf.analyse(g.fen(), { depth: 14, nodes: 40000 }))[0].uci : (await think(g, foe, nets, sf, rnd)).uci, m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (!mine && m.captured && m.captured !== 'p') lost[m.captured]++; ply++;
    if (ply > 30 && ply % 10 === 0 && Math.abs(bal(g)) >= 14) return { r: bal(g) > 0 ? 1 : 0, ply, lost };
  }
  if (g.isCheckmate()) return { r: g.turn() === 'b' ? 1 : 0, ply, lost }; if (!g.isGameOver()) { const b = bal(g); return { r: b >= 5 ? 1 : b <= -5 ? 0 : .5, ply, lost }; } return { r: .5, ply, lost };
}
while (Date.now() < end) {
  if (mode === 'escada') { const i = rnd() * 6 | 0, elo = [800, 1100][rnd() * 2 | 0], r = await game(X.rungFen(i), { elo, style: 'equilibrado' }, { pure: true }); fs.appendFileSync(out, JSON.stringify({ i, elo, r: r.r, ply: r.ply }) + '\n'); }
  else { const elo = [600, 800, 1100][rnd() * 3 | 0], run = X.newRun(), log = [], cards = []; let ok = true; X.take(run, X.offer(run, rnd)[0]);
    while (ok && run.n < X.STAGES.length) { const b = X.battle(run, elo); let r, tries = 0; do r = await game(b.fen, { elo, style: 'equilibrado' }, { elo: b.elo, style: OPP[b.opp].style }); while (r.r === .5 && ++tries < 3); log.push([run.n, r.r, X.worth(run.army), X.worth(b.foe)]);
      if (r.r === 1) { X.survive(run, r.lost); if (run.n < X.STAGES.length) { const o = X.offer(run, rnd).sort((a, c) => val(c) - val(a)); if (rnd() < .3) o.push(o.shift()); for (const id of o.slice(0, X.PICKS)) { cards.push(id); X.take(run, id); } } } else if (run.rel.vida) run.rel.vida--; else ok = false; }
    fs.appendFileSync(out, JSON.stringify({ elo, n: run.n, log, cards }) + '\n'); }
}
function val(id) { const c = X.CARDS[id]; return c.add ? X.worth(c.add) : { vida: 4, sabota: 3.2, avanco: 2, espia: 2, boato: 2.5 }[id] ?? 1; }
sf.quit(); process.exit(0);
