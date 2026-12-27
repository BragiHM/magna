// Gera partidas "humanas" (Maia) e extrai táticas de solução única, verificadas pelo Stockfish.
// node mine.mjs <seed> <segundos> <saida.jsonl>
import fs from 'fs'; import { Chess } from '../app/js/vendor/chess.js'; import { initMaia, parseNet, policy } from '../app/js/maia.js'; import { boardsOf, winp } from '../app/js/brain.js'; import { SF } from './sfnode.mjs';
const [, , seed, secs, out] = process.argv; let s = +seed * 104729 + 7; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const load = async p => { const b = fs.readFileSync(new URL('../app/' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
await initMaia(load); const nets = {}; for (const n of [1100, 1300, 1500, 1900]) nets[n] = parseNet(await load(`assets/maia/maia-${n}.bin`)); const sf = await new SF().init({ Hash: 32 });
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, u = m => m.from + m.to + (m.promotion || ''), mv = x => ({ from: x.slice(0, 2), to: x.slice(2, 4), promotion: x[4] }), W = l => l.mate !== undefined ? (l.mate > 0 ? 1 : 0) : winp(l.cp);
const mat = (g, c) => g.board().flat().reduce((t, p) => t + (p ? (p.color === c ? 1 : -1) * VAL[p.type] : 0), 0); const t0 = Date.now(); let games = 0, found = 0;
const uniq = l => !l[1] || (l[0].mate > 0 ? !(l[1].mate > 0 && l[1].mate <= l[0].mate) : W(l[0]) - W(l[1]) > .24);
while (Date.now() - t0 < secs * 1000) {
  const g = new Chess(), T = +seed >= 30 ? 1 + rnd() * .7 : .75 + rnd() * .6, id = [1100, 1300, 1500][rnd() * 3 | 0]; const fens = [g.fen()], mvs = []; games++;
  while (!g.isGameOver() && mvs.length < 110) { const leg = g.moves({ verbose: true }).map(u), pol = policy(nets[id], boardsOf(g), leg); let z = 0; for (const o of pol) z += (o.w = Math.pow(o.p, 1 / T)); let r = rnd() * z, c = pol[0]; for (const o of pol) if ((r -= o.w) <= 0) { c = o; break; } g.move(mv(c.uci)); mvs.push(c.uci); fens.push(g.fen()); }
  let prev = null, skip = 0;
  for (let i = 6; i < fens.length - 1; i++) {
    const l = await sf.analyse(fens[i], { depth: 9, multipv: 2, nodes: 25000 }), w = W(l[0]), before = prev === null ? .5 : 1 - prev; prev = w; if (skip-- > 0 || w < .78 || !uniq(l)) continue; const mate = l[0].mate > 0; if (mate ? l[0].mate > 3 : before > .68) continue;
    // construir solução
    const h = new Chess(fens[i]), me = h.turn(), sol = [], first = h.moves({ verbose: true }), P = { 1100: 1, 1500: 1 }; if (first.length < 4) continue; const lastCap = new Chess(fens[i - 1]).move(mv(mvs[i - 1])).captured; let ok = true, th = [], m0 = mat(h, me), forkSq = null, hang = false;
    for (let k = 0; k < 4; k++) {
      const d = await sf.analyse(h.fen(), { depth: k ? 13 : 15, multipv: 2, nodes: 350000 }); if (!uniq(d) || W(d[0]) < .75 || (mate && !(d[0].mate > 0))) { if (!k) ok = false; else sol.pop(); break; }
      if (mate && !k && d[0].mate > 3) { ok = false; break; } const b = new Chess(h.fen()); const leg = b.moves({ verbose: true }).map(u); for (const n of [1100, 1500]) P[n] *= Math.max(.01, policy(nets[n], [{ fen: b.fen() }], leg).find(o => o.uci === d[0].uci)?.p || .01);
      const m = h.move(mv(d[0].uci)); sol.push(d[0].uci); if (!k) { if (m.captured && lastCap && m.to === mvs[i - 1].slice(2, 4) && !mate) { ok = false; break; } if (m.captured && !new Chess(m.before).attackers(m.to, me === 'w' ? 'b' : 'w').length && VAL[m.captured] >= 3) hang = true; const hit = h.board().flat().filter(p => p && p.color !== me && p.type !== 'p' && h.attackers(p.square, me).includes(m.to) && (p.type === 'k' || VAL[p.type] > VAL[m.piece] || !h.attackers(p.square, p.color).length)); if (hit.length > 1) forkSq = hit.map(p => p.square); }
      if (m.promotion) th.push('promotion'); if (h.isGameOver()) break; const rep = await sf.analyse(h.fen(), { depth: 12, nodes: 120000 }); const done = !mate && mat(h, me) - m0 >= 2 && !(new Chess(h.fen()).moves({ verbose: true }).some(x => x.captured && x.to === m.to && VAL[x.piece] <= VAL[m.promotion || m.piece])); if (done || k === 3) break; h.move(mv(rep[0].uci)); sol.push(rep[0].uci); if (h.isGameOver()) { ok = false; break; }
    }
    if (sol.length % 2 === 0) sol.pop(); if (!ok || !sol.length) continue; const e = new Chess(fens[i]); sol.forEach(x => e.move(mv(x))); const n = (sol.length + 1) / 2;
    if (mate) { if (!e.isCheckmate()) continue; th.unshift('mate' + n); } else { const gain = mat(e, me) - m0; if (gain < 2) continue; if (forkSq && n > 1 && sol.slice(1).some(x => forkSq.includes(x.slice(2, 4)))) th.unshift('fork'); if (hang && n === 1) th.unshift('hanging'); th.push('advantage'); if (n === 1 && !hang && !th.includes('promotion') && gain < 3) continue; }
    if (e.board().flat().filter(Boolean).length <= 11) th.push('endgame'); const pr = Math.min(.97, Math.max(.02, P[1100] * .6 + P[1500] * .4)), r = Math.round(790 + 130 * n - 350 * Math.log10(pr / (1 - pr)));
    fs.appendFileSync(out, JSON.stringify({ fen: fens[i], pre: fens[i - 1] + '|' + mvs[i - 1], sol: sol.join(' '), r, th: [...new Set(th)].join(' ') }) + '\n'); found++; skip = sol.length + 2;
  }
}
console.log(games, 'partidas', found, 'puzzles'); sf.quit(); process.exit(0);
