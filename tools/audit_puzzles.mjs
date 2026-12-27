// Revê todos os lances de quem resolve em cada puzzle e lista os ambíguos. node audit_puzzles.mjs <parte> <total> <saida>  (SF=caminho do Stockfish)
import fs from 'fs'; import { Chess } from '../app/js/vendor/chess.js'; import { SF } from './sfnode.mjs';
const [k, n] = process.argv.slice(2, 4).map(Number), out = process.argv[4]; const P = JSON.parse(fs.readFileSync(new URL('../app/assets/puzzles.json', import.meta.url))); const sf = await new SF().init({ Hash: 32 });
const mv = x => ({ from: x.slice(0, 2), to: x.slice(2, 4), promotion: x[4] }), win = l => l.mate !== undefined ? (l.mate > 0 ? 1 : 0) : 1 / (1 + Math.exp(-0.00368208 * l.cp)); let c = 0, bad = 0;
for (let i = k; i < P.length; i += n) {
  const p = P[i], sol = p[3].split(' '), g = new Chess(p[1]); let why = '';
  for (let j = 0; j < sol.length && !why; j += 2) {
    const r = await sf.analyse(g.fen(), { depth: j ? 14 : 16, multipv: 2, nodes: j ? 250000 : 450000 }), [a, b] = r;
    if (a.uci !== sol[j]) why = `melhor ${a.uci}`; else if (b) { const alt = new Chess(g.fen()); alt.move(mv(b.uci)); if (alt.isCheckmate()) { /* a app aceita qualquer mate */ } else if (a.mate > 0 ? b.mate > 0 && b.mate <= a.mate : win(a) - win(b) < .15) why = `também ${b.uci}`; }
    g.move(mv(sol[j])); if (sol[j + 1]) g.move(mv(sol[j + 1]));
  }
  c++; if (why) { bad++; fs.appendFileSync(out, `${p[0]} ${why} ${p[3]}\n`); }
}
fs.appendFileSync(out + '.fim', `parte ${k}: ${c} revistos, ${bad} ambíguos\n`); sf.quit(); process.exit(0);
