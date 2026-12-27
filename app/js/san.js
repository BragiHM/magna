// Notação portuguesa, nomes de peças e utilidades.
const M = { N: 'C', B: 'B', R: 'T', Q: 'D', K: 'R' };
export const ptSan = s => s.replace(/[NBRQK]/g, c => M[c]);
export const PT = { p: ['peão', 'o', 'peões'], n: ['cavalo', 'o', 'cavalos'], b: ['bispo', 'o', 'bispos'], r: ['torre', 'a', 'torres'], q: ['dama', 'a', 'damas'], k: ['rei', 'o', 'reis'] };
export const oPeca = t => `${PT[t][1]} ${PT[t][0]}`;
export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const uci = m => m.from + m.to + (m.promotion || '');
export const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pct = x => Math.round(x * 100);
