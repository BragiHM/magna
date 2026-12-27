// Expedição (batalhas com um exército que cresce) e Escada da Máquina (Stockfish com vantagem para ti).
import { S, save } from './store.js'; import { Native } from './native.js'; import { play } from './sound.js';
import { $, $$, el, ic, act, screen, go, swapTo, leaveTo, back, sheet, closeSheet, toast, ask, head } from './ui.js';
import { OPP } from './data.js'; import { Board } from './board.js'; import { onEnd } from './game.js'; import { momCard, momHTML } from './momento.js'; import { ach } from './puzzles.js'; import { temaDe, peca } from './mundos.js'; import { esc } from './san.js';
import { RUNGS, rungFen, STAGES, CARDS, PICKS, newRun, offer, take, battle, survive, worth } from './exercito.js';
const pc = (t, c = 'w') => `<i class="pcI" style="background:${peca(S.set.pieces, c + t)}"></i>`;
const row = (a, c) => [...'qrbnp'].filter(k => a[k]).map(k => `<span>${pc(k, c)}${a[k] > 1 ? `<em>${a[k]}</em>` : ''}</span>`).join('');
const begin = async cfg => { if (S.live && !(await ask('Tens uma partida a meio', 'Se começares outra, a atual perde-se.', 'Começar nova'))) return; S.live = null; closeSheet(true); go('game', { cfg }); };

