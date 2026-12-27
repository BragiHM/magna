// Início, novo jogo, campanha, perfil e definições.
import { S, save, importState, today, due } from './store.js'; import { Native } from './native.js'; import { play } from './sound.js';
import { $, $$, el, ic, act, screen, go, swapTo, back, sheet, closeSheet, toast, ask, stars, head } from './ui.js';
import { OPP, RANKS, CAMP_ELO, DIFF, oppIndex, BOARDS, PIECES, FREE, ACH } from './data.js'; import { campCfg, TCS, eloOf, pgn } from './game.js'; import { esc, pct } from './san.js'; import { params as strength } from './brain.js'; import { Board } from './board.js'; import { STAGES } from './exercito.js'; import { LENDAS } from './lendas-dados.js'; import { tracks, refresh } from './musica.js';

const img = (id, c = '') => `<img class="${c}" src="assets/opp/${id}.webp" alt="" loading="lazy">`;
const won = id => !!S.camp.stars[id]?.[0], order = RANKS.flatMap(r => r.opp.map(o => o[0]));
const trialOk = r => !!S.camp.trials[r.n];
export const rankOpen = i => i === 0 || RANKS[i - 1].opp.every(o => won(o[0]));
export const oppOpen = id => { const i = RANKS.findIndex(r => r.opp.some(o => o[0] === id)), k = RANKS[i].opp.findIndex(o => o[0] === id); return rankOpen(i) && (k === 0 || (won(RANKS[i].opp[0][0]) && trialOk(RANKS[i]))); };
const nextUp = () => order.find(id => !won(id)), curRank = () => { const i = RANKS.findIndex(r => !r.opp.every(o => won(o[0]))); return i < 0 ? 8 : RANKS[i].n - 1; };
export const unlocked = (k, id) => S.set.unlockAll || FREE[k].includes(id) || RANKS.some(r => r.unlock[0] === k && r.unlock[1] === id && won(r.opp[1][0]));
const start = async cfg => { if (S.live && !(await ask('Tens uma partida a meio', 'Se começares outra, a atual perde-se.', 'Começar nova'))) return; S.live = null; closeSheet(true); go('game', { cfg }); };

