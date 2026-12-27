// Torneio: node match.mjs <seed> <jogos> <saida> -- joga pares aleatórios próximos entre níveis e âncoras
import fs from 'fs'; import { Chess } from '../app/js/vendor/chess.js'; import { initMaia, parseNet } from '../app/js/maia.js'; import { think, LADDER, STYLES } from '../app/js/brain.js'; import { SF } from './sfnode.mjs';
const [, , seed, games, out, mode = 'ladder'] = process.argv; let s = +seed * 7919 + 13; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const load = async p => { const b = fs.readFileSync(new URL('../app/' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
await initMaia(load); const nets = {}; for (const n of [1100, 1300, 1500, 1700, 1900]) nets[n] = parseNet(await load(`assets/maia/maia-${n}.bin`));
const sf = await new SF().init({ Hash: 16 }), anchor = await new SF().init({ Hash: 16, UCI_LimitStrength: true });
const players = [...LADDER.map((l, i) => ({ id: 'L' + i, guess: l[0], elo: l[0], style: 'equilibrado' })), ...[1320, 1500, 1750, 2000, 2300, 2600].map(e => ({ id: 'SF' + e, guess: e, anchor: e }))];
if (mode === 'style') { players.length = 0; for (const e of [700, 1400]) for (const st in STYLES) players.push({ id: st + e, guess: e, elo: e, style: st }); }
async function move(p, g) {
  if (p.anchor) { anchor.cmd(`setoption name UCI_Elo value ${p.anchor}`); const l = await anchor.until([`setoption name MultiPV value 1`, `position fen ${g.fen()}`, 'go movetime 60'], /^bestmove/); return l.split(' ')[1]; }
  return (await think(g, p, nets, sf, rnd)).uci;
}
for (let n = 0; n < +games; n++) {
  const a = players[Math.floor(rnd() * players.length)], near = players.filter(p => p !== a && Math.abs(p.guess - a.guess) <= (mode === 'style' ? 50 : 380) && !(p.anchor && a.anchor)); if (!near.length) { n--; continue; }
  const b = near[Math.floor(rnd() * near.length)], g = new Chess(); let res = null; const t0 = Date.now();
  while (!g.isGameOver() && g.history().length < 240) { const u = await move(g.turn() === 'w' ? a : b, g); g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); }
  if (g.isCheckmate()) res = g.turn() === 'w' ? 0 : 1; else if (g.isGameOver()) res = .5; else { const e = (await sf.analyse(g.fen(), { depth: 10 }))[0], w = e.mate !== undefined ? Math.sign(e.mate) * 1000 : e.cp, ww = g.turn() === 'w' ? w : -w; res = ww > 200 ? 1 : ww < -200 ? 0 : .5; }
  fs.appendFileSync(out, JSON.stringify({ w: a.id, b: b.id, r: res, t: Date.now() - t0, m: g.history().join(' ') }) + '\n');
}
sf.quit(); anchor.quit(); process.exit(0);
