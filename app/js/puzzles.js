// Puzzles: com rating, do dia, rajada, provas da campanha e os teus próprios erros.
import { Chess } from './vendor/chess.js'; import { S, save, today, touchDay, due, pending, review } from './store.js'; import { Native } from './native.js'; import { play } from './sound.js';
import { $, $$, el, ic, act, screen, go, swapTo, back, sheet, closeSheet, toast, head } from './ui.js'; import { RANKS, OPP, ACH } from './data.js'; import { Board } from './board.js'; import { load } from './engine.js'; import { ERR } from './coach.js'; import { ptSan, mv, uci, PT, esc } from './san.js';
// Cada puzzle começa uma jogada antes: primeiro vês o lance do adversário, depois respondes. A posição só é calculada quando é precisa.
class Puzzle { constructor([id, f0, m, r, th]) { const M = m.split(' '); this.id = id; this.f0 = f0; this.u0 = M[0]; this.sol = M.slice(1); this.r = r; this.th = th.split(' '); } get pre() { return `${this.f0}|${this.u0}`; } get fen() { const g = new Chess(this.f0); g.move(mv(this.u0)); return g.fen(); } }
export let PZ = []; const ready = load('assets/puzzles.json').then(b => { PZ = JSON.parse(new TextDecoder().decode(b)).map(a => new Puzzle(a)); });
// Puzzles novos, escala nova: os primeiros vinte acertam o teu rating mais depressa.
if (S.puz.base === undefined) { S.puz.base = S.puz.n; S.puz.rating = Math.max(600, Math.min(1200, S.puz.rating)); S.puz.seen = {}; save(); }
const asPuzzle = m => ({ id: m.id, fen: m.fen, sol: [m.best], r: 0, th: [], mis: m });
// Tema de treino para o tipo de erro mais comum nas últimas 20 partidas.
export function weakTheme() { const t = {}; for (const g of S.games.filter(g => g.x).slice(0, 20)) for (const k in g.x.e) if (ERR[k]?.[2]) t[k] = (t[k] || 0) + g.x.e[k]; const k = Object.keys(t).sort((a, b) => t[b] - t[a])[0]; return k && t[k] >= 2 ? ERR[k][2] : null; }
export const THEMES = { mate1: 'Mate em 1', mate2: 'Mate em 2', mate3: 'Mate em 3', fork: 'Garfo', hanging: 'Peça à solta', advantage: 'Ganho de material', pin: 'Cravada', skewer: 'Espeto', discovered: 'Ataque à descoberta', backrank: 'Mate do corredor', trapped: 'Peça encurralada', deflection: 'Desvio', sacrifice: 'Sacrifício', defense: 'Defesa', promotion: 'Promoção', endgame: 'Final' };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pickNear = (list, r, seen = {}) => { const a = list.map(p => [p, Math.abs(p.r - r) + (seen[p.id] ? 2000 : 0) + Math.random() * 90]).sort((x, y) => x[1] - y[1]); return a[0]?.[0]; };
export const ach = id => { if (S.ach[id]) return; S.ach[id] = Date.now(); const a = ACH.find(x => x[0] === id); save(); toast(`<b>${a[1]}</b> ${a[2]}`, { cls: 'gold', ms: 4200 }); };

screen('puz', () => {
  const p = S.puz, mis = pending().length, now = due().length;
  const root = el(`<section class="puz"><header class="top nb"><h1>Puzzles</h1></header><div class="pad"><div class="rat"><b>${p.rating}</b><span>${p.n ? `${p.ok} resolvidos em ${p.n}` : 'O teu rating de puzzles'}</span></div>
    <button class="wood big" data-a="g" data-v="rated"><span><b>Resolver</b><small>Ao teu nível, um de cada vez</small></span>${ic('next')}</button>
    <div class="lst cards"><button data-a="g" data-v="dia">${ic('sun')}<span><b>Treino do dia</b><small>${S.dia.d === today() && (S.dia.done || S.dia.i >= S.dia.q.length) ? 'Feito. Amanhã há mais' : 'Seis posições: os teus erros e o teu ponto fraco'}</small></span></button>
      <button data-a="g" data-v="daily">${ic('star')}<span><b>Puzzle do dia</b><small>${p.daily === today() ? 'Já resolveste o de hoje' : 'Um novo todos os dias'}</small></span></button>
      <button data-a="g" data-v="storm">${ic('bolt')}<span><b>Rajada</b><small>Três minutos, cada vez mais difícil. Recorde: ${p.storm}</small></span></button>
      <button data-a="g" data-v="mine" ${mis ? '' : 'disabled'}>${ic('eye')}<span><b>Os teus erros</b><small>${mis ? `${now ? `${now} para rever hoje` : 'Nada para rever hoje'} · ${mis} por aprender` : 'Joga partidas e eu guardo aqui o que falhaste'}</small></span></button></div>
    <h3>Por tema</h3><div class="chips wrap">${Object.entries(THEMES).map(([k, v]) => `<button data-a="th" data-v="${k}">${v}</button>`).join('')}</div></div></section>`);
  ready.then(() => $$('[data-a=th]', root).forEach(b => { b.hidden = !PZ.some(z => z.th.includes(b.dataset.v)); }));
  return { el: act(root, { g: m => go('puzzle', { mode: m }), th: t => go('puzzle', { mode: 'theme', theme: t }) }) };
});