/* ---------- início ---------- */
const played = () => S.games.some(g => g.mode !== 'local' && today(new Date(g.t)) === today()), trained = () => S.dia.d === today() && (S.dia.done || S.dia.i >= S.dia.q.length);
// O que fazer agora: acabar a partida a meio, treinar, jogar uma partida a sério e, com o dia feito, um extra. Devolve o cartão "Hoje".
function todayCard() {
  const L = S.live, nx = nextUp(), R = S.run, tr = trained(), pl = played(), lnd = LENDAS.find(l => !(S.lend[l.id] >= 40));
  if (L) { const loc = L.cfg.mode === 'local', o = OPP[L.cfg.opp]; return { a: 'resume', k: L.cfg.mode === 'expedicao' ? 'Expedição a meio' : 'Partida a meio', t: loc ? 'Dois jogadores' : o.name, d: `${Math.floor(L.moves.length / 2) + 1}.º lance`, b: 'Continuar', opp: loc ? null : L.cfg.opp }; }
  if (!tr) { const n = S.dia.d === today() ? S.dia.q.length - S.dia.i : 6, m = due().length; return { a: 'dia', k: 'Hoje', t: 'Treino do dia', d: n < 6 ? `Faltam ${n} ${n === 1 ? 'posição' : 'posições'}` : m ? `6 posições, com ${m === 1 ? 'um erro teu' : `${Math.min(m, 3)} erros teus`}` : '6 posições ao teu nível', b: S.dia.d === today() && S.dia.i ? 'Continuar' : 'Treinar', fen: true }; }
  const game = R ? { a: 'exp', t: OPP[STAGES[R.n][0]].name, d: `Expedição, ${R.n + 1}.ª batalha`, b: R.picks ? 'Escolher carta' : 'Combater', opp: STAGES[R.n][0] } : nx ? { a: 'duel', v: nx, t: OPP[nx].name, d: oppOpen(nx) ? `Campanha, ${curRank()}.ª fila` : 'Falta a prova desta fila', b: oppOpen(nx) ? 'Desafiar' : 'Ver campanha', opp: nx } : { a: 'exp', t: 'Expedição', d: S.runs.best ? `Melhor marca: ${S.runs.best} de 8` : 'Oito batalhas seguidas', b: 'Partir', opp: 'rei' };
  if (!pl) return { ...game, k: 'Hoje' }; if (lnd) return { a: 'lnd1', v: LENDAS.indexOf(lnd), k: 'Feito por hoje. Um extra?', t: lnd.t, d: 'Partida lendária', b: 'Jogar', opp: 'valerio' }; return { ...game, k: 'Feito por hoje. Mais uma?' };
}
screen('home', () => {
  const h = new Date().getHours(), hi = h < 6 ? 'Boa noite' : h < 13 ? 'Bom dia' : h < 20 ? 'Boa tarde' : 'Boa noite', c = todayCard(), tr = trained(), pl = played(), D = S.days, streak = D.streak > 1 && (D.last === today() || D.last === today(new Date(Date.now() - 864e5))) ? `${D.streak} dias seguidos` : '';
  const chk = (ok, a, t) => `<button data-a="${a}" class="${ok ? 'on' : ''}">${ic(ok ? 'ok' : 'ring')}${t}</button>`, md = (a, i, t) => `<button data-a="${a}">${ic(i)}<span>${t}</span></button>`;
  const root = el(`<section class="home"><div class="hero"><img src="assets/art/hero.webp" alt="Um peão cuja sombra é uma dama"><div class="ttl"><h1>Magna</h1><p>${hi}${S.name ? `, ${esc(S.name)}` : ''}.</p></div></div>
    <div class="pad">
      <div class="hoje" style="--wall:${c.opp ? `var(--w-${c.opp})` : '#4a2c1a'}">${c.opp ? img(c.opp) : c.fen ? '<div class="hb1"><div class="hb2"></div></div>' : ''}<div class="hj"><small>${c.k}</small><h2>${esc(c.t)}</h2><p>${c.d}</p></div>
        <button class="wood big" data-a="${c.a}" ${c.v !== undefined ? `data-v="${c.v}"` : ''}><span><b>${c.b}</b></span>${ic('next')}</button>
        <div class="hk">${chk(tr, 'dia', 'Treino')}${chk(pl, 'game1', 'Uma partida')}${streak ? `<em>${streak}</em>` : ''}</div></div>
      <button class="wood dark" data-a="play"><span><b>Partida livre</b></span>${ic('next')}</button>
      <div class="mods">${md('exp', 'map', 'Expedição')}${md('esc', 'ladder', 'Escada')}${md('lnd', 'book', 'Lendárias')}${md('rx', 'scan', 'Raio-X')}</div>
    </div></section>`);
  if (c.fen && !c.opp) { const bd = new Board($('.hb2', root), {}), f = due()[0]?.fen || 'r2q1rk1/pp2bppp/2n1bn2/3p4/3N4/1BN1B3/PPP2PPP/R2QR1K1 w - - 0 1'; bd.locked = true; bd.co.remove(); bd.setFlip(f.split(' ')[1] === 'b'); bd.sync(f, { dur: 0 }); }
  const duel = id => { if (id && oppOpen(id)) go('camp', { from: undefined, open: id }); else go('camp'); };
  return { el: act(root, { resume: () => go('game', { resume: true }), play: () => go('setup'), duel, game1: () => S.live ? go('game', { resume: true }) : S.run ? go('expedicao') : duel(nextUp()), dia: () => go('puzzle', { mode: 'dia' }), exp: () => go('expedicao'), esc: () => go('escada'), lnd: () => go('lendas'), lnd1: i => go('lenda', { i: +i }), rx: () => go('raiox') }) };
});

