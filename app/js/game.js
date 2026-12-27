// Ecrã de jogo: campanha, jogo livre, dois jogadores e treino de finais.
import { Chess } from './vendor/chess.js'; import { S, save, touchDay } from './store.js'; import { Native } from './native.js'; import { play, estrondo, afinar } from './sound.js';
import { $, $$, el, ic, act, screen, go, swapTo, leaveTo, back, sheet, closeSheet, toast, ask, stars } from './ui.js';
import { OPP, RANKS, CAMP_ELO, oppIndex, ACH, ENDGAMES } from './data.js'; import { Board } from './board.js'; import { bot, ana, nets, bootEngines } from './engine.js';
import { think } from './brain.js'; import { toEval, finalEval, classify, explain, hintText, moveAcc, xray, passed, isThreat } from './coach.js'; import { ptSan, VAL, PT, oPeca, uci, mv, pct, esc } from './san.js'; import { openingName } from './openings.js'; import { say, greet, again } from './falas.js'; import { momCard, momHTML } from './momento.js'; import { temaDe, conferir } from './mundos.js'; import { Fx, EF, calmo, clima, vida } from './efeitos.js'; import { ganhos } from './colecao.js';

export const eloOf = c => c.elo ?? (OPP[c.opp]?.adaptive ? S.rating : OPP[c.opp]?.fixed ?? 1000);
export const TCS = [['Sem relógio', null], ['3+2', [180, 2]], ['5+3', [300, 3]], ['10+5', [600, 5]], ['15+10', [900, 10]], ['30+0', [1800, 0]]];
const fmt = s => { s = Math.max(0, s); return s < 20 ? s.toFixed(1).replace('.', ',') : `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`; };
export function campCfg(id, color) { const i = oppIndex(id); return { mode: 'camp', opp: id, elo: CAMP_ELO[S.camp.diff][i], color, tc: OPP[id].tc || null }; }

// Fim de partida dos modos com regras próprias (Expedição e Escada). Cada um regista aqui o seu ecrã de resultado.
export const onEnd = {};

