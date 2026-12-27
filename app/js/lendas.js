// Partidas lendárias: ocupas o lugar do mestre e adivinhas os lances dele. O motor dá pontos parciais a bons lances diferentes.
import { Chess } from './vendor/chess.js'; import { S, save, touchDay } from './store.js'; import { Native } from './native.js'; import { play } from './sound.js';
import { $, el, ic, act, screen, go, swapTo, back, sheet, closeSheet, head, stars } from './ui.js'; import { LENDAS } from './lendas-dados.js'; import { Board } from './board.js'; import { ana, bootEngines } from './engine.js';
import { toEval, finalEval } from './coach.js'; import { ach } from './puzzles.js'; import { ptSan, uci, PT, esc } from './san.js';
const hero = L => L.h === 'w' ? L.w : L.b, rival = L => L.h === 'w' ? L.b : L.w, ST = p => [p >= 40, p >= 65, p >= 85];
const LEVEL = ['', 'Para começar', 'Acessível', 'Exigente', 'Difícil', 'Muito difícil'];
screen('lendas', () => {
  const done = Object.values(S.lend).filter(x => x >= 40).length;
  const root = el(`<section class="lnds">${head('Partidas lendárias')}<div class="pad"><p>Senta-te no lugar do mestre e adivinha cada lance. Um bom lance diferente também dá pontos.</p>${done ? `<p class="mut">${done} de ${LENDAS.length} com estrelas</p>` : ''}<div class="lst cards">${LENDAS.map((L, i) => `<button data-a="l" data-v="${i}"><i class="sd ${L.h}"></i><span><b>${L.t}</b><small>${esc(L.w)} contra ${esc(L.b)}<br>${L.onde} · ${LEVEL[L.nv]}</small></span>${L.id in S.lend ? stars(ST(S.lend[L.id])) : ''}</button>`).join('')}</div></div></section>`);
  return { el: act(root, { back, l: i => go('lenda', { i: +i }) }) };
});
screen('lenda', ({ i: idx }) => {
  const L = LENDAS[idx], M = L.m.split(' '), F = [new Chess().fen()], V = [], tot = (L.ate - L.de) / 2 + 1; { const h = new Chess(); for (const s of M) { V.push(h.move(s)); F.push(h.fen()); } }
  let k = 0, lock = true, gone = false, pts = [], exact = 0, hinted = 0, tok = {}; const jobs = {}, wait = ms => new Promise(r => setTimeout(r, ms));
  const root = el(`<section class="pz lenda">${head(L.t, '<b class="inf"></b>')}<div class="bw"><div class="b"></div></div><div class="ex"><div class="eh"><b></b><span></span></div><p></p></div><nav class="bar two2"><button data-a="hint">${ic('hint')}<span>Que peça?</span></button><button data-a="show">${ic('eye')}<span>Ver o lance</span></button><button data-a="nx" class="wd" hidden>${ic('next')}<span>Continuar</span></button></nav></section>`), T = $('.eh b', root), U = $('.eh span', root), X = $('.ex p', root), I = $('.inf', root);
  const g = () => new Chess(F[k]), avg = () => pts.length ? Math.round(pts.reduce((a, b) => a + b, 0) / pts.length) : 0, no = n => `${Math.floor(n / 2) + 1}.${n % 2 ? '..' : ''}`;
  const board = new Board($('.b', root), { mine: sq => !lock && g().get(sq)?.color === L.h, targets: sq => g().moves({ square: sq, verbose: true }).map(m => ({ to: m.to, capture: !!m.captured })), move: (f, t, d) => { const c = g().moves({ square: f, verbose: true }).filter(m => m.to === t), m = c.find(m => m.san === M[k]) || c.find(m => m.promotion === 'q') || c[0]; if (!m) return false; guess(m, d ? t : null); return true; } });
  board.setFlip(L.h === 'b');
  const chk = () => { const h = g(); board.mark('check', h.inCheck() ? h.findPiece({ type: 'k', color: h.turn() })[0] : null); };
  const ev = fen => jobs[fen] ||= bootEngines().then(() => { const h = new Chess(fen); return h.isGameOver() ? finalEval(h) : ana.analyse(fen, { depth: 14, nodes: 200000 }, tok).then(l => l && toEval(l, h.turn())); });
  const step = async (dur = 200) => { const m = V[k++]; board.arrows([]); board.sync(F[k], { last: [m.from, m.to], dur, burst: !!m.captured }); play(m.captured ? 'capture' : m.san[0] === 'O' ? 'castle' : 'move', dur < 150 ? .6 : 1); chk(); };
  const buttons = asking => { $('[data-a=hint]', root).hidden = $('[data-a=show]', root).hidden = !asking; $('[data-a=nx]', root).hidden = asking; };
  function turn() { if (gone) return; root.classList.remove('ok', 'no'); board.marks.good = board.marks.bad = board.marks.hint = null; board.render(); hinted = 0; lock = false; I.textContent = `${pts.length + 1}/${tot}`; T.textContent = `${no(k)} O que jogas?`; U.textContent = pts.length ? `${avg()}%` : ''; const p = V[k - 1]; X.textContent = p ? `${esc(rival(L))} jogou ${ptSan(p.san)}.` : 'As brancas começam.'; buttons(true); ev(F[k]); ev(F[k + 1]); }
  async function guess(m, noAnim) {
    lock = true; board.arrows([]); board.marks.hint = null; const at = k, same = m.san === M[k]; Native.haptic(m.captured ? 'capture' : 'move'); play(m.captured ? 'capture' : 'move');
    if (same) { k++; board.sync(F[k], { last: [m.from, m.to], noAnim, burst: !!m.captured }); chk(); exact++; return verdict(at, hinted ? 60 : 100, hinted ? 'Certo, com ajuda' : [`Igual a ${hero(L)}`, 'Exato', 'Lance de mestre'][Math.random() * 3 | 0], ''); }
    const after = m.after; board.sync(after, { last: [m.from, m.to], noAnim }); T.textContent = 'A comparar…'; X.textContent = ''; buttons(false); $('[data-a=nx]', root).hidden = true;
    const [e0, eM, e1] = await Promise.all([ev(F[at]), ev(F[at + 1]), ev(after)]); if (gone || !e0 || !eM || !e1) return; const p = x => L.h === 'w' ? x.w : 1 - x.w, loss = Math.max(p(e0), p(eM)) - p(e1), better = p(e1) - p(eM);
    const s = better > .04 || new Chess(after).isCheckmate() ? 100 : loss < .025 ? 80 : loss < .07 ? 50 : loss < .13 ? 20 : 0, name = ptSan(m.san);
    board.mark(s >= 50 ? 'good' : 'bad', [m.to]); if (s < 50) root.classList.add('no'); await wait(750); if (gone) return; board.marks.good = board.marks.bad = null; k = at; board.sync(F[at], { last: V[at - 1] ? [V[at - 1].from, V[at - 1].to] : null, dur: 170 }); await wait(330); if (gone) return; await step(260);
    verdict(at, hinted ? Math.round(s * .6) : s, s === 100 ? 'Ainda melhor' : s >= 80 ? 'Muito bom também' : s >= 50 ? 'Aceitável' : s ? 'Não chega' : 'Aqui não', s === 100 ? `${name} é tão forte ou mais do que o lance da partida. ` : s >= 50 ? `${name} serve, mas ` : `${name} perdia a oportunidade. `);
  }
  function verdict(at, s, title, pre) { pts.push(s); T.textContent = title; U.textContent = `+${s}`; root.classList.toggle('ok', s >= 50); root.classList.toggle('no', s < 50); play(s >= 50 ? 'ok' : 'bad', .7); const jog = `${hero(L)} jogou ${ptSan(M[at])}. `, nt = L.n[at] || ''; X.textContent = pre ? pre + jog + nt : nt; board.mark(s >= 50 ? 'good' : 'hint', [V[at].to]); buttons(false); $('[data-a=nx] span', root).textContent = at >= L.ate ? 'Ver o fim' : 'Continuar'; }
  async function next() {
    if ($('[data-a=nx]', root).hidden) return; $('[data-a=nx]', root).hidden = true; root.classList.remove('ok', 'no'); board.marks.good = board.marks.hint = null;
    if (k > L.ate) { T.textContent = 'O resto da partida'; U.textContent = ''; X.textContent = ''; while (k < M.length) { await step(150); await wait(M.length - k > 14 ? 210 : 380); if (gone) return; } return fim(); }
    await step(230); await wait(300); turn();
  }
  function fim() {
    const p = avg(), old = S.lend[L.id] ?? -1, rec = p > old, st = ST(p); if (rec) S.lend[L.id] = p; touchDay(); save(); if (Object.values(S.lend).filter(x => x >= 40).length >= 5) ach('lend5'); if (new Chess(F.at(-1)).isCheckmate()) board.topple(board.marks.check); play(st[0] ? 'win' : 'draw'); Native.haptic('win'); const nx = LENDAS[idx + 1];
    setTimeout(() => { if (gone) return; const s = sheet(`<div class="res ${st[0] ? 'win' : ''}"><h2>${p}%</h2><p class="mut">${exact} de ${tot} lances iguais a ${esc(hero(L))}${old >= 0 && !rec ? ` · Melhor: ${old}%` : ''}</p><div class="big">${stars(st)}</div><p>${L.f}</p><div class="row"><button class="btn ghost" data-a="r">Repetir</button><button class="btn" data-a="${nx ? 'n' : 'x'}">${nx ? 'Seguinte' : 'Fechar'}</button></div><button class="lnk" data-a="x">Sair</button></div>`, { lock: true }); act(s, { r: () => { closeSheet(true); swapTo('lenda', { i: idx }); }, n: () => { closeSheet(true); swapTo('lenda', { i: idx + 1 }); }, x: () => { closeSheet(true); back(); } }); }, 900);
  }
  function intro() {
    const s = sheet(`<h2>${L.t}</h2><p class="mut">${esc(L.w)} contra ${esc(L.b)}. ${L.onde}.</p><p style="margin-top:12px">${L.i}</p><p style="margin:10px 0 18px">Jogas com as ${L.h === 'w' ? 'brancas' : 'pretas'}, no lugar de ${esc(hero(L))}. São ${tot} lances para adivinhar.</p><button class="wood big" data-a="go"><span><b>Começar</b></span>${ic('next')}</button>`, { close: () => opening() }); act(s, { go: () => closeSheet() });
  }
  let started = false; async function opening() { if (started || gone) return; started = true; k = Math.max(0, L.de - 8); T.textContent = k ? 'A chegar ao momento' : 'A abertura'; X.textContent = `${esc(L.w)} contra ${esc(L.b)}, ${L.onde}.`; board.sync(F[k], { last: k ? [V[k - 1].from, V[k - 1].to] : null, dur: 160 }); bootEngines(); await wait(350); while (k < L.de) { if (gone) return; await step(150); await wait(260); } turn(); }
  act(root, { back, nx: next, hint: () => { if (lock) return; hinted++; const m = V[k]; board.mark('hint', [m.from]); X.textContent = `${hero(L)} mexeu ${PT[m.piece][1]} ${PT[m.piece][0]}.`; }, show: async () => { if (lock) return; lock = true; const at = k; buttons(false); $('[data-a=nx]', root).hidden = true; board.marks.hint = null; await step(260); if (!gone) verdict(at, 0, ptSan(M[at]), ''); } });
  return { el: root, show: () => { board.sync(F[Math.max(0, L.de - 8)], { dur: 0 }); buttons(true); $('.bar', root).querySelectorAll('button').forEach(b => { b.hidden = true; }); intro(); }, hide: () => { gone = true; tok.cancel = true; tok.stop?.(); } };
});