/* ---------- novo jogo ---------- */
const LV = [[0, 'Primeiros lances'], [500, 'Principiante'], [800, 'Casual'], [1100, 'Clube'], [1400, 'Forte'], [1800, 'Especialista'], [2200, 'Mestre'], [2600, 'Grande-mestre'], [3000, 'Máquina']];
const lvName = e => LV.filter(l => e >= l[0]).at(-1)[1];
screen('setup', () => {
  const l = S.last, all = [...order, 'espelho', 'maquina'], root = el(`<section class="setup">${head('Nova partida')}
    <div class="seg" role="tablist"><button data-a="mode" data-v="bot">Contra a IA</button><button data-a="mode" data-v="local">Dois jogadores</button></div>
    <div class="ia"><div class="car">${all.map(id => `<button class="cc" data-a="pick" data-v="${id}" style="--wall:var(--w-${id})">${img(id)}<b>${esc(OPP[id].name)}</b></button>`).join('')}</div>
      <div class="pad"><p class="bio"></p><div class="lvl"><div class="lh"><b></b><span></span></div><input id="elo" type="range" min="300" max="2800" step="50" aria-label="Força do adversário"><button class="lnk" data-a="mine">Ajustar ao meu nível (${S.rating})</button></div></div></div>
    <div class="pad"><h3>Cor</h3><div class="seg c3"><button data-a="col" data-v="w">Brancas</button><button data-a="col" data-v="r">À sorte</button><button data-a="col" data-v="b">Pretas</button></div>
      <h3>Relógio</h3><div class="chips">${TCS.map((t, i) => `<button data-a="tc" data-v="${i}">${t[0]}</button>`).join('')}</div></div>
    <div class="cta"><button class="wood big" data-a="go"><span><b>Começar</b></span>${ic('next')}</button></div></section>`);
  const sld = $('#elo', root), on = (a, v) => $$(`[data-a=${a}]`, root).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
  function draw() { on('mode', l.mode); on('pick', l.opp); on('col', l.color); on('tc', l.tc); const o = OPP[l.opp]; $('.ia', root).hidden = l.mode === 'local'; $('.c3', root).previousElementSibling.hidden = $('.c3', root).hidden = l.mode === 'local'; $('.bio', root).textContent = o.bio; const fx = o.fixed || o.adaptive; $('.lvl', root).classList.toggle('fx', !!fx); sld.value = l.elo; sld.style.setProperty('--p', (l.elo - 300) / 25 + '%'); $('.lh b', root).textContent = o.fixed ? 'Sem limite' : o.adaptive ? S.rating : l.elo; $('.lh span', root).textContent = o.fixed ? 'Mais forte do que qualquer humano' : o.adaptive ? 'Sobe e desce contigo' : lvName(l.elo); save(); }
  sld.oninput = () => { if (l.elo !== +sld.value) Native.haptic('select'); l.elo = +sld.value; draw(); };
  act(root, { back, mode: v => { l.mode = v; draw(); }, pick: v => { l.opp = v; draw(); $(`[data-v=${v}]`, root).scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, col: v => { l.color = v; draw(); }, tc: v => { l.tc = +v; draw(); }, mine: () => { l.elo = Math.max(300, Math.min(2800, Math.round(S.rating / 50) * 50)); draw(); },
    go: () => { const o = OPP[l.opp]; start(l.mode === 'local' ? { mode: 'local', color: 'w', tc: TCS[l.tc][1] } : { mode: 'bot', opp: l.opp, elo: o.adaptive ? S.rating : o.fixed ? o.fixed : l.elo, color: l.color === 'r' ? 'wb'[Math.random() * 2 | 0] : l.color, tc: TCS[l.tc][1] }); } });
  draw(); return { el: root, show: () => { const c = $(`.cc[data-v=${l.opp}]`, root); c.parentElement.scrollLeft = c.offsetLeft - innerWidth / 2 + c.offsetWidth / 2; } };
});

/* ---------- campanha ---------- */
screen('camp', p => {
  const nx = nextUp(), cr = curRank();
  const root = el(`<section class="camp">${`<header class="top nb"><h1>De peão a dama</h1><span class="sp"><button class="pill" data-a="diff">${DIFF[S.camp.diff]}</button></span></header>`}
    <div class="col">${[...RANKS].reverse().map(r => { const i = RANKS.indexOf(r), open = rankOpen(i), t = trialOk(r), tOpen = won(r.opp[0][0]); const card = (id, k) => { const op = oppOpen(id), w = won(id); return `<button class="nd ${k ? 'boss' : ''} ${op ? '' : 'lk'} ${id === nx && op ? 'now' : ''}" data-a="opp" data-v="${id}" style="--wall:var(--w-${id})">${img(id)}<span><b>${esc(OPP[id].name)}</b><small>${CAMP_ELO[S.camp.diff][oppIndex(id)]}</small></span>${w ? stars(S.camp.stars[id]) : op ? '' : ic('lock')}</button>`; };
      return `<div class="rk ${open ? '' : 'shut'}" style="--c:${r.col}" data-n="${r.n}"><div class="rh"><i>${r.n}</i><h2>${r.name}</h2></div><div class="rb">${card(r.opp[0][0], 0)}<button class="tr ${t ? 'ok' : ''} ${tOpen && !t ? 'now' : ''}" data-a="trial" data-v="${r.n}" ${tOpen ? '' : 'disabled'}>${ic(t ? 'star' : tOpen ? 'bolt' : 'lock')}<b>${r.trial.t}</b><small>${t ? 'Prova superada' : 'Prova'}</small></button>${card(r.opp[1][0], 1)}</div></div>`; }).join('')}
      <div class="rk base"><div class="rh"><i>2</i><h2>A casa de partida</h2></div></div><div class="tok" style="background-image:url(assets/pieces/${S.set.pieces}/w${cr >= 8 ? 'q' : 'p'}.webp)"></div></div></section>`);
  function opp(id) {
    const o = OPP[id], i = order.indexOf(id), sp = RANKS.flatMap(r => r.opp).find(x => x[0] === id)[1], st = S.camp.stars[id] || []; let col = i % 2 ? 'b' : 'w';
    if (!oppOpen(id)) { const r = RANKS.find(r => r.opp.some(x => x[0] === id)); return toast(won(r.opp[0][0]) ? `Supera primeiro a prova: ${r.trial.t}.` : 'Ainda não chegaste a esta fila.'); }
    const s = sheet(`<div class="vs" style="--wall:var(--w-${id})">${img(id)}<div><small>${o.epithet}</small><h2>${esc(o.name)}</h2><b>${CAMP_ELO[S.camp.diff][i]}${o.tc ? ` · ${o.tc[0] / 60}+${o.tc[1]}` : ''}</b></div></div><p>${o.bio}</p><p class="tip">${o.tip}</p><ul class="obj"><li class="${st[0] ? 'on' : ''}">Vence a partida</li><li class="${st[1] ? 'on' : ''}">Sem voltar atrás nem dicas</li><li class="${st[2] ? 'on' : ''}">${sp.t}</li></ul><div class="seg c2"><button data-a="c" data-v="w">Brancas</button><button data-a="c" data-v="b">Pretas</button></div><button class="wood big" data-a="go"><span><b>Desafiar</b></span>${ic('next')}</button>`, { cls: 'tall' });
    const d = () => $$('[data-a=c]', s).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === col)); d(); act(s, { c: v => { col = v; d(); }, go: () => start(campCfg(id, col)) });
  }
  act(root, { opp, trial: n => { const r = RANKS.find(x => x.n === +n); go('puzzle', { mode: 'trial', rank: r.n }); }, diff: () => { const s = sheet(`<h2>Dificuldade da campanha</h2><p class="mut">Muda a força de todos os adversários. As estrelas ficam.</p><div class="lst">${Object.keys(DIFF).map(k => `<button data-a="d" data-v="${k}" aria-pressed="${k === S.camp.diff}"><b>${DIFF[k]}</b><span>${CAMP_ELO[k][0]} a ${CAMP_ELO[k][11]}</span></button>`).join('')}</div>`); act(s, { d: v => { S.camp.diff = v; save(); swapTo('camp', {}); } }); } });
  return { el: root, show: () => {
    if (p.open) { const id = p.open; p.open = null; setTimeout(() => root.isConnected && opp(id), 260); }
    const tk = $('.tok', root), row = n => $(`.rk[data-n="${n}"]`, root) || $('.base', root), y = n => row(n).offsetTop + 10, prev = p.from && RANKS.find(r => r.opp[1][0] === p.from)?.n === cr ? cr - 1 : cr; tk.style.top = y(prev) + 'px';
    const focus = p.scroll ? null : $('.nd.now, .tr.now', root) || row(cr); if (focus) root.scrollTop = focus.closest('.rk').offsetTop - root.clientHeight * .28;
    if (prev !== cr) setTimeout(() => { root.scrollTo({ top: y(cr) - root.clientHeight / 2, behavior: 'smooth' }); tk.style.transition = 'top 1.1s cubic-bezier(.5,0,.2,1)'; tk.style.top = y(cr) + 'px'; setTimeout(() => { play(cr === 8 ? 'win' : 'castle'); Native.haptic(cr === 8 ? 'win' : 'capture'); if (cr === 8) crown(); }, 1100); }, 500);
  } };
});
function crown() { const s = sheet(`<div class="crown"><img src="assets/art/hero.webp" alt=""><h2>Sic parvis magna</h2><p>Saíste da segunda fila como peão. Chegaste à oitava como dama.</p><button class="wood big" data-a="ok"><span><b>Continuar</b></span>${ic('next')}</button></div>`, { cls: 'tall' }); act(s, { ok: () => closeSheet() }); }