/* ---------- expedição ---------- */
const HELP = { undo: 2, hint: 2 }, REL = { vida: ['Segunda vida', 'k'], avanco: ['Marcha forçada', 'next'], espia: ['Espia', 'eye'], retirada: ['Retirada', 'undo'], conselho: ['Conselho', 'hint'] };
const track = n => `<div class="trk" role="img" aria-label="Batalha ${Math.min(n + 1, 8)} de 8">${STAGES.map((s, i) => `<i class="${i < n ? 'ok' : i === n ? 'now' : ''}" style="--wall:var(--w-${s[0]})"><img src="assets/cenas/${s[0]}-m.webp" alt=""></i>`).join('')}</div>`;
screen('expedicao', prm => {
  const R = S.run, L = S.live?.cfg.mode === 'expedicao';
  if (!R) {
    const r = S.runs, e = prm.fim, root = el(`<section class="exp">${head('Expedição')}<div class="pad">${e ? `<div class="res ${e.won ? 'win' : 'lose'}"><h2>${e.won ? 'Sic parvis magna' : 'Fim da expedição'}</h2><p>${e.won ? 'Partiste com cinco peões e um cavalo. Voltaste com um reino.' : `${e.quit ? 'Paraste' : 'Caíste'} na ${e.n + 1}.ª batalha, contra ${esc(OPP[STAGES[e.n][0]].name)}.`}${e.rec ? ' É o teu recorde.' : ''}</p></div>` : ''}
      ${track(e ? e.won ? 8 : e.n : 0)}<h2 class="big2">Parte com quase nada.<br>Volta com um exército.</h2>
      <ul class="rul"><li>${pc('p')}<span>Começas com cinco peões e um cavalo. São oito batalhas, cada uma contra um exército maior.</span></li><li>${pc('n')}<span>As peças que perderes ficam para trás. Os peões voltam sempre.</span></li><li>${pc('q')}<span>Depois de cada vitória escolhes duas cartas. Se promoveres um peão, escolhes três.</span></li></ul>
      ${r.n ? `<p class="mut">${r.won ? `Completaste ${r.won} de ${r.n}.` : `Melhor marca: ${r.best} de 8 batalhas, em ${r.n} ${r.n === 1 ? 'tentativa' : 'tentativas'}.`}</p>` : ''}</div><div class="cta"><button class="wood big" data-a="go"><span><b>${e || r.n ? 'Partir outra vez' : 'Partir'}</b></span>${ic('next')}</button></div></section>`);
    return { el: act(root, { back, go: () => { S.run = newRun(); S.run.picks = 1; S.run.offer = offer(S.run); save(); play('castle'); swapTo('expedicao'); } }) };
  }
  if (R.picks > 0) {
    if (!R.offer?.length) { R.offer = offer(R); save(); }
    const root = el(`<section class="exp">${head('Expedição', '<button class="pill" data-a="quit">Desistir</button>')}<div class="pad">${track(R.n)}<h2 class="big2"></h2><div class="army"></div><div class="cards2"></div></div></section>`);
    const draw = () => { $('.big2', root).textContent = R.picks > 1 ? `Escolhe ${R.picks} cartas` : R.n ? 'Escolhe mais uma carta' : 'Escolhe a tua primeira carta'; $('.army', root).innerHTML = row({ k: 1, ...R.army }) || ''; $('.cards2', root).innerHTML = R.offer.map(id => { const c = CARDS[id]; return `<button class="cd ${c.add ? 'men' : ''}" data-a="take" data-v="${id}"><span class="ci">${c.i ? pc(c.i) + (c.add?.p === 2 ? pc('p') : '') : ic(c.ic)}</span><b>${c.t}</b><small>${c.d}</small></button>`; }).join(''); };
    draw(); return { el: act(root, { back, quit, take: (id, b) => { take(R, id); R.offer = R.offer.filter(x => x !== id); R.picks--; if (!R.offer.length) R.picks = 0; if (!R.picks) R.offer = null; save(); Native.haptic('capture'); play('capture'); b.classList.add('got'); setTimeout(() => R.picks ? draw() : swapTo('expedicao'), 260); } }) };
  }
  const b = L ? { opp: S.live.cfg.opp, elo: S.live.cfg.elo, fen: S.live.cfg.fen, foe: null } : battle(R, S.rating), o = OPP[b.opp], rel = Object.keys(REL).filter(k => R.rel[k]);
  const root = el(`<section class="exp">${head('Expedição', '<button class="pill" data-a="quit">Desistir</button>')}<div class="pad">${track(R.n)}
    <div class="camc flat" style="--wall:var(--w-${b.opp})"><img class="cn" src="assets/cenas/${b.opp}-m.webp" alt=""><span><small>${R.n + 1}.ª batalha de 8</small><b>${esc(o.name)}</b><em>Força ${b.elo}${R.once.boato ? ', desconcentrado' : ''}</em></span></div></div>
    <div class="bw"><div class="b"></div></div><div class="pad">${rel.length ? `<div class="rels">${rel.map(k => `<span>${REL[k][1] === 'k' ? pc('k') : ic(REL[k][1])}${REL[k][0]}${R.rel[k] > 1 ? ` ×${R.rel[k]}` : ''}</span>`).join('')}</div>` : ''}<p class="tip">${o.tip}</p></div>
    <div class="cta"><button class="wood big" data-a="go"><span><b>${L ? 'Continuar a batalha' : 'Combater'}</b></span>${ic('next')}</button></div></section>`);
  const bd = new Board($('.b', root), {}, temaDe(b.opp)); bd.locked = true; bd.sync(b.fen, { dur: 0 });
  return { el: act(root, { back, quit, go: () => L ? go('game', { resume: true }) : begin({ mode: 'expedicao', opp: b.opp, elo: b.elo, color: 'w', tc: null, fen: b.fen, spy: !!R.rel.espia, helps: { undo: HELP.undo + 2 * (R.rel.retirada || 0), hint: HELP.hint + 2 * (R.rel.conselho || 0) } }) }) };
});
function close(won) { const R = S.run, n = R.n, rec = n > S.runs.best; S.runs.n++; S.runs.best = Math.max(S.runs.best, n); if (won) S.runs.won++; S.run = null; if (S.live?.cfg.mode === 'expedicao') S.live = null; save(); return { n, won, rec: rec && n > 0 }; }
async function quit() { if (await ask('Desistir desta expedição?', 'O exército e as cartas perdem-se. A tua melhor marca fica.', 'Desistir', 'Continuar')) { const fim = { ...close(false), quit: true }; swapTo('expedicao', { fim }); } }
onEnd.expedicao = ({ score, f, fen, promoted, rec, evs, accP }) => {
  const R = S.run; if (!R) return leaveTo('expedicao'); let title, text, btn = 'Continuar', fim = null; const count = {}; for (const c of fen.split(' ')[0]) if ('NBRQ'.includes(c)) count[c.toLowerCase()] = (count[c.toLowerCase()] || 0) + 1;
  if (score === 1) {
    const lost = {}; for (const k of 'nbrq') lost[k] = Math.max(0, (R.army[k] || 0) - (count[k] || 0)); const down = Object.values(lost).reduce((a, b) => a + b, 0);
    survive(R, lost); if (R.n >= 4) ach('exp4'); title = 'Batalha ganha'; text = `${down ? `${down === 1 ? 'Uma peça ficou' : `${down} peças ficaram`} para trás.` : 'Não perdeste nenhuma peça.'}${promoted && R.n < STAGES.length ? ' Promoveste um peão: tens uma carta extra.' : ''}`; btn = 'Escolher cartas';
    if (R.n >= STAGES.length) { ach('exp8'); fim = close(true); title = 'Expedição completa'; text = 'O Primeiro Rei caiu. O reino é teu.'; btn = 'Continuar'; } else { R.picks = PICKS + (promoted ? 1 : 0); R.offer = offer(R); }
  } else if (score === .5) { title = 'Empate'; text = 'Ninguém cede. A batalha repete-se com o mesmo exército.'; btn = 'Repetir'; }
  else if (R.rel.vida) { R.rel.vida--; title = 'Caíste, mas não acabou'; text = `Gastaste uma segunda vida.${R.rel.vida ? ' Ainda tens outra.' : ''} Repetes esta batalha com o mesmo exército.`; btn = 'Voltar ao campo'; }
  else { fim = close(false); title = 'Derrota'; text = 'O teu exército caiu.'; }
  save(); const s = sheet(`<div class="res ${score === 1 ? 'win' : score === 0 ? 'lose' : ''}"><h2>${title}</h2><p>${text}</p><p class="mut">${f.why}</p>${momHTML}<div class="row"><button class="btn ghost" data-a="rev">${ic('chart')} Rever</button><button class="btn" data-a="ok">${btn}</button></div></div>`, { lock: true }), ok = () => { closeSheet(true); leaveTo('expedicao', fim ? { fim } : {}); };
  momCard(s, rec, evs, accP, { label: btn, next: ok, leave: ok }); act(s, { ok, rev: () => { closeSheet(true); swapTo('review', { game: rec, evs }); } });
};

