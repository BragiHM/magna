// Avaliação, classificação e explicação de lances em português.
import { Chess } from './vendor/chess.js'; import { winp } from './brain.js'; import { ptSan, oPeca, PT, VAL, mv, uci } from './san.js';
// Converte uma linha do motor (perspetiva de quem joga) em avaliação do ponto de vista das brancas.
export function toEval(lines, turn) {
  const s = turn === 'w' ? 1 : -1, a = lines[0], val = l => l.mate !== undefined ? (l.mate > 0 ? 1 : 0) : winp(l.cp), me = val(a);
  return { w: s > 0 ? me : 1 - me, cp: a.cp !== undefined ? a.cp * s : undefined, mate: a.mate !== undefined ? a.mate * s : undefined, best: a.uci, pv: a.pv, gap: lines[1] ? me - val(lines[1]) : 1, depth: a.depth };
}
export const finalEval = g => g.isCheckmate() ? { w: g.turn() === 'w' ? 0 : 1, mate: 0, over: true, pv: [] } : { w: .5, cp: 0, over: true, pv: [] };
export const evText = e => e.mate !== undefined ? (e.mate === 0 ? '#' : (e.mate > 0 ? '+' : '−') + 'M' + Math.abs(e.mate)) : (e.cp >= 0 ? '+' : '−') + (Math.abs(e.cp) / 100).toFixed(1).replace('.', ',');
export const moveAcc = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss * 100) - 3.1669));
export const KINDS = { brilliant: ['Brilhante', '!!', '#4fc3d9'], great: ['Excelente achado', '!', '#6aa7e8'], best: ['Melhor lance', '★', '#63c29a'], good: ['Bom', '', '#9db89a'], book: ['Teoria', '', '#b59a7a'], inacc: ['Imprecisão', '?!', '#e0b04c'], mistake: ['Erro', '?', '#e58a3f'], blunder: ['Erro grave', '??', '#d9573f'], forced: ['Forçado', '', '#8f867b'] };
export function classify(e0, e1, turn, move, legalN, isBook) {
  const p = x => turn === 'w' ? x.w : 1 - x.w, before = p(e0), after = p(e1), loss = Math.max(0, before - after);
  if (legalN === 1) return { k: 'forced', loss: 0 }; if (isBook && loss < .06) return { k: 'book', loss };
  if (uci(move) === e0.best || loss < .008) { const sac = isSac(move); if (sac && before < .97 && after > .5 && e0.gap > .04) return { k: 'brilliant', loss }; if (e0.gap > .14 && !move.captured && uci(move) === e0.best) return { k: 'great', loss }; return { k: 'best', loss }; }
  return { k: loss < .05 ? 'good' : loss < .10 ? 'inacc' : loss < .18 ? 'mistake' : 'blunder', loss };
}
function isSac(m) { const g = new Chess(m.after), op = g.turn(), v = VAL[m.piece]; if (m.piece === 'p' || m.piece === 'k') return false; const a = g.moves({ verbose: true }).filter(x => x.to === m.to && x.captured), got = m.captured ? VAL[m.captured] : 0; if (!a.length) return false; const low = Math.min(...a.map(x => VAL[x.piece] || 10)), def = g.attackers(m.to, op === 'w' ? 'b' : 'w').length; return got < v && (low < v || !def) && v - got >= 2; }
const mat = (g, c) => g.board().flat().reduce((s, p) => s + (p ? (p.color === c ? 1 : -1) * VAL[p.type] : 0), 0);
// Balanço material após seguir a linha (até acabar em posição calma), do ponto de vista de c.
function gain(fen, pv, c, n = 6) { const g = new Chess(fen), m0 = mat(g, c); let last = m0; for (const u of pv.slice(0, n)) { try { const m = g.move(mv(u)); if (!m.captured && !m.promotion && !g.inCheck()) { last = mat(g, c); break; } } catch { break; } last = mat(g, c); } return last - m0; }
export const line = (fen, pv, n = 4) => { const g = new Chess(fen), o = []; for (const u of pv.slice(0, n)) { try { o.push(ptSan(g.move(mv(u)).san)); } catch { break; } } return o.join(' '); };
function forks(fen, u) { const g = new Chess(fen), m = g.move(mv(u)), op = g.turn(), hit = []; for (const row of g.board()) for (const p of row) if (p && p.color === op && p.type !== 'p' && g.attackers(p.square, m.color).includes(m.to) && (p.type === 'k' || VAL[p.type] > VAL[m.piece] || !g.attackers(p.square, op).length)) hit.push(p); return { m, hit }; }
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a.at(-1);
// e0: avaliação antes; e1: depois do lance jogado. Devolve frase curta.
export function explain(fen, played, e0, e1) {
  const g = new Chess(fen), me = g.turn(), sgn = me === 'w' ? 1 : -1, m = g.move(mv(played)), out = [];
  const best = e0.best, same = best === played; const bs = best ? line(fen, [best], 1) : '';
  if (m.san.endsWith('#')) return 'Xeque-mate. Não há melhor do que isto.';
  if (e1.mate !== undefined && e1.mate * sgn < 0 && !(e0.mate * sgn < 0)) out.push(`Permite mate em ${Math.abs(e1.mate)}: ${line(m.after, e1.pv, 3)}.`);
  else if (e1.pv?.length && !same) { const rep = new Chess(m.after); let r; try { r = rep.move(mv(e1.pv[0])); } catch {} const gg = gain(m.after, e1.pv, me === 'w' ? 'b' : 'w'); if (r?.captured && gg >= 2) out.push(`Deixa ${oPeca(r.captured)} em ${r.to} à mercê de ${ptSan(r.san)}.`); else if (gg >= 2) out.push(`Perde material depois de ${line(m.after, e1.pv, 3)}.`); else if (r) { const f = forks(m.after, e1.pv[0]); if (f.hit.length > 1 && f.hit.some(p => VAL[p.type] >= 3)) out.push(`Permite ${ptSan(r.san)}, que ataca ${list(f.hit.slice(0, 2).map(p => oPeca(p.type)))} ao mesmo tempo.`); } }
  if (same) { if (e0.mate * sgn > 0) return `O caminho certo: mate em ${Math.abs(e0.mate)}.`; const gg = gain(fen, e0.pv, me); if (gg >= 2) return `Ganha material: ${line(fen, e0.pv, 3)}.`; if (e0.gap > .14) return 'Era o único lance que segurava a posição.'; const f = forks(fen, played); if (f.hit.length > 1) return `Ataca ${list(f.hit.slice(0, 2).map(p => oPeca(p.type)))} ao mesmo tempo.`; return m.san.startsWith('O-O') ? 'Rei em segurança e torre em jogo.' : `É o que o motor jogaria. Ideia: ${line(fen, e0.pv, 3)}.`; }
  if (e0.mate * sgn > 0 && !(e1.mate * sgn > 0)) out.push(`Tinhas mate em ${Math.abs(e0.mate)}${bs ? `, a começar por ${bs}` : ''}.`);
  else if (best) { const gg = gain(fen, e0.pv, me), f = forks(fen, best); if (f.m.captured && gg >= 2) out.push(`${bs} ganhava ${oPeca(f.m.captured)}.`); else if (gg >= 2) out.push(`${bs} ganhava material: ${line(fen, e0.pv, 4)}.`); else if (f.hit.length > 1) out.push(`${bs} atacava ${list(f.hit.slice(0, 2).map(p => oPeca(p.type)))} ao mesmo tempo.`); else if (f.m.san.startsWith('O-O')) out.push('Rocar era melhor: rei seguro e torre em jogo.'); else out.push(`${bs} era mais forte. Ideia: ${line(fen, e0.pv, 3)}.`); }
  return out.join(' ');
}
// Dica em palavras, sem revelar logo o lance.
export function hintText(fen, e) { const g = new Chess(fen), me = g.turn(), sgn = me === 'w' ? 1 : -1, f = forks(fen, e.best), m = f.m; if (e.mate * sgn > 0) return `Há mate em ${Math.abs(e.mate)}. Começa com ${oPeca(m.piece)}.`; if (m.captured && gain(fen, e.pv, me) >= 2) return `Há material para ganhar com ${oPeca(m.piece)}.`; if (f.hit.length > 1) return `Procura um ataque duplo com ${oPeca(m.piece)}.`; if (m.san.startsWith('O-O')) return 'O teu rei estaria melhor noutro sítio.'; const th = threat(fen); if (th) return `Repara que ${oPeca(th.captured)} em ${th.to} está sob ataque.`; return `Olha bem para ${oPeca(m.piece)} em ${m.from}.`; }
function threat(fen) { const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; try { const g = new Chess(p.join(' ')), c = g.moves({ verbose: true }).filter(m => m.captured && (VAL[m.captured] > VAL[m.piece] || !g.attackers(m.to, g.turn() === 'w' ? 'b' : 'w').length)).sort((a, b) => VAL[b.captured] - VAL[a.captured])[0]; return c && VAL[c.captured] >= 3 ? c : null; } catch { return null; } }