/* ---------- perfil ---------- */
function chart(h) { const w = 368, H = 120, p = h.length > 1 ? h.map(x => x[1]) : [S.rating, S.rating], a = Math.min(...p) - 30, b = Math.max(...p) + 30, X = i => i / (p.length - 1) * w, Y = v => H - 8 - (v - a) / (b - a) * (H - 16), d = p.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(''); return `<svg class="rt" viewBox="0 0 ${w} ${H}" role="img" aria-label="Evolução do rating"><path class="a" d="${d}L${w} ${H}L0 ${H}Z"/><path class="l" d="${d}"/><circle cx="${w - 3}" cy="${Y(p.at(-1))}" r="4"/></svg>`; }
const RES = g => g.mode === 'local' ? (g.r === 1 ? 'Brancas' : g.r === 0 ? 'Pretas' : 'Empate') : g.r === .5 ? 'Empate' : (g.r === 1) === (g.color === 'w') ? 'Vitória' : 'Derrota';
screen('me', () => {
  const gs = S.games.filter(g => g.mode !== 'local'), w = gs.filter(g => RES(g) === 'Vitória').length, d = gs.filter(g => RES(g) === 'Empate').length, ac = gs.filter(g => g.acc).slice(0, 20), avg = ac.length ? Math.round(ac.reduce((s, g) => s + g.acc, 0) / ac.length) : null, n = Object.keys(S.ach).length;
  const root = el(`<section class="me"><header class="top nb"><h1>${esc(S.name || 'Perfil')}</h1><span class="sp"><button class="ib" data-a="set" aria-label="Definições">${ic('gear')}</button></span></header>
    <div class="pad"><div class="rat"><b>${S.rating}</b><span>${S.rated ? `${S.rated} ${S.rated === 1 ? 'partida' : 'partidas'} a contar` : 'Joga sem ajudas para o rating mexer'}</span></div>${S.ratingHist.length > 2 ? chart(S.ratingHist) : '<br>'}
      <div class="wdl" aria-hidden="true">${gs.length ? `<i class="w" style="flex:${w}"></i><i class="d" style="flex:${d}"></i><i class="l" style="flex:${gs.length - w - d}"></i>` : '<i class="d" style="flex:1"></i>'}</div>
      <dl class="st"><div><dt>Vitórias</dt><dd>${w}</dd></div><div><dt>Empates</dt><dd>${d}</dd></div><div><dt>Derrotas</dt><dd>${gs.length - w - d}</dd></div><div><dt>Precisão</dt><dd>${avg === null ? '—' : avg + '%'}</dd></div><div><dt>Dias seguidos</dt><dd>${S.days.streak}</dd></div><div><dt>Puzzles</dt><dd>${S.puz.ok}</dd></div></dl>
      <div class="lst cards"><button data-a="rx">${ic('scan')}<span><b>Raio-X do teu jogo</b><small>${gs.length ? 'Onde perdes, e o que treinar' : 'Joga uma partida para começar'}</small></span>${ic('next')}</button></div>
      <h3>Aspeto</h3><div class="pv"><div class="pb"></div></div><div class="sw">${Object.keys(BOARDS).map(k => `<button data-a="bd" data-v="${k}" class="${unlocked('board', k) ? '' : 'lk'}" style="background-image:url(assets/boards/${k}-t.webp)" aria-label="${BOARDS[k]}">${unlocked('board', k) ? '' : ic('lock')}</button>`).join('')}</div><div class="sw pcs">${Object.keys(PIECES).map(k => `<button data-a="pc" data-v="${k}" class="${unlocked('pieces', k) ? '' : 'lk'}" aria-label="${PIECES[k]}"><i style="background-image:url(assets/pieces/${k}/wn.webp)"></i>${unlocked('pieces', k) ? '' : ic('lock')}</button>`).join('')}</div><p class="mut nm"></p>
      <h3>Conquistas <em>${n}/${ACH.length}</em></h3><ul class="ach">${ACH.map(a => `<li class="${S.ach[a[0]] ? 'on' : ''}">${ic('star')}<span><b>${a[1]}</b><small>${a[2]}</small></span></li>`).join('')}</ul>
      <h3>Partidas</h3>${S.games.length ? `<div class="hist">${S.games.slice(0, 60).map((g, i) => `<button data-a="g" data-v="${i}"><i class="${g.mode === 'local' ? 'd' : RES(g)[0] === 'V' ? 'w' : RES(g)[0] === 'E' ? 'd' : 'l'}"></i><span><b>${g.mode === 'local' ? 'Dois jogadores' : esc(OPP[g.opp].name)}</b><small>${g.mode === 'expedicao' ? 'Expedição · ' : g.mode === 'escada' ? 'Escada · ' : ''}${RES(g)} · ${g.why}</small></span><em>${g.acc ? g.acc + '%' : ''}<small>${new Date(g.t).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })}</small></em></button>`).join('')}</div>` : '<p class="mut">Ainda não há partidas. A primeira aparece aqui.</p>'}</div></section>`);
  const pb = new Board($('.pb', root), {}); pb.locked = true; const names = () => { $('.nm', root).textContent = `${BOARDS[S.set.board]} com ${PIECES[S.set.pieces].toLowerCase()}`; $$('[data-a=bd]', root).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.set.board)); $$('[data-a=pc]', root).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.set.pieces)); }; names(); pb.sync('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', { dur: 0 });
  const sk = (k, kind) => v => { if (!unlocked(kind, v)) { const r = RANKS.find(r => r.unlock[1] === v); return toast(`Desbloqueia ao vencer ${esc(OPP[r.opp[1][0]].name)}, na ${r.n}.ª fila.`); } S.set[k] = v; save(); pb.skin(); names(); play('move'); };
  return { el: act(root, { set: () => go('settings'), rx: () => go('raiox'), bd: sk('board', 'board'), pc: sk('pieces', 'pieces'), g: i => go('review', { game: S.games[+i] }) }) };
});

