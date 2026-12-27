import { Chess } from './vendor/chess.js'; import { load } from './engine.js';
let map = null; load('assets/openings.json').then(b => { map = JSON.parse(new TextDecoder().decode(b)); }).catch(() => {});
export const key = fen => fen.split(' ').slice(0, 2).join(' ');
export const isBook = fen => !!map?.[key(fen)];
export function openingName(g) { if (!map) return ''; const f = g.history({ verbose: true }).map(m => m.after); for (let i = f.length - 1; i >= 0; i--) { const n = map[key(f[i])]; if (n) return n; } return ''; }
