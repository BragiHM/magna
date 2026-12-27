// Raio-X: o que as tuas partidas dizem sobre ti. Onde perdes precisão, que tipo de erro repetes e o que treinar.
import { Chess } from './vendor/chess.js'; import { S, save } from './store.js';
import { $, el, ic, act, screen, go, back, head } from './ui.js'; import { ana, bootEngines } from './engine.js'; import { ERR, toEval, finalEval, xray } from './coach.js'; import { openingName } from './openings.js'; import { mv, esc } from './san.js';
const LAST = 20, FASE = ['Abertura', 'Meio-jogo', 'Final'], dec = v => v.toFixed(1).replace('.', ',');
const list = () => S.games.filter(g => g.mode !== 'local' && !g.fen && g.m.split(' ').length >= 12).slice(0, LAST);
export const worst = gs => { const t = {}; for (const g of gs) for (const k in g.x?.e || {}) t[k] = (t[k] || 0) + g.x.e[k]; return Object.entries(t).filter(([k]) => ERR[k]).sort((a, b) => b[1] - a[1]); };
async function fill(g, tok) {
  const h = new Chess(g.fen), evs = []; const at = async i => { if (h.isGameOver()) return finalEval(h); const l = await ana.analyse(h.fen(), { depth: 11, nodes: 60000, multipv: 1 }, tok); return l && toEval(l, h.turn()); };
  evs.push(await at()); for (const u of g.m.split(' ')) { if (tok.cancel) return false; h.move(mv(u)); const e = await at(); if (!e) return false; evs.push(e); } g.x = xray(h.history({ verbose: true }), evs, g.color); g.op ??= g.fen ? '' : openingName(h); save(); return true;
}
const bars = (rows, max) => `<dl class="hb">${rows.map(([t, v, txt]) => `<div><dt>${t}</dt><dd><span><i style="width:${v / max * 100}%"></i></span><b>${txt}</b></dd></div>`).join('')}</dl>`;
screen('raiox', () => {
  const tok = {}; let gone = false; const root = el(`<section class="rx">${head('Raio-X')}<div class="pad"></div></section>`), P = $('.pad', root);
  function draw(prog) {
    const all = list(), gs = all.filter(g => g.x); if (!all.length) { P.innerHTML = `<h2 class="big2">Ainda não tenho nada para ver</h2><p>Joga uma partida contra a IA, com pelo menos seis lances. Depois mostro-te onde perdes e o que treinar.</p><button class="wood big" data-a="play"><span><b>Jogar</b></span>${ic('next')}</button>`; return; }
    if (!gs.length) { P.innerHTML = `<h2 class="big2">A rever as tuas partidas</h2><p class="mut">${prog || 'Um momento…'}</p>`; return; }
    const w = worst(gs), top = w.find(([k]) => k !== 'plano') || w[0], tot = w.reduce((s, x) => s + x[1], 0), ph = [0, 1, 2].map(i => gs.reduce((s, g) => [s[0] + g.x.ph[i][0], s[1] + g.x.ph[i][1]], [0, 0])), acc = ph.map(([s, n]) => n >= 8 ? Math.round(s / n) : null), weak = acc.indexOf(Math.min(...acc.filter(x => x !== null)));
    const per = a => a.reduce((s, g) => s + Object.values(g.x.e).reduce((x, y) => x + y, 0), 0) / a.length, now = gs.slice(0, 5), old = gs.slice(5, 10), res = (c, r) => gs.filter(g => g.color === c && (r === undefined || (g.r === 1) === (c === 'w') && g.r !== .5)).length;
    const ops = {}; for (const g of gs) if (g.op) { const n = g.op.split(':')[0], o = ops[n] ||= [0, 0]; o[0]++; o[1] += g.r === .5 ? .5 : (g.r === 1) === (g.color === 'w') ? 1 : 0; } const O = Object.entries(ops).sort((a, b) => b[1][0] - a[1][0]).slice(0, 4);
    P.innerHTML = `${prog ? `<p class="mut">${prog}</p>` : `<p class="mut">${gs.length === 1 ? 'Só uma partida até agora. Toma isto como primeira impressão.' : `As tuas últimas ${gs.length} partidas${gs.length < 5 ? '. Com mais algumas isto fica mais certo.' : '.'}`}</p>`}
      ${top ? `<div class="rxh"><small>O que mais te custa</small><h2>${ERR[top[0]][0]}</h2><p>${top[1]} ${top[1] === 1 ? 'vez' : 'vezes'} em ${gs.length} ${gs.length === 1 ? 'partida' : 'partidas'}. ${ERR[top[0]][1]}</p>${ERR[top[0]][2] ? `<button class="btn" data-a="th" data-v="${ERR[top[0]][2]}">Treinar isto</button>` : ''}</div>` : '<div class="rxh"><h2>Sem erros sérios</h2><p>Sobe a força do adversário.</p></div>'}
      <h3>Precisão por fase</h3>${bars(FASE.map((f, i) => [f, acc[i] ?? 0, acc[i] === null ? 'poucos lances' : acc[i] + '%']), 100)}${acc.filter(x => x !== null).length > 1 ? `<p class="mut">${['A abertura é o teu ponto mais fraco. As aberturas guiadas estão em Treino.', 'É no meio-jogo que mais escorregas. Os puzzles são o remédio.', 'É no final que perdes mais. Treina os finais contra defesa perfeita.'][weak]}</p>` : ''}
      ${tot ? `<h3>Tipos de erro</h3>${bars(w.map(([k, n]) => [ERR[k][0], n, String(n)]), Math.max(...w.map(x => x[1])))}` : ''}
      <dl class="st"><div><dt>Erros por partida</dt><dd>${dec(per(now))}</dd></div>${old.length >= 3 ? `<div><dt>Antes disso</dt><dd>${dec(per(old))}</dd></div>` : ''}${res('w') ? `<div><dt>De brancas</dt><dd>${res('w', 1)} em ${res('w')}</dd></div>` : ''}${res('b') ? `<div><dt>De pretas</dt><dd>${res('b', 1)} em ${res('b')}</dd></div>` : ''}</dl>
      ${O.length ? `<h3>Aberturas que te saem</h3><div class="ops">${O.map(([n, [a, b]]) => `<div><span>${esc(n)}</span><b>${String(b).replace('.5', ',5')} em ${a}</b></div>`).join('')}</div><p class="mut">Pontos ganhos em partidas jogadas.</p>` : ''}`;
  }
  act(root, { back, play: () => go('setup'), th: t => go('puzzle', { mode: 'theme', theme: t }) });
  return { el: root, hide: () => { gone = true; tok.cancel = true; tok.stop?.(); }, show: async () => { const miss = list().filter(g => !g.x); draw(miss.length ? `A rever ${miss.length} ${miss.length === 1 ? 'partida antiga' : 'partidas antigas'}…` : ''); if (!miss.length) return; await bootEngines(); for (let i = 0; i < miss.length && !gone; i++) { if (!(await fill(miss[i], tok))) return; if (!gone) draw(i + 1 < miss.length ? `Faltam ${miss.length - i - 1} por rever…` : ''); } } };
});