screen('puzzle', prm => {
  const mode = prm.mode, storm = mode === 'storm', trial = mode === 'trial' && RANKS.find(r => r.n === prm.rank).trial, dia = mode === 'dia', title = { dia: 'Treino do dia', rated: 'Puzzles', daily: 'Puzzle do dia', storm: 'Rajada', mine: 'Os teus erros', theme: THEMES[prm.theme], trial: trial?.t }[mode];
  const root = el(`<section class="pz ${storm ? 'storm' : ''}">${head(title, '<b class="inf"></b>')}<div class="bw"><div class="b"></div></div><div class="ex"><div class="eh"><b></b><span></span></div><p></p></div><div class="pips"></div><nav class="bar two2"><button data-a="hint">${ic('hint')}<span>Dica</span></button><button data-a="sol">${ic('eye')}<span>Solução</span></button><button data-a="nx" class="wd" hidden>${ic('next')}<span>Seguinte</span></button></nav></section>`);
  let P, g, i, me, bad, used, noted, lock = true, gone = false, n = 0, okN = 0, err = 0, tEnd = 0, tm = 0, queue = [], hintN = 0; const T = $('.eh b', root), U = $('.eh span', root), X = $('.ex p', root), I = $('.inf', root);
  const board = new Board($('.b', root), { mine: sq => !lock && g.get(sq)?.color === me, targets: sq => g.moves({ square: sq, verbose: true }).map(m => ({ to: m.to, capture: !!m.captured })), move: (f, t, d) => tryMove(f, t, d) });
  function nextP() {
    if (mode === 'daily') { const pool = PZ.filter(p => p.r > 900 && p.r < 1500 && p.sol.length > 1); return pool[hash(today()) % pool.length]; }
    if (mode === 'mine') { const m = [...due(), ...pending().sort((a, b) => a.due - b.due)].find(m => !queue.includes(m.id)); if (!m) return null; queue.push(m.id); return asPuzzle(m); }
    if (dia) { const [k, id] = S.dia.q[S.dia.i]; if (k === 'm') { const m = S.mistakes.find(m => m.id === id); if (m) return asPuzzle(m); } return PZ.find(p => p.id === id) || pickNear(PZ, S.puz.rating, S.puz.seen); }
    if (mode === 'theme') return pickNear(PZ.filter(p => p.th.includes(prm.theme)), S.puz.rating, S.puz.seen);
    if (storm) { const p = pickNear(PZ.filter(p => p.sol.length < 4 && !queue.includes(p.id)), 500 + n * 45, {}); queue.push(p.id); return p; }
    if (trial) { const pool = PZ.filter(p => (trial.theme === 'hard' ? p.r >= 1350 && p.sol.length > 1 : p.th.includes(trial.theme)) && !queue.includes(p.id)), p = pickNear(pool, { casual: 750, clube: 1000, mestre: 1300 }[S.camp.diff] + n * 60 + (trial.theme === 'hard' ? 500 : 0), S.puz.seen); queue.push(p.id); return p; }
    return pickNear(PZ, S.puz.rating, S.puz.seen);
  }
  function begin() {
    if (dia && !plan()) return diaDone(); P = nextP(); if (!P) return empty(); noted = false; g = new Chess(P.fen); i = 0; bad = used = false; hintN = 0; me = g.turn(); lock = true; board.setFlip(me === 'b'); board.arrows([]); board.marks = {}; root.classList.remove('ok', 'no'); $('[data-a=nx]', root).hidden = true; $('[data-a=sol]', root).hidden = $('[data-a=hint]', root).hidden = storm;
    T.textContent = me === 'w' ? 'Jogam as brancas' : 'Jogam as pretas'; U.textContent = ''; X.textContent = P.mis ? `Contra ${OPP[P.mis.opp]?.name || '…'}, jogaste ${ptSan(new Chess(P.fen).move(mv(P.mis.played)).san)}. Havia melhor.` : trial ? trial.d : mode === 'theme' ? THEMES[prm.theme] : 'Encontra o melhor lance.'; info();
    if (P.pre) { const [f0, u] = P.pre.split('|'); board.sync(f0, { dur: storm ? 0 : 140, last: null }); setTimeout(() => { if (gone) return; board.sync(P.fen, { last: [u.slice(0, 2), u.slice(2, 4)], dur: storm ? 130 : 260, burst: true }); play('move', .8); chk(); lock = false; }, storm ? 60 : 480); } else { board.sync(P.fen, { last: null, dur: 160 }); chk(); lock = false; }
  }
  const chk = () => board.mark('check', g.inCheck() ? g.findPiece({ type: 'k', color: g.turn() })[0] : null);
  function info() { I.textContent = storm ? '' : trial ? `${okN}/5` : mode === 'rated' || mode === 'theme' ? S.puz.rating : ''; if (dia) { const D = S.dia; I.textContent = `${Math.min(noted ? D.res.length : D.i + 1, D.q.length)}/${D.q.length}`; $('.pips', root).innerHTML = D.q.map((_, k) => `<i class="${k < D.res.length ? (D.res[k] ? 'on' : 'off') : k === D.i ? 'cur1' : ''}"></i>`).join(''); } if (trial) $('.pips', root).innerHTML = Array.from({ length: 5 }, (_, k) => `<i class="${k < okN ? 'on' : ''}"></i>`).join('') + `<span>${2 - err >= 0 ? `Podes falhar ${2 - err}` : ''}</span>`; if (storm) $('.pips', root).innerHTML = `<b>${okN}</b><span>resolvidos</span>`; }
  function tryMove(f, t, drag) {
    const c = g.moves({ square: f, verbose: true }).filter(m => m.to === t), want = P.sol[i], m = c.find(m => uci(m) === want) || c.find(m => m.promotion === 'q') || c[0]; if (!m) return false; const h = new Chess(g.fen()); h.move(m.san); const right = uci(m) === want || h.isCheckmate();
    if (!right) { board.sync(h.fen(), { last: [f, t], noAnim: drag ? t : null }); lock = true; wrong(m); return true; }
    g.move(m.san); board.arrows([]); board.marks.hint = null; board.sync(g.fen(), { last: [f, t], noAnim: drag ? t : null, burst: !!m.captured }); play(m.captured ? 'capture' : 'move'); Native.haptic(m.captured ? 'capture' : 'move'); chk(); i++;
    if (i >= P.sol.length || g.isCheckmate()) return solved(t), true; lock = true; X.textContent = 'Certo. Continua.';
    setTimeout(() => { if (gone) return; const r = g.move(mv(P.sol[i++])); board.sync(g.fen(), { last: [r.from, r.to], burst: !!r.captured }); play(r.captured ? 'capture' : 'move'); chk(); lock = false; }, storm ? 180 : 420); return true;
  }
  async function wrong(m) {
    play('bad'); Native.haptic('bad'); board.mark('bad', [m.to]); root.classList.add('no'); const first = !bad; bad = true;
    if (storm) { tEnd -= 10000; setTimeout(() => { if (!gone && tEnd > performance.now()) begin(); }, 450); return; }
    if (first && !used) { rate(0); if (trial) { err++; info(); if (err > 2) return failTrial(); } }
    T.textContent = 'Não é este'; X.textContent = 'Tenta outra vez, ou vê a solução.'; setTimeout(() => { if (gone) return; board.marks.bad = null; root.classList.remove('no'); const h = g.history({ verbose: true }).at(-1); board.sync(g.fen(), { last: h ? [h.from, h.to] : P.pre ? [P.pre.split('|')[1].slice(0, 2), P.pre.split('|')[1].slice(2, 4)] : null }); chk(); lock = false; }, 650);
  }
  // Regista o resultado desta posição, uma só vez: revisão espaçada e marcas do treino.
  function note(ok) { if (noted) return; noted = true; if (P.mis) review(P.mis, !!ok); if (dia) { S.dia.res[S.dia.i] = ok; S.dia.ok += ok; save(); info(); } }
  function rate(ok) { note(ok); if (P.mis) return touchDay(); if (storm) return; S.puz.n++; S.puz.seen[P.id] = 1; const ex = 1 / (1 + 10 ** ((P.r - S.puz.rating) / 400)), d = Math.round((S.puz.n - S.puz.base <= 20 ? 48 : 20) * (ok - ex)); if (mode !== 'trial') { S.puz.rating = Math.max(300, S.puz.rating + d); U.textContent = (d >= 0 ? '+' : '−') + Math.abs(d); } if (ok) S.puz.ok++; S.puz.streak = ok ? S.puz.streak + 1 : 0; S.puz.best = Math.max(S.puz.best, S.puz.streak); touchDay(); save(); if (S.puz.ok >= 50) ach('p50'); if (S.puz.ok >= 250) ach('p250'); info(); }
  function solved(sq) {
    lock = true; n++; if (storm) { okN++; info(); play('ok', .7); board.mark('good', [sq]); setTimeout(() => !gone && begin(), 260); return; }
    if (!bad && !used) rate(1); play('ok'); Native.haptic('win'); board.mark('good', [sq]); root.classList.add('ok'); T.textContent = bad || used ? 'Resolvido com ajuda' : ['Exato', 'Muito bem', 'Isso mesmo', 'Limpo'][Math.random() * 4 | 0]; X.textContent = P.th.map(t => THEMES[t]).filter(Boolean).join(' · ') + (P.r ? `${P.th.length ? ' · ' : ''}dificuldade ${P.r}` : '');
    note(0); if (dia) { S.dia.i++; save(); } if (P.mis) X.textContent = bad || used ? 'Amanhã volta a aparecer.' : P.mis.box >= 4 ? 'Aprendido. Já não volta.' : `Volta ${{ 1: 'amanhã', 2: 'daqui a 3 dias', 3: 'daqui a 8 dias' }[P.mis.box] || 'mais tarde'}, para ver se ficou.`; if (mode === 'daily') { S.puz.daily = today(); save(); } if (trial) { if (!bad) okN++; info(); if (okN >= 5) return winTrial(); }
    $('[data-a=hint]', root).hidden = $('[data-a=sol]', root).hidden = true; const b = $('[data-a=nx]', root); b.hidden = false; $('span', b).textContent = mode === 'daily' ? 'Mais puzzles' : dia && S.dia.i >= S.dia.q.length ? 'Terminar' : 'Seguinte';
  }
  function winTrial() { S.camp.trials[prm.rank] = 1; save(); play('win'); const s = sheet(`<div class="res win"><h2>Prova superada</h2><p class="mut">O caminho para ${esc(OPP[RANKS.find(r => r.n === prm.rank).opp[1][0]].name)} está aberto.</p><button class="btn" data-a="x">Voltar à campanha</button></div>`, { lock: true }); act(s, { x: () => { closeSheet(true); go('camp'); } }); }
  function failTrial() { lock = true; play('lose'); const s = sheet(`<div class="res lose"><h2>Ficou a meio</h2><p class="mut">Resolveste ${okN} de 5. As posições mudam na próxima tentativa.</p><div class="row"><button class="btn ghost" data-a="x">Sair</button><button class="btn" data-a="r">Tentar de novo</button></div></div>`, { lock: true }); act(s, { x: () => { closeSheet(true); back(); }, r: () => { closeSheet(true); swapTo('puzzle', prm); } }); }
  function empty() { $('.bw', root).hidden = true; $('.bar', root).hidden = true; T.textContent = 'Tudo limpo'; X.textContent = queue.length ? 'Já passaste por todos os teus erros.' : 'Não tens erros por rever. Joga mais partidas e volta cá.'; }
  // Treino do dia: até 3 erros teus na altura de rever, 2 puzzles do teu ponto fraco, o resto ao teu nível e o último mais difícil.
  function plan() {
    if (S.dia.d !== today()) {
      const m = due().slice(0, 3).map(m => ['m', m.id]), w = weakTheme(), u = [], add = (list, r) => { const p = pickNear(list.filter(p => !u.includes(p.id)), r, S.puz.seen); if (p) u.push(p.id); };
      if (w) for (let k = 0; k < 2; k++) add(PZ.filter(p => p.th.includes(w)), S.puz.rating); while (m.length + u.length < 5) add(PZ, S.puz.rating); add(PZ, S.puz.rating + 180);
      S.dia = { d: today(), q: [...m, ...u.map(id => ['p', id])], i: 0, ok: 0, res: [], done: false }; save();
    }
    return S.dia.i < S.dia.q.length;
  }
  function diaDone() {
    lock = true; const D = S.dia, first = !D.done, left = pending(), next = left.filter(m => m.due > Date.now()).sort((a, b) => a.due - b.due)[0];
    if (first) { D.done = true; S.dias++; save(); if (S.dias >= 7) ach('dia7'); play('win'); Native.haptic('win'); }
    const s = sheet(`<div class="res win"><h2>${D.ok} de ${D.q.length}</h2><p class="mut">${first ? 'Treino de hoje feito.' : 'Já fizeste o treino de hoje.'} ${S.dias} ${S.dias === 1 ? 'treino' : 'treinos'} no total.</p><div class="pips mid">${D.q.map((_, k) => `<i class="${D.res[k] ? 'on' : 'off'}"></i>`).join('')}</div><p>${next ? `Tens ${left.length} ${left.length === 1 ? 'erro' : 'erros'} em revisão. O próximo volta ${new Date(next.due).toDateString() === new Date(Date.now() + 864e5).toDateString() ? 'amanhã' : 'no dia ' + new Date(next.due).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })}.` : 'Joga uma partida: os teus erros entram no próximo treino.'}</p><div class="row"><button class="btn ghost" data-a="p">Mais puzzles</button><button class="btn" data-a="x">Fechar</button></div></div>`, { lock: true });
    act(s, { x: () => { closeSheet(true); back(); }, p: () => { closeSheet(true); swapTo('puzzle', { mode: 'rated' }); } });
  }
  function stormEnd() { gone = true; lock = true; clearInterval(tm); const rec = okN > S.puz.storm; if (rec) S.puz.storm = okN; S.puz.ok += okN; S.puz.n += okN; touchDay(); save(); if (okN >= 15) ach('storm15'); play(rec ? 'win' : 'draw'); const s = sheet(`<div class="res win"><h2>${okN}</h2><p class="mut">${rec ? 'Novo recorde.' : `Recorde: ${S.puz.storm}.`}</p><div class="row"><button class="btn ghost" data-a="x">Sair</button><button class="btn" data-a="r">Outra rajada</button></div></div>`, { lock: true }); act(s, { x: () => { closeSheet(true); back(); }, r: () => { closeSheet(true); swapTo('puzzle', prm); } }); }
  act(root, { back, nx: () => mode === 'daily' ? swapTo('puzzle', { mode: 'rated' }) : begin(), hint: () => { if (lock) return; used = true; hintN++; const u = P.sol[i]; board.mark('hint', [u.slice(0, 2)]); X.textContent = hintN > 1 ? `Vai para ${u.slice(2, 4)}.` : `Joga com ${PT[g.get(u.slice(0, 2)).type][1]} ${PT[g.get(u.slice(0, 2)).type][0]}.`; }, sol: () => { if (lock) return; if (!bad && !used) rate(0); if (trial && !bad) { err++; info(); if (err > 2) return failTrial(); } used = bad = true; lock = true; (function step() { if (gone) return; const m = g.move(mv(P.sol[i++])); board.marks.hint = null; board.sync(g.fen(), { last: [m.from, m.to], burst: !!m.captured }); play(m.captured ? 'capture' : 'move'); chk(); if (i < P.sol.length) setTimeout(step, 750); else solved(m.to); })(); } });
  return { el: root, hide: () => { gone = true; clearInterval(tm); }, show: async () => { await ready; if (gone) return; begin(); if (storm) { tEnd = performance.now() + 180000; tm = setInterval(() => { const l = (tEnd - performance.now()) / 1000; I.textContent = `${Math.floor(Math.max(0, l) / 60)}:${String(Math.floor(Math.max(0, l) % 60)).padStart(2, '0')}`; I.classList.toggle('low', l < 20); if (l <= 0) stormEnd(); }, 200); } } };
});
