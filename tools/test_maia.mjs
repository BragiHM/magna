import fs from 'fs'; import { Chess } from '../app/js/vendor/chess.js'; import { initMaia, parseNet, policy } from '../app/js/maia.js';
const load = async p => { const b = fs.readFileSync(new URL('../app/' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
await initMaia(load); const nets = {}; for (const n of [1100, 1500, 1900]) nets[n] = parseNet(await load(`assets/maia/maia-${n}.bin`));
const show = (label, moves, opt) => { const g = new Chess(); const bs = [{ fen: g.fen() }]; for (const m of moves) { g.move(m); bs.unshift({ fen: g.fen() }); }
  const legal = g.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ''));
  for (const n of [1100, 1500, 1900]) console.log(label, n, policy(nets[n], bs, legal, opt).slice(0, 5).map(o => o.uci + ' ' + (o.p * 100).toFixed(0)).join('  ')); };
show('start', []);
show('e4e5Nf3', ['e4', 'e5', 'Nf3']);
show('ruy a6', ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6']);
show('mate em 1 (Qxf7)', ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'a6']);
show('defesa g6', ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5']);
const it = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6'];
show('roque kr', it); show('roque kk', it, { castle: 'x' });
show('roque preto kr', [...it, 'O-O']); show('roque preto kk', [...it, 'O-O'], { castle: 'x' });
const g = new Chess(); const l = g.moves({ verbose: true }).map(m => m.from + m.to); const t = performance.now(); for (let i = 0; i < 50; i++) policy(nets[1500], [{ fen: g.fen() }], l); console.log('ms/inferência', (performance.now() - t) / 50);