/* ---------- definições ---------- */
screen('settings', () => {
  const T = [['sound', 'Sons', 'Madeira e cordas, gerados no telemóvel'], ...(tracks().length ? [['music', 'Música', 'Nos menus e nas batalhas da Expedição']] : []), ['haptic', 'Vibração', 'Cada lance tem peso'], ['coach', 'Aviso de erros graves', 'Pergunta antes de o adversário responder'], ['talk', 'Falas dos adversários', ''], ['evalbar', 'Barra de vantagem', 'Mostra quem está melhor durante o jogo'], ['dots', 'Mostrar lances possíveis', ''], ['coords', 'Coordenadas no tabuleiro', ''], ['autoQueen', 'Promover sempre a dama', ''], ['zen', 'Modo zen', 'Só o tabuleiro e os relógios'], ['unlockAll', 'Desbloquear todos os temas', 'Sem esperar pela campanha']];
  const root = el(`<section class="settings">${head('Definições')}<div class="pad"><label class="fld">Nome<input id="nome" value="${esc(S.name)}" maxlength="24" autocomplete="off" placeholder="Como te chamas?"></label>
    <div class="tg">${T.map(t => `<button role="switch" aria-checked="${!!S.set[t[0]]}" data-a="t" data-v="${t[0]}"><span><b>${t[1]}</b>${t[2] ? `<small>${t[2]}</small>` : ''}</span><i></i></button>`).join('')}</div>
    <h3>Os teus dados</h3><p class="mut">Fica tudo no telemóvel. Faz uma cópia se fores mudar de aparelho.</p><div class="row"><button class="btn ghost" data-a="exp">Copiar dados</button><button class="btn ghost" data-a="imp">Repor cópia</button></div><button class="lnk bad" data-a="wipe">Apagar todo o progresso</button>
    ${Native.canUpdate ? `<h3>Atualizações</h3><p class="mut" id="upd">Chegam sozinhas quando há internet e entram na abertura seguinte.</p><button class="btn ghost" data-a="upd">Procurar agora</button>` : ''}
    <h3>Sobre</h3><p class="mut">Magna ${Native.version()}. Motor: Stockfish 19 (GPL-3.0). Redes humanas: Maia Chess, CSSLab da Universidade de Toronto (GPL-3.0). Regras: chess.js (BSD-2). Aberturas: lichess-org/chess-openings (CC0). Puzzles: base de dados aberta do Lichess (CC0), escolhidos e confirmados com o motor. Peças do conjunto Clássico 2D: Colin M.L. Burnett (GPL-2.0+). Letras: Marcellus e Hanken Grotesk (OFL).</p></div></section>`);
  $('#nome', root).onchange = e => { S.name = e.target.value.trim(); save(); };
  const U = $('#upd', root), TXT = { procurar: 'A procurar…', atual: 'Tens a versão mais recente.', baixar: 'A descarregar…', wifi: 'Há uma versão nova. Descarrega quando tiveres Wi-Fi.', erro: 'Sem resposta. Confirma a internet e tenta outra vez.' };
  const seen = e => { if (!root.isConnected) return removeEventListener('magna-upd', seen); const { s, name } = e.detail; U.textContent = s === 'pronta' ? `Versão ${name} pronta.` : s === 'app' ? 'Esta novidade precisa de um APK novo.' : TXT[s]; const b = $('[data-a=upd]', root); b.disabled = s === 'procurar' || s === 'baixar'; b.textContent = s === 'pronta' ? 'Aplicar agora' : s === 'app' ? 'Descarregar APK' : 'Procurar agora'; b.dataset.v = s === 'pronta' || s === 'app' ? s : ''; };
  if (U) addEventListener('magna-upd', seen); if (U && globalThis.__updState) setTimeout(() => ['pronta', 'app'].includes(__updState.s) && seen({ detail: __updState }), 0);
  return { el: act(root, { back, upd: v => { if (v === 'pronta') { save(true); Native.applyUpdate(); } else if (v === 'app') Native.getApk(); else { seen({ detail: { s: 'procurar' } }); Native.checkUpdate(); } }, t: (k, b) => { S.set[k] = !S.set[k]; b.setAttribute('aria-checked', S.set[k]); save(); if (k === 'sound') play('move'); if (k === 'music') refresh(); }, exp: () => { Native.copy(JSON.stringify(S)); toast('Dados copiados. Cola-os numa nota segura.'); },
    imp: () => { const s = sheet(`<h2>Repor cópia</h2><p class="mut">Cola aqui os dados que copiaste. Substitui o progresso atual.</p><textarea id="imp" rows="5"></textarea><button class="btn" data-a="ok">Repor</button>`); act(s, { ok: () => { try { importState($('#imp', s).value.trim()); location.reload(); } catch { toast('Isto não parece uma cópia da Magna.'); } } }); }, wipe: async () => { if (await ask('Apagar tudo?', 'Campanha, rating, partidas e puzzles. Não dá para desfazer.', 'Apagar')) { importState('{"v":1}'); location.reload(); } } }) };
});