/* ---------- escada da máquina ---------- */
screen('escada', prm => {
  const L = S.live?.cfg.mode === 'escada' ? S.live.cfg.rung : -1;
  const root = el(`<section class="esc">${head('A Escada da Máquina')}<div class="pad"><p>O melhor motor do mundo, sem travões, mas com menos peças do que tu. Cada degrau devolve-lhe um bocado do exército.</p><div class="lad">${RUNGS.map((r, i) => { const st = i < S.esc ? 'ok' : i === S.esc ? 'now' : 'lk'; return `<button class="rg ${st}" data-a="r" data-v="${i}"><i>${i + 1}</i><span><b>${r[0]}</b><span class="army">${row(r[1], 'b')}</span></span>${st === 'ok' ? ic('star', 'on') : st === 'lk' ? ic('lock') : ic('next')}</button>`; }).reverse().join('')}</div></div></section>`);
  return { el: act(root, { back, r: i => { i = +i; if (i > S.esc) return toast('Vence primeiro o degrau de baixo.'); if (i === L) return go('game', { resume: true });
    const s = sheet(`<h2>${i + 1}.º degrau</h2><p class="mut">A Máquina joga com: ${RUNGS[i][0].toLowerCase()}${i < 3 ? ', sem torres nem dama' : ''}.</p><div class="pv2"><div class="pb"></div></div><p class="tip">${['Troca peças sempre que puderes: quanto menos houver, mais pesa a tua vantagem.', 'Desenvolve com calma e não deixes peças soltas. É a única coisa que ela precisa.', 'Troca as damas dela por nada: ela não tem. Usa a tua para ameaçar duas coisas ao mesmo tempo.', 'Uma torre a mais só conta com colunas abertas. Abre uma e entra.', 'Cuidado com garfos de cavalo. É assim que ela recupera material.', 'Aqui já é a sério. Procura trocas e um final simples.', 'Uma torre a mais contra a perfeição. Joga seco.', 'Partida normal contra a Máquina. Se ganhares, tira uma fotografia.'][i]}</p><button class="wood big" data-a="go"><span><b>Desafiar</b></span>${ic('next')}</button>`, { cls: 'tall' });
    const bd = new Board($('.pb', s), {}, temaDe('maquina')); bd.locked = true; bd.setFlip(false); bd.sync(rungFen(i), { dur: 0 }); act(s, { go: () => begin({ mode: 'escada', opp: 'maquina', rung: i, color: 'w', tc: null, fen: rungFen(i), helps: { undo: 3, hint: 3 } }) }); } }), show: () => { const n = $('.rg.now', root); if (n && !prm.scroll) root.scrollTop = n.offsetTop - root.clientHeight * .45; } };
});
onEnd.escada = ({ score, f, cfg, moves, rec, evs, accP }) => {
  const up = score === 1 && cfg.rung === S.esc; if (up) { S.esc++; if (S.esc >= 3) ach('esc3'); if (S.esc >= 6) ach('esc6'); save(); } const last = S.esc >= RUNGS.length;
  const s = sheet(`<div class="res ${score === 1 ? 'win' : score === 0 ? 'lose' : ''}"><h2>${score === 1 ? 'Subiste' : score === .5 ? 'Empate' : 'A Máquina ganhou'}</h2><p>${score === 1 ? last ? 'Venceste a Máquina de igual para igual. Não há mais degraus.' : up ? `Próximo degrau: ${RUNGS[S.esc][0].toLowerCase()}.` : 'Já tinhas este degrau, mas soube bem.' : score === .5 ? 'Contra ela, meio ponto já é alguma coisa. Para subir precisas de ganhar.' : `Aguentaste ${moves} ${moves === 1 ? 'lance' : 'lances'}. Vê onde se perdeu a vantagem e tenta outra vez.`}</p><p class="mut">${f.why}</p>${momHTML}<div class="row"><button class="btn ghost" data-a="rev">${ic('chart')} Rever</button><button class="btn" data-a="${score === 1 ? 'ok' : 'again'}">${score === 1 ? 'Continuar' : 'Outra vez'}</button></div><button class="lnk" data-a="ok">Sair</button></div>`, { lock: true });
  const ok = () => { closeSheet(true); leaveTo('escada'); }, again = () => { closeSheet(true); swapTo('game', { cfg }); }; momCard(s, rec, evs, accP, score === 1 ? { label: 'Continuar', next: ok, leave: ok } : { label: 'Outra vez', next: again, leave: ok });
  act(s, { ok, again, rev: () => { closeSheet(true); swapTo('review', { game: rec, evs }); } });
};