screen('game', params => {
  const L = params.resume ? S.live : null, cfg = L ? L.cfg : params.cfg, o = OPP[cfg.opp], local = cfg.mode === 'local', end = cfg.mode === 'end', me = local ? 'w' : cfg.color, foe = me === 'w' ? 'b' : 'w';
  const elo = eloOf(cfg), g = new Chess(cfg.fen), start = g.fen(); (L?.moves || []).forEach(u => g.move(mv(u)));
  const clk = L?.clocks || (cfg.tc ? { w: cfg.tc[0], b: cfg.tc[0] } : null), helps = L?.helps || { undo: 0, hint: 0 };
  let over = false, view = null, tok = null, pre = null, evs = {}, hintLvl = 0, gone = false, lastSay = -9, seenOp = false, bubT = 0, tick = 0, tPrev = 0, busy = false; const jobs = {};
  const own = !!onEnd[cfg.mode], cap = cfg.helps || { undo: 3, hint: 3 }, limited = cfg.mode === 'camp' || own, left = k => cap[k] - helps[k];
  const root = el(`<section class="game ${local ? 'local' : ''} ${S.set.zen ? 'zen' : ''}">
    <div class="foe" ${o ? `style="--wall:var(--w-${cfg.opp})"` : ''}>${o ? `<div class="cena"><img src="assets/cenas/${cfg.opp}.webp" alt=""></div>` : ''}
      <div class="who"><h2>${local ? 'Pretas' : esc(o.name)}</h2><small>${local ? 'Jogador 2' : end ? 'Defesa perfeita' : cfg.opp === 'maquina' ? 'Sem limite' : elo + (cfg.tc ? '' : ' · ' + o.epithet)}</small><div class="tk" data-s="${foe}"></div></div>
      <div class="ck" data-c="${foe}"></div><div class="bub" hidden></div></div>
    <div class="evb" ${S.set.evalbar && !end ? '' : 'hidden'}><i></i><span></span></div>
    <div class="bw"><div class="b"></div><div class="prom" hidden></div><div class="xm" hidden><b>Xeque-mate</b></div></div>
    <div class="mee"><div class="who"><h2>${local ? 'Brancas' : esc(S.name || 'Tu')}</h2><small>${local ? 'Jogador 1' : end ? cfg.title : S.rating}</small><div class="tk" data-s="${me}"></div></div><div class="ck" data-c="${me}"></div></div>
    <div class="strip" aria-label="Lances"></div>
    <nav class="bar"><button data-a="menu">${ic('menu')}<span>Menu</span></button><button data-a="undo">${ic('undo')}<span>Voltar${limited ? ' <b></b>' : ''}</span></button>${local ? `<button data-a="flip">${ic('flip')}<span>Virar</span></button>` : `<button data-a="hint">${ic('hint')}<span>Dica${limited ? ' <b></b>' : ''}</span></button>`}<button data-a="new">${ic('flag')}<span>${local ? 'Terminar' : 'Desistir'}</span></button></nav></section>`);

  const myTurn = () => !over && view === null && (local || g.turn() === me);
  const board = new Board($('.b', root), {
    mine: sq => { const p = g.get(sq); if (!p || over || view !== null) return false; if (local) return p.color === g.turn(); return p.color === me; },
    targets: sq => myTurn() ? g.moves({ square: sq, verbose: true }).map(m => ({ to: m.to, capture: !!m.captured })) : preTargets(sq),
    move: (f, t, drag) => { if (myTurn()) return userMove(f, t, drag); if (!over && view === null) { pre = [f, t]; board.mark('pre', pre); Native.haptic('move'); } return false; },
    cancel: () => { if (pre) { pre = null; board.mark('pre', null); } }, tap: () => { if (view !== null) { goLive(); return true; } return !$('.prom', root).hidden && (hideProm(), true); },
  }, local || end ? undefined : temaDe(cfg.opp, me));
  // O mundo do adversário: ambiente no painel dele, reações e sons do material de cada um.
  const T = board.T, efF = EF[T['e' + (foe === 'w' ? 'w' : 'k')]], cena = $('.cena', root), fxF = cena && !S.set.zen ? new Fx(cena, { fps: 30 }) : null;
  function reage(k) { if (!fxF || calmo()) return; const im = $('img', cena), w = cena.offsetWidth, h = cena.offsetHeight, x = Math.min(w, h * 1.467) * .27, y = h * .5; if (k === 'doi') im.animate([{ translate: '0 0', filter: 'brightness(1)' }, { translate: '-7px 2px', filter: 'brightness(2.1) saturate(.4)', offset: .12 }, { translate: '6px -2px', offset: .3 }, { translate: '-4px 1px', offset: .5 }, { translate: '0 0', filter: 'brightness(1)' }], { duration: 420 }); else { im.animate([{ scale: 1 }, { scale: 1.07, filter: 'brightness(1.35)', offset: .22 }, { scale: 1, filter: 'brightness(1)' }], { duration: k === 'vence' ? 1100 : 620, easing: 'cubic-bezier(.2,.8,.3,1)' }); fxF.tam(); efF.p(fxF, x, y, Math.min(96, h * .34), k === 'vence' ? 2 : k === 'xeque' ? .8 : 1); } }

  board.setFlip(me === 'b');
  function preTargets(sq) { const p = g.fen().split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; try { const h = new Chess(); h.load(p.join(' '), { skipValidation: true }); return h.moves({ square: sq, verbose: true }).map(m => ({ to: m.to, capture: !!m.captured })); } catch { return []; } }

  /* ---------- lances ---------- */
  function userMove(from, to, drag, promo) {
    const c = g.moves({ square: from, verbose: true }).filter(m => m.to === to); if (!c.length) return false;
    if (c[0].promotion && !promo) { if (S.set.autoQueen) promo = 'q'; else { askProm(to, g.turn(), k => userMove(from, to, false, k)); return false; } }
    apply(from + to + (promo || ''), drag ? to : null, true); return true;
  }
  function askProm(sq, col, cb) { const p = $('.prom', root), [x, y] = board.xy(sq); p.hidden = false; p.style.left = x * 12.5 + '%'; p.style.cssText += y < 4 ? 'top:0;bottom:auto' : 'bottom:0;top:auto'; const order = y < 4 ? 'qnrb' : 'brnq'; p.innerHTML = [...order].map(k => `<button aria-label="${PT[k][0]}" data-k="${k}" style="background:${board.src(col + k)}"></button>`).join(''); p.onclick = e => { const k = e.target.dataset.k; if (k) { hideProm(); cb(k); } }; Native.haptic('move'); }
  const hideProm = () => { $('.prom', root).hidden = true; };
  function apply(u, noAnim, mine) {
    const side = g.turn(), m = g.move(mv(u)); hintLvl = 0; board.arrows([]); board.marks.hint = null; hideProm();
    if (clk && g.history().length > 1) clk[side] += cfg.tc[1];
    board.marks.check = g.inCheck() ? g.findPiece({ type: 'k', color: g.turn() })[0] : null;
    board.sync(g.fen(), { last: [m.from, m.to], noAnim, burst: !!m.captured, dur: S.set.zen ? 150 : 200 });
    const snd = m.captured ? 'capture' : m.isKingsideCastle() || m.isQueensideCastle() ? 'castle' : 'move', hit = noAnim ? 0 : 150;
    const xq = g.isCheck() && !g.isCheckmate(), rei = xq && board.marks.check;
    setTimeout(() => { if (!root.isConnected) return; play(snd, 1, board.som(side)); Native.haptic(m.captured ? 'capture' : 'move'); if (xq) { play('check', .8); Native.haptic('check'); board.xeque(rei, side); } if (m.promotion) { play('promo'); board.coroa(m.to, side); } if (!local && !end) { if (side === foe) m.captured ? reage('come') : xq && reage('xeque'); else if (m.captured) reage('doi'); } }, hit);
    if (m.isEnPassant() && (mine || local)) ach('ep');
    draw(); persist(); track(g.history().length); if (g.isGameOver() || g.isDraw()) return finish();
    if (!local) mine ? reply(m) : afterBot(m);
  }
  async function reply(m) {
    const n = g.history().length; busy = true;
    // O treinador espreita antes de o adversário responder.
    if (S.set.coach && !end && (!limited || left('undo') > 0)) {
      const [a, b] = await Promise.all([track(n - 1), track(n)]); if (gone || over || g.history().length !== n) return;
      if (a && b) { const p = x => me === 'w' ? x.w : 1 - x.w, loss = p(a) - p(b); if (loss > .22 && p(a) > .12) { const ok = await warn(m, a, b); if (gone || over || g.history().length !== n) return; if (ok) { undo(true); return; } } }
    }
    botMove();
  }
  function warn(m, a, b) { return new Promise(r => { let v = false; Native.haptic('bad'); const s = sheet(`<div class="cw">${ic('eye')}<div><h2>Tens a certeza de ${ptSan(m.san)}?</h2><p>${esc(explain(m.before, uci(m), { ...a, best: null }, b).trim() || 'Este lance piora bastante a tua posição.')}</p></div></div><div class="row"><button class="btn ghost" data-k>Manter</button><button class="btn" data-u>Voltar atrás${limited ? ` (${left('undo')})` : ''}</button></div>`, { cls: 'low', close: () => r(v) }); $('[data-k]', s).onclick = () => closeSheet(); $('[data-u]', s).onclick = () => { v = true; closeSheet(); }; }); }
  async function botMove() {
    busy = true; const t = tok = {}, n = g.history().length, t0 = performance.now(); root.classList.add('thinking');
    await bootEngines(); const persona = end ? { elo: 3200, maxDepth: 16, ms: 500 } : cfg.opp === 'maquina' ? { elo: 3200, maxDepth: 18, ms: clk ? Math.min(1200, clk[foe] * 25) : 1200 } : { elo, style: o.style };
    const copy = new Chess(cfg.fen); g.history({ verbose: true }).forEach(m => copy.move(m.san)); let r; try { r = await think(copy, persona, nets, bot); } catch (e) { console.error(e); }
    if (t.cancel || gone || over || g.history().length !== n) return; if (!r) { const l = g.moves({ verbose: true }); r = { uci: uci(l[Math.random() * l.length | 0]) }; }
    const spd = end ? .4 : o.think, legal = g.moves().length; let d = r.book || r.forced ? 380 + Math.random() * 350 : (450 + Math.random() * 900 + Math.min(700, legal * 14)) * spd; if (clk) d = Math.min(d * (cfg.tc[0] <= 300 ? .9 : 1.3), clk[foe] * 1000 / 28); if (n < 2) d = Math.max(d, 500);
    await new Promise(z => setTimeout(z, Math.max(0, d - (performance.now() - t0)))); if (t.cancel || gone || over || g.history().length !== n) return;
    root.classList.remove('thinking'); busy = false; apply(r.uci, null, false); if (cfg.spy) threat(true);
  }
  // Mostra a vermelho o que o adversário faria se lhe tocasse jogar outra vez.
  async function threat(quiet) {
    if (over || view !== null || g.turn() !== me) return; const n = g.history().length, f = passed(g.fen()), none = () => quiet || toast('Não vejo nenhuma ameaça imediata.'); if (!f) return quiet || toast(g.inCheck() ? 'Estás em xeque. Trata disso primeiro.' : 'Não vejo nenhuma ameaça imediata.');
    const now = await track(n), l = await ana.analyse(f, { depth: 11, nodes: 70000 }); if (!now || !l || gone || over || view !== null || g.history().length !== n || hintLvl) return; if (!isThreat(f, l[0], now)) return none(); board.arrows([[l[0].uci.slice(0, 2), l[0].uci.slice(2, 4), 'brick']]);
  }
  function afterBot(m) {
    busy = false; if (g.isCheck()) talk('check', .6); else if (m.captured && VAL[m.captured] >= 3) talk('capture', .55); else if (!repeats()) judge(g.history().length - 1);
    if (pre) { const [f, t] = pre; pre = null; board.marks.pre = null; const c = g.moves({ square: f, verbose: true }).find(x => x.to === t); if (c) setTimeout(() => { if (myTurn()) userMove(f, t, false, c.promotion ? 'q' : undefined); }, 60); else board.render(); }
  }
  // Se voltaste à mesma abertura da última vez, ele repara (uma vez por partida).
  function repeats() { const n = g.history().length; if (seenOp || cfg.fen || end || n < 6 || n > 12) return false; const t = again(cfg.opp, me, openingName(g)); if (!t) return false; seenOp = true; talk('abertura', 1, t); return true; }
  async function judge(n) { if (end) return; const [a, b] = await Promise.all([track(n - 1), track(n)]); if (!a || !b || gone || over) return; const p = x => me === 'w' ? x.w : 1 - x.w, loss = p(a) - p(b), m = g.history({ verbose: true })[n - 1]; if (!m) return; if (loss > .2) talk('blunder', .7); else if (loss < .02 && a.gap > .15) talk('good', .75); else if (m.captured && VAL[m.captured] >= 3) talk('hurt', .5); }
  function talk(k, p = 1, txt) { if (!o || end || !S.set.talk || S.set.zen || Math.random() > p) return; const n = g.history().length; if (k in { check: 1, capture: 1, hurt: 1, blunder: 1, good: 1 } && n - lastSay < 5) return; lastSay = n; const b = $('.bub', root); b.textContent = txt || (k === 'intro' ? greet(cfg.opp) : say(cfg.opp, k)); b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); clearTimeout(bubT); bubT = setTimeout(() => { b.hidden = true; }, k === 'intro' || txt ? 5200 : 3800); }

  /* ---------- análise contínua ---------- */
  const fens = () => [start, ...g.history({ verbose: true }).map(m => m.after)];
  function track(n) {
    if (local) return Promise.resolve(null); const f = fens()[n]; if (!f) return Promise.resolve(null); if (evs[n]?.fen === f) return Promise.resolve(evs[n]); if (jobs[n]?.fen === f) return jobs[n].p;
    const h = new Chess(f); if (h.isGameOver()) { evs[n] = { ...finalEval(h), fen: f }; return Promise.resolve(evs[n]); }
    const p = bootEngines().then(() => ana.analyse(f, { depth: 13, nodes: 160000, multipv: 2 })).then(l => { if (!l) return null; const e = evs[n] = { ...toEval(l, h.turn()), fen: f }; if (n === g.history().length) evbar(e); return e; }).catch(() => null); jobs[n] = { fen: f, p }; return p;
  }
  function evbar(e) { const b = $('.evb', root); if (b.hidden || !e) return; $('i', b).style.transform = `scaleX(${me === 'w' ? e.w : 1 - e.w})`; }

  /* ---------- desenho ---------- */
  function draw() {
    const hv = g.history({ verbose: true }), took = { w: [], b: [] }; for (const m of hv) if (m.captured) took[m.color].push(m.captured); const sum = c => g.board().flat().reduce((s, p) => s + (p && p.color === c ? VAL[p.type] : 0), 0), df = sum('w') - sum('b');
    for (const t of $$('.tk', root)) { const c = t.dataset.s, a = took[c].sort((x, y) => VAL[y] - VAL[x] || (x < y ? -1 : 1)), d = c === 'w' ? df : -df; t.innerHTML = a.map((k, i) => `<i class="${a[i - 1] === k ? 's' : ''}" style="background:${board.src((c === 'w' ? 'b' : 'w') + k)}"></i>`).join('') + (d > 0 ? `<em>+${d}</em>` : ''); }
    const st = $('.strip', root), hs = g.history(); st.innerHTML = hs.map((s, i) => (i % 2 === 0 ? `<u>${i / 2 + 1}.</u>` : '') + `<button data-a="ply" data-v="${i + 1}" class="${(view ?? hs.length) === i + 1 ? 'on' : ''}">${ptSan(s)}</button>`).join('') || `<span>${end ? esc(cfg.tip) : 'As brancas começam. ' + (local ? '' : me === 'w' ? 'És tu.' : '')}</span>`; if (view === null) st.scrollLeft = 1e6;
    for (const c of $$('.ck', root)) { c.hidden = !clk; c.classList.toggle('on', c.dataset.c === g.turn() && !over); } clocks();
    root.classList.toggle('mine', myTurn()); if (limited) { $('[data-a=undo] b', root).textContent = left('undo'); $('[data-a=hint] b', root).textContent = left('hint'); }
  }
  function clocks() { if (clk) for (const c of $$('.ck', root)) { const v = clk[c.dataset.c]; c.textContent = fmt(v); c.classList.toggle('low', v < 20); } }
  function loop() { const now = performance.now(), dt = (now - tPrev) / 1000; tPrev = now; if (!clk || over || document.hidden || g.history().length < 2) return; if ($('#over .shw')) { return; } const c = g.turn(), was = clk[c]; clk[c] -= Math.min(dt, 1); if ((local || c === me) && clk[c] < 10 && Math.floor(was) !== Math.floor(clk[c])) { play('tick'); Native.haptic('select'); } clocks(); if (clk[c] <= 0) { clk[c] = 0; const op = c === 'w' ? 'b' : 'w', only = g.board().flat().filter(p => p && p.color === op).every(p => p.type === 'k'); finish(only ? { r: .5, why: 'Tempo esgotado, sem material para mate' } : { r: c === 'w' ? 0 : 1, why: 'Tempo esgotado' }); } }
  function persist() { if (over || end) return; S.live = { cfg, moves: g.history({ verbose: true }).map(uci), clocks: clk && { ...clk }, helps, t: Date.now() }; save(); }
  function goto_(n) { const f = fens(); if (n >= f.length - 1) return goLive(); view = Math.max(0, n); const m = g.history({ verbose: true })[view - 1]; board.locked = false; board.marks.check = null; board.sync(f[view], { last: m ? [m.from, m.to] : null, dur: 120 }); draw(); root.classList.add('past'); }
  function goLive() { view = null; root.classList.remove('past'); const m = g.history({ verbose: true }).at(-1); board.marks.check = g.inCheck() ? g.findPiece({ type: 'k', color: g.turn() })[0] : null; board.sync(g.fen(), { last: m ? [m.from, m.to] : null, dur: 120 }); draw(); }
  function undo(fromCoach) {
    if (over || !g.history().length) return; if (view !== null) return goLive(); if (limited && left('undo') <= 0) return toast('Já gastaste os regressos desta partida.');
    if (!local && !g.history({ verbose: true }).some(m => m.color === me)) return; if (tok) tok.cancel = true; bot?.stop(); root.classList.remove('thinking'); busy = false; pre = null; board.marks.pre = null;
    if (local) g.undo(); else { do g.undo(); while (g.turn() !== me && g.history().length); if (g.turn() !== me) return botMove(); helps.undo++; }
    board.arrows([]); board.marks.hint = null; goLive(); play('lift'); persist(); if (!fromCoach) hintLvl = 0;
  }
  async function hint() {
    if (!myTurn()) return; if (limited && left('hint') <= 0 && !hintLvl) return toast('Já gastaste as dicas desta partida.'); const n = g.history().length; const e = await track(n); if (!e?.best || g.history().length !== n) return;
    if (!hintLvl) { hintLvl = 1; helps.hint++; toast(hintText(g.fen(), e), { ms: 5000, label: 'Mostrar', act: hint }); board.mark('hint', [e.best.slice(0, 2)]); } else { board.mark('hint', null); board.arrows([[e.best.slice(0, 2), e.best.slice(2, 4)]]); } draw(); persist();
  }

  /* ---------- fim ---------- */
  const ach = id => { if (S.ach[id]) return; S.ach[id] = Date.now(); save(); const a = ACH.find(x => x[0] === id); setTimeout(() => { toast(`<b>${a[1]}</b> ${a[2]}`, { cls: 'gold', ms: 4200 }); play('star'); }, 900); };
  async function finish(f) {
    if (over) return; over = true; if (tok) tok.cancel = true; root.classList.remove('thinking'); S.live = null; board.locked = true; closeSheet(true);
    if (!f) f = g.isCheckmate() ? { r: g.turn() === 'w' ? 0 : 1, why: 'Xeque-mate', mate: true } : { r: .5, why: g.isStalemate() ? 'Rei afogado' : g.isInsufficientMaterial() ? 'Material insuficiente' : g.isThreefoldRepetition() ? 'Tripla repetição' : 'Regra dos 50 lances' };
    draw(); const score = local ? null : me === 'w' ? f.r : 1 - f.r; if (f.mate) { const rk = board.marks.check, v = f.r === 1 ? 'w' : 'b'; board.topple(rk); root.classList.add('mated'); Native.haptic('win'); if (rk) setTimeout(() => { if (!root.isConnected) return; board.mate(rk, v); if (!calmo()) estrondo(EF[board.ef(v)].som, .8); if (!local && !end) reage(v === foe ? 'vence' : 'doi'); }, 210); setTimeout(() => { $('.xm', root).hidden = false; }, 700); }
    setTimeout(() => { play(local ? 'win' : score === 1 ? 'win' : score === .5 ? 'draw' : 'lose'); if (!local) talk(score === 1 ? 'lose' : score === .5 ? 'draw' : 'win'); }, f.mate ? 500 : 100); Native.awake(false); save();
    if (end) return setTimeout(() => endDone(f, score), f.mate ? 2300 : 500);
    const hv = g.history({ verbose: true }), rec = { id: Date.now().toString(36), t: Date.now(), mode: cfg.mode, opp: cfg.opp, elo: local ? 0 : elo, color: me, r: f.r, why: f.why, m: hv.map(uci).join(' '), fen: cfg.fen, tc: cfg.tc };
    if (hv.length < 2 && !g.isGameOver()) { return leave(); } S.games.unshift(rec); S.games.length = Math.min(S.games.length, 200); touchDay();
    let d = 0; const helped = helps.undo + helps.hint > 0, r = facts(f, hv, score);
    if (!local) { if (!own) S.wins = score === 1 ? S.wins + 1 : 0; if (!helped && cfg.opp !== 'maquina' && !own) { const ex = 1 / (1 + 10 ** ((elo - S.rating) / 400)); d = Math.round((S.rated < 15 ? 48 : S.rated < 40 ? 28 : 18) * (score - ex)); S.rating = Math.max(100, S.rating + d); S.rated++; S.ratingHist.push([Date.now(), S.rating]); if (S.ratingHist.length > 400) S.ratingHist.shift(); } rec.d = d; }
    let star = null; const nv = []; const cam = cfg.mode === 'camp' && score === 1; const special = cfg.mode === 'camp' ? RANKS.flatMap(x => x.opp).find(x => x[0] === cfg.opp)[1] : null;
    if (cam) { star = [1, helped ? 0 : 1, special.needAcc ? null : special.f(r) ? 1 : 0]; }
    save(); setTimeout(() => { if (gone) return; if (own) return onEnd[cfg.mode]({ score, f, cfg, fen: g.fen(), promoted: r.promoted, moves: r.fullMoves, rec, evs, accP, leave }); result(); }, f.mate ? calmo() ? 1700 : 2600 : 700);
    // Precisão: completa as avaliações que faltem.
    const accP = local ? Promise.resolve(null) : (async () => { for (let i = 0; i <= hv.length; i++) await track(i); const a = grade(hv); rec.acc = a.acc; rec.x = xray(hv, evs, me); rec.op = cfg.fen ? '' : openingName(g); save(); return a; })();
    function commit() { const old = S.camp.stars[cfg.opp] || [0, 0, 0]; S.camp.stars[cfg.opp] = old.map((v, i) => v || star[i] || 0); if (S.camp.stars.duque?.[0] || S.camp.stars.valerio?.[0]) ach('rank5'); if (S.camp.stars.rei?.[0]) ach('rank8'); if (Object.values(S.camp.stars).flat().filter(Boolean).length === 36) ach('stars36'); save(); }
    function result() {
      if (cam) commit(); const label = cam ? 'Continuar' : local ? 'Nova partida' : score === 1 ? 'Outra vez' : 'Desforra', again = () => { closeSheet(true); if (cam) return swapTo('camp', { from: cfg.opp }); swapTo('game', { cfg: { ...cfg, color: local ? 'w' : cfg.rnd ? cfg.color : cfg.mode === 'camp' ? cfg.color : foe } }); }; const T = local ? (f.r === 1 ? 'Ganham as brancas' : f.r === 0 ? 'Ganham as pretas' : 'Empate') : score === 1 ? 'Vitória' : score === .5 ? 'Empate' : 'Derrota';
      const s = sheet(`<div class="res ${local ? '' : score === 1 ? 'win' : score === 0 ? 'lose' : ''}"><h2>${T}</h2><p class="mut">${f.why}${local ? '' : ` · ${Math.ceil(hv.length / 2)} ${hv.length > 2 ? 'lances' : 'lance'}`}</p>
        ${cam ? `<div class="big">${stars(star)}</div><ul class="obj"><li class="on">Vence ${esc(o.name)}</li><li class="${star[1] ? 'on' : ''}">Sem voltar atrás nem dicas</li><li class="${star[2] ? 'on' : star[2] === null ? 'wait' : ''}">${special.t}</li></ul>` : ''}
        ${local ? '' : `<div class="duo"><div><b class="ac">…</b><span>A tua precisão</span></div><div><b class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${helped ? '—' : (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d)}</b><span>${helped ? 'Com ajuda, não conta para o rating' : 'Rating: ' + S.rating}</span></div></div>`}
        <div class="unl"></div>${local ? '' : momHTML}<div class="row"><button class="btn ghost" data-a="rev">${ic('chart')} Rever</button><button class="btn" data-a="again">${label}</button></div><button class="lnk" data-a="leave">Sair</button></div>`, { lock: true, cls: 'resw' });
      const premios = () => { const q = conferir(); if (!q.length) return; nv.push(...q); save(); $('.unl', s).innerHTML = ganhos(nv); }; premios();
      if (cam) $$('.big svg', s).forEach((x, i) => { if (star[i]) setTimeout(() => { x.classList.add('pop'); play('star'); Native.haptic('move'); }, 350 + i * 260); });
      act(s, { rev: () => { closeSheet(true); swapTo('review', { game: rec, evs }); }, leave, again }); if (!local) momCard(s, rec, evs, accP, { label, next: again, leave });
      accP.then(a => { if (!a) return; r.acc = a.acc; const q = $('.ac', s); if (q) q.textContent = a.acc + '%'; if (cam && star[2] === null) { star[2] = special.f(r) ? 1 : 0; commit(); const li = $('.obj .wait', s); if (li) { li.className = star[2] ? 'on' : ''; if (star[2]) { const x = $$('.big svg', s)[2]; x.classList.add('on', 'pop'); play('star'); } } } trophies(a); premios(); save(); });
    }
    function trophies(a) { if (score !== 1) { if (cfg.opp === 'maquina' && hv.length >= 80) ach('machine'); return; } ach('first'); if (f.mate && r.fullMoves <= 20) ach('mate20'); if (r.promoted) ach('promo'); if (r.under) ach('under'); if (a.acc >= 90 && r.fullMoves >= 20) ach('acc90'); if (!a.bl && r.fullMoves >= 20) ach('clean'); if (a.low < .1) ach('comeback'); if (elo >= S.rating - d + 200) ach('giant'); if (S.wins >= 5) ach('streak5'); if (S.days.streak >= 7) ach('daily7'); }
    accP.then(a => { if (a && score !== 1 && !own) trophies(a); });
  }
  function facts(f, hv, score) { const r = { mate: !!f.mate && score === 1, fullMoves: Math.ceil(hv.length / 2), took: { p: 0, n: 0, b: 0, r: 0, q: 0 }, lost: { p: 0, n: 0, b: 0, r: 0, q: 0 }, checksTaken: 0, castledAt: 0, promoted: false, under: false, clock: clk ? clk[me] : null }; hv.forEach((m, i) => { const mine = m.color === me; if (m.captured) (mine ? r.took : r.lost)[m.captured]++; if (!mine && /[+#]/.test(m.san)) r.checksTaken++; if (mine && m.san.startsWith('O-O')) r.castledAt = Math.floor(i / 2) + 1; if (mine && m.promotion) { r.promoted = true; if (m.promotion !== 'q') r.under = true; } }); r.queenAlive = r.lost.q === 0; return r; }
  function grade(hv) { let s = 0, n = 0, bl = 0, low = 1; const add = []; hv.forEach((m, i) => { const a = evs[i], b = evs[i + 1]; if (m.color !== me || !a || !b) return; const p = x => me === 'w' ? x.w : 1 - x.w, loss = Math.max(0, p(a) - p(b)); s += moveAcc(loss); n++; low = Math.min(low, p(a)); if (loss >= .18) bl++; if (loss >= .14 && a.gap > .1 && a.best && p(a) > .15) add.push({ id: Date.now().toString(36) + i, fen: m.before, best: a.best, pv: a.pv.slice(0, 5), played: uci(m), opp: cfg.opp, t: Date.now(), ok: 0, box: 0, due: 0 }); }); S.mistakes = [...add.slice(0, 5), ...S.mistakes].slice(0, 120); return { acc: n ? Math.round(s / n) : 100, bl, low }; }
  function endDone(f, score) { const win = cfg.goal === 'win' ? score === 1 : score >= .5; if (win) { S.end[cfg.id] = true; save(); play('win'); } const i = ENDGAMES.findIndex(e => e[0] === cfg.id), nx = ENDGAMES[i + 1]; const s = sheet(`<div class="res ${win ? 'win' : 'lose'}"><h2>${win ? 'Objetivo cumprido' : 'Ainda não'}</h2><p class="mut">${f.why}. ${win ? '' : esc(cfg.tip)}</p><div class="row"><button class="btn ghost" data-a="r">Repetir</button>${win && nx ? '<button class="btn" data-a="n">Final seguinte</button>' : '<button class="btn" data-a="x">Sair</button>'}</div></div>`, { lock: true }); act(s, { r: () => { closeSheet(true); swapTo('game', { cfg }); }, n: () => { closeSheet(true); swapTo('game', { cfg: endCfg(nx) }); }, x: () => { closeSheet(true); back(); } }); }
  function leave() { closeSheet(true); cfg.mode === 'camp' ? swapTo('camp', {}) : own ? leaveTo(cfg.mode) : back(); }

  act(root, {
    ply: v => goto_(+v), undo: () => undo(), hint, flip: () => { board.setFlip(!board.flip); }, menu,
    new: async () => { if (over) return leave(); if (!end && g.history().length < 2) { over = true; if (tok) tok.cancel = true; S.live = null; Native.awake(false); save(); return leave(); } if (local) return (await ask('Terminar esta partida?', 'A partida fica guardada no histórico como empate.', 'Terminar')) && finish({ r: .5, why: 'Terminada por acordo' }); if (await ask('Desistir desta partida?', cfg.mode === 'camp' || cfg.mode === 'escada' ? 'Podes tentar outra vez quando quiseres.' : cfg.mode === 'expedicao' ? 'Conta como batalha perdida.' : 'Conta como derrota.', 'Desistir', 'Continuar a jogar')) finish({ r: me === 'w' ? 0 : 1, why: 'Desistência' }); },
  });
  function menu() {
    const n = g.history().length, op = openingName(g); const s = sheet(`<h2>${local ? 'Dois jogadores' : end ? cfg.title : esc(o.name)}</h2>${op ? `<p class="mut">${esc(op)}</p>` : ''}<div class="lst">
      <button data-a="sv">${ic('home')}Guardar e sair</button><button data-a="fl">${ic('flip')}Virar o tabuleiro</button>${local ? `<button data-a="ff">${ic('two')}${root.classList.contains('ff') ? 'Lado a lado' : 'Frente a frente'}</button>` : end ? '' : `${limited ? '' : `<button data-a="am">${ic('bolt')}Mostrar a ameaça dele</button>`}<button data-a="dr">${ic('half')}Propor empate</button><button data-a="ev">${ic('chart')}${S.set.evalbar ? 'Esconder' : 'Mostrar'} barra de vantagem</button><button data-a="co">${ic('eye')}${S.set.coach ? 'Desligar' : 'Ligar'} aviso de erros graves</button>`}<button data-a="pg">${ic('share')}Partilhar PGN</button></div>`);
    act(s, { sv: () => { closeSheet(true); persist(); if (tok) tok.cancel = true; gone = true; leave(); }, am: () => { closeSheet(); if (g.turn() !== me || view !== null) return toast('Pede na tua vez de jogar.'); helps.hint++; threat(); }, fl: () => { closeSheet(); board.setFlip(!board.flip); }, ff: () => { closeSheet(); root.classList.toggle('ff'); }, co: () => { S.set.coach = !S.set.coach; save(); closeSheet(); toast(S.set.coach ? 'Aviso-te antes de um erro grave.' : 'Aviso desligado.'); }, ev: () => { S.set.evalbar = !S.set.evalbar; save(); $('.evb', root).hidden = !S.set.evalbar; closeSheet(); evbar(evs[n]); },
      dr: async () => { closeSheet(); if (g.turn() !== me) return toast('Propõe o empate na tua vez.'); const e = await track(n); const p = e ? (me === 'w' ? 1 - e.w : e.w) : .5; if (n >= 20 && (p < .4 || (p < .56 && n > 50))) finish({ r: .5, why: 'Empate por acordo' }); else { lastSay = -9; toast(`${esc(o.name)} recusa o empate.`); } }, pg: () => { closeSheet(); Native.share('Partida de xadrez', pgn({ m: g.history({ verbose: true }).map(uci).join(' '), fen: cfg.fen, color: me, opp: cfg.opp, elo, r: over ? 1 : null, t: Date.now(), mode: cfg.mode })); } });
  }
  return { el: root, back: () => over ? leave() : menu(), hide: () => { fxF?.desliga(); if (!over && !gone) persist(); gone = true; if (tok) tok.cancel = true; bot?.stop(); clearInterval(tick); Native.awake(false); save(true); },
    show: () => { bootEngines(); const hv = g.history({ verbose: true }), m = hv.at(-1); board.marks.check = g.inCheck() ? g.findPiece({ type: 'k', color: g.turn() })[0] : null; board.sync(g.fen(), { dur: 0, last: m ? [m.from, m.to] : null }); draw(); tPrev = performance.now(); tick = setInterval(loop, 100); Native.awake(true); track(g.history().length); board.prepara(); if (o) new Image().src = `assets/cenas/${cfg.opp}.webp`; setTimeout(() => afinar([board.som('w'), board.som('b')], [EF[T.ew].som, EF[T.ek].som]), 60); if (fxF) { clima(fxF, T['e' + (foe === 'w' ? 'w' : 'k')]); vida(fxF, cfg.opp); }
      if (!L) { const cine = !local && !end && !S.set.zen && !calmo() && S.set.mundo, vez = () => { if (!root.isConnected) return; for (const k in board.pcs) board.pcs[k].el.style.opacity = ''; board.entra(); play('castle', .7, board.som(me)); if (!local && !end) setTimeout(() => talk('intro'), 700); if (!local && g.turn() !== me && !g.isGameOver()) setTimeout(botMove, 1300); }; if (cine) { for (const k in board.pcs) board.pcs[k].el.style.opacity = 0; abre(vez); } else vez(); } else if (!local && g.turn() !== me && !g.isGameOver()) setTimeout(botMove, 200); } };
  // Apresentação: a cena do adversário enche o ecrã e encolhe até ao lugar dele. Um toque salta-a.
  function abre(depois) {
    const h = $('.foe', root).offsetHeight, H = root.offsetHeight, a = el(`<div class="abre" style="--wall:var(--w-${cfg.opp})"><img src="assets/cenas/${cfg.opp}.webp" alt=""><div><h2>${esc(o.name)}</h2><p>${o.epithet}</p></div></div>`), im = $('img', a), tx = $('div', a); root.append(a); const T1 = 1250, T2 = 430;
    im.animate([{ scale: 1.16 }, { scale: 1.02 }], { duration: T1 + T2, easing: 'cubic-bezier(.1,.7,.2,1)', fill: 'both' }); tx.animate([{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0', offset: .22, easing: 'linear' }, { opacity: 1, translate: '0 0', offset: .84 }, { opacity: 0, translate: '0 -10px' }], { duration: T1, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
    const f = new Fx(a); f.tam(); clima(f, T['e' + (foe === 'w' ? 'w' : 'k')]); setTimeout(() => { if (a.isConnected) { efF.p(f, a.offsetWidth / 2, H * .5, 96, 1.5); estrondo(efF.som, .4); } }, 240);
    const x = a.animate([{ clipPath: 'inset(0 0 0 0)', opacity: 1 }, { clipPath: `inset(0 0 ${H - h}px 0)`, opacity: 1, offset: .8 }, { clipPath: `inset(0 0 ${H - h}px 0)`, opacity: 0 }], { duration: T2, delay: T1, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' }); let ja = false; const vai = () => { if (!ja) { ja = true; depois(); } }; setTimeout(vai, T1 + 120); x.onfinish = () => { a.remove(); f.desliga(); vai(); }; a.onpointerdown = () => { if (x.currentTime < T1) { x.currentTime = T1; vai(); } a.style.pointerEvents = 'none'; };
  }
});
export const endCfg = e => ({ mode: 'end', id: e[0], title: e[1], fen: e[2], goal: e[3], tip: e[4], opp: 'maquina', color: e[2].split(' ')[1], tc: null });
export function pgn(rec) { const g = new Chess(rec.fen); rec.m.split(' ').filter(Boolean).forEach(u => g.move(mv(u))); const d = new Date(rec.t), who = OPP[rec.opp]?.name || 'Jogador 2', res = rec.r === null || rec.r === undefined ? '*' : rec.r === 1 ? '1-0' : rec.r === 0 ? '0-1' : '1/2-1/2'; const w = rec.color === 'w'; for (const [k, v] of [['Event', 'Magna'], ['Site', 'Android'], ['Date', d.toISOString().slice(0, 10).replaceAll('-', '.')], ['White', w ? S.name || 'Eu' : who], ['Black', w ? who : S.name || 'Eu'], ['Result', res]]) g.setHeader(k, v); return g.pgn({ maxWidth: 80 }); }