// Que tipo de erro foi este? Devolve uma chave de ERR, ou null se o lance não foi um erro.
export const ERR = {
  solta: ['Peças deixadas à mercê', 'Antes de largares a peça, pergunta: o que é que ele pode comer agora?', 'hanging'],
  duplo: ['Ataques duplos sofridos', 'Dois alvos na mesma linha ou ao alcance de um cavalo são um convite.', 'fork'],
  mate: ['Mates que deixaste entrar', 'Olha para o teu rei antes de olhares para o dele.', 'mate1'],
  ganho: ['Material que não viste', 'Em cada lance, vê primeiro xeques e capturas.', 'advantage'],
  matar: ['Mates que não viste', 'Quando o rei dele está exposto, conta os xeques.', 'mate2'],
  plano: ['Posição a piorar', 'Sem golpe à vista, melhora a tua pior peça.', null],
};
// Material ganho por c ao fim de dois ou três lances de cada lado, já com as respostas do outro.
function won(fen, pv, c) { const g = new Chess(fen), m0 = mat(g, c), at = []; for (const u of pv.slice(0, 6)) { try { g.move(mv(u)); } catch { break; } at.push(mat(g, c) - m0); } return at.length >= 6 ? Math.min(at[3], at[5]) : at.length >= 4 ? at[3] : at.at(-1) ?? 0; }
export function diagnose(fen, played, e0, e1) {
  const me = fen.split(' ')[1], sgn = me === 'w' ? 1 : -1, p = x => me === 'w' ? x.w : 1 - x.w; if (p(e0) - p(e1) < .1) return null;
  if (e1.mate !== undefined && e1.mate * sgn < 0 && !(e0.mate * sgn < 0)) return 'mate'; if (e0.mate * sgn > 0 && !(e1.mate * sgn > 0)) return 'matar';
  const after = new Chess(fen); after.move(mv(played)); const f = after.fen();
  if (e1.pv?.length && won(f, e1.pv, me === 'w' ? 'b' : 'w') >= 2) { const { m: r, hit } = forks(f, e1.pv[0]); return hit.length > 1 && !(VAL[r.captured] >= 3) ? 'duplo' : 'solta'; }
  if (e0.pv?.length && won(fen, e0.pv, me) >= 2) return 'ganho'; return 'plano';
}
// Resumo de uma partida: precisão por fase e erros por tipo. hv: lances; evs: avaliações por meio-lance.
export function xray(hv, evs, me) {
  const x = { ph: [[0, 0], [0, 0], [0, 0]], e: {}, n: 0 };
  hv.forEach((m, i) => { const a = evs[i], b = evs[i + 1]; if (m.color !== me || !a || !b) return; const p = v => me === 'w' ? v.w : 1 - v.w, men = m.before.split(' ')[0].replace(/[^nbrq]/gi, '').length, ph = men <= 6 ? 2 : i < 20 ? 0 : 1;
    x.ph[ph][0] += moveAcc(Math.max(0, p(a) - p(b))); x.ph[ph][1]++; x.n++; const k = diagnose(m.before, uci(m), a, b); if (k) x.e[k] = (x.e[k] || 0) + 1; });
  x.ph = x.ph.map(([s, n]) => [Math.round(s), n]); return x;
}
// A ameaça mais forte do adversário se lhe tocasse já jogar (posição com a vez trocada), ou null.
export const passed = fen => { const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; const g = new Chess(fen); if (g.inCheck()) return null; try { const h = new Chess(p.join(' ')); return h.inCheck() || h.isGameOver() ? null : h.fen(); } catch { return null; } };
export function isThreat(fen, l, now) { const c = fen.split(' ')[1], k = v => v.mate !== undefined ? (v.mate * (c === 'w' ? 1 : -1) > 0 ? 3000 : -3000) : v.cp * (c === 'w' ? 1 : -1); return (l.mate > 0 && l.mate <= 3) || k(toEval([l], c)) - k(now) >= 120 && won(fen, l.pv || [], c) >= 2; }
