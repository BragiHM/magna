// Coleção: a montra de tudo o que se pode ganhar, e a revelação do que se ganhou.
import { S, save } from './store.js'; import { Native } from './native.js'; import { play, estrondo } from './sound.js';
import { $, $$, el, ic, act, screen, go, back, head, toast, camadas } from './ui.js'; import { esc } from './san.js'; import { Board } from './board.js';
import { PIECES, BOARDS, FX, MUNDOS, TUDO, NOME, nomeMundo, mundoDe, regra, tenho, quantos, nome, conferir, meuTema, peca, pecaM, tabM } from './mundos.js'; import { Fx, EF, selo, calmo, clima } from './efeitos.js';
const FUNDO = { ivory: 'nogueira', flat: 'torneio', wood: 'preto', metal: 'ardosia', jade: 'marmore' }, SETK = { p: 'pieces', b: 'board', e: 'fxs' }, selos = {};
const selar = id => selos[id] ||= selo(id), url = u => `background-image:url(${u})`, par = id => FUNDO[id] || MUNDOS[mundoDe('p:' + id)][1];
// Miniatura de qualquer peça da coleção.
export const mini = k => { const id = k.slice(2); return k[0] === 'p' ? `<i class="mi" style="background:${tabM(par(id))}"><i style="background:${pecaM(id, 'bq')}"></i><i style="background:${pecaM(id, 'wn')}"></i></i>` : k[0] === 'b' ? `<i class="mi" style="background:${tabM(id)}"></i>` : `<i class="mi ef"><img src="${selar(id)}" alt=""></i>`; };
const usa = k => S.set[SETK[k[0]]] === k.slice(2), TIPO = { p: 'Peças', b: 'Tabuleiro', e: 'Efeito' };
export function vestir(...ks) { for (const k of ks) if (tenho(k)) S.set[SETK[k[0]]] = k.slice(2); save(); }
const POS = '8/8/1rnbqk2/2pp1p2/3P1P2/1RNBQK2/8/8 w - - 0 1', POS2 = '8/8/1rnbqk2/2pN1p2/3P1P2/1R1BQK2/8/8 b - - 0 1';

/* ---------- ecrã ---------- */
const ABAS = [['m', 'Mundos'], ['p', 'Peças'], ['b', 'Tabuleiros'], ['e', 'Efeitos']];
screen('colecao', prm => {
  let aba = prm.aba || 'm', ver = null, tm = 0, vivo = true; const novos = new Set(S.col.novo); if (S.col.novo.length) { S.col.novo = []; save(); }
  const root = el(`<section class="colec"><div class="fixo">${head('Coleção', `<span class="cnt"><b>${quantos()}</b> de ${TUDO.length}</span>`)}<div class="palco" data-a="demo"><div class="pb"></div></div><div class="leg" aria-live="polite"></div><div class="seg c4" role="tablist">${ABAS.map(a => `<button data-a="aba" data-v="${a[0]}">${a[1]}</button>`).join('')}</div></div><div class="pad vit"></div></section>`);
  const bd = new Board($('.pb', root), {}, meuTema()); bd.locked = true; bd.co.remove();
  const tema = () => { const t = meuTema(); if (ver) { const id = ver.slice(2); if (ver[0] === 'p') t.w = t.k = id; else if (ver[0] === 'b') t.b = id; else t.ew = t.ek = id; } return t; };
  const repor = ent => { clearTimeout(tm); bd.pcs = {}; bd.ps.replaceChildren(); bd.skin(tema()); bd.sync(POS, { dur: 0, last: null }); bd.prepara(); return ent ? bd.entra() : 0; };
  const demo = (esp = 0) => { clearTimeout(tm); tm = setTimeout(() => { if (!vivo) return; const T = bd.T; bd.sync(POS2, { last: ['c3', 'd5'], dur: 260, burst: true }); setTimeout(() => { if (!vivo) return; play('capture', .8, PIECES[T.w][1]); Native.haptic('capture'); }, 170); tm = setTimeout(() => vivo && repor(), 1900); }, esp); };
  const leg = () => { const k = ver, r = k && regra(k); $('.leg', root).innerHTML = k ? `<span><b>${nome(k)}</b><small>${tenho(k) ? 'Em uso' : r.t}</small></span>${tenho(k) ? ic('ok') : `<em>${r.v} de ${r.n}</em>`}` : `<span><b>${BOARDS[S.set.board][0]}</b><small>${PIECES[S.set.pieces][0]} e efeito ${FX[S.set.fxs]}</small></span>`; };
  const tile = k => { const ok = tenho(k), r = regra(k); return `<button class="tl ${ok ? '' : 'lk'} ${novos.has(k) ? 'nv' : ''}" data-a="i" data-v="${k}" aria-pressed="${usa(k)}">${mini(k)}${ok ? '' : ic('lock')}<b>${nome(k)}</b><small>${ok ? '' : `${r.v} de ${r.n}`}</small></button>`; };
  const cartao = m => { const ks = MUNDOS[m].map((id, i) => 'pbe'[i] + ':' + id), n = ks.filter(tenho).length, x = m[0] === 'x' && NOME[m]; return `<article class="mn ${n ? '' : 'z'}" style="--wall:${x ? '#1a1512' : `var(--w-${m})`}">${x ? `<div class="mx" style="${url(`assets/boards/${MUNDOS[m][1]}.webp`)}"></div><i class="mp a" style="background:${peca(MUNDOS[m][0], 'bk')}"></i><i class="mp b" style="background:${peca(MUNDOS[m][0], 'wn')}"></i>` : `<img src="assets/cenas/${m}-m.webp" alt="" loading="lazy">`}<div class="mt"><h2>${esc(nomeMundo(m))}</h2><div class="tri">${ks.map(k => `<button data-a="i" data-v="${k}" class="${tenho(k) ? '' : 'lk'} ${novos.has(k) ? 'nv' : ''}" aria-pressed="${usa(k)}" aria-label="${TIPO[k[0]]}: ${nome(k)}">${mini(k)}${tenho(k) ? '' : ic('lock')}</button>`).join('')}</div>${n ? `<button class="btn sm" data-a="tudo" data-v="${m}" ${ks.filter(tenho).every(usa) ? 'disabled' : ''}>${ks.filter(tenho).every(usa) ? 'Em uso' : n === 3 ? 'Usar tudo' : 'Usar'}</button>` : `<p>${regra(ks.reduce((a, b) => regra(a).n <= regra(b).n || a[0] === 'p' && !NOME[m] ? a : b)).t}</p>`}</div></article>`; };
  const lista = () => { const L = $('.vit', root), M = Object.keys(MUNDOS); L.innerHTML = aba === 'm' ? `<h3>Adversários</h3>${M.filter(m => !NOME[m]).map(cartao).join('')}<h3>Desafios</h3>${M.filter(m => NOME[m]).map(cartao).join('')}` : `<div class="gr3">${TUDO.filter(k => k[0] === aba).sort((a, b) => tenho(b) - tenho(a)).map(tile).join('')}</div>`; $$('[data-a=aba]', root).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === aba)); };
  const marca = () => { $$('[data-a=i]', root).forEach(b => { b.setAttribute('aria-pressed', usa(b.dataset.v)); b.classList.toggle('vendo', ver === b.dataset.v); }); };
  lista(); leg();
  return { el: act(root, { back, demo: () => demo(), aba: v => { aba = v; prm.aba = v; lista(); marca(); root.scrollTop = 0; },
    i: k => { novos.delete(k); ver = k; if (tenho(k)) vestir(k); else Native.haptic('bad'); const ms = repor(k[0] === 'p'); leg(); if (aba === 'm') { const y = root.scrollTop; lista(); root.scrollTop = y; } marca(); play('move', .8, PIECES[bd.T.w][1]); demo(k[0] === 'e' ? 120 : ms + 260); },
    tudo: m => { const ks = MUNDOS[m].map((id, i) => 'pbe'[i] + ':' + id).filter(tenho); vestir(...ks); ver = null; const y = root.scrollTop, ms = repor(true); lista(); root.scrollTop = y; leg(); play('castle', .8, PIECES[S.set.pieces][1]); demo(ms + 200); } }),
    show: () => { repor(true); if (!calmo()) demo(1500); }, hide: () => { vivo = false; clearTimeout(tm); } };
});

/* ---------- revelação ---------- */
let aberta = null;
// Bloco para o ecrã de resultado.
export const ganhos = ks => ks.length ? `<div class="gh">${ks.map(k => `<span>${mini(k)}<small>${TIPO[k[0]]}</small><b>${nome(k)}</b></span>`).join('')}</div>` : '';
export const revelando = () => aberta || Promise.resolve();
export function revelar() {
  if (aberta) return aberta; conferir(); const L = S.col.novo.filter(k => !(S.col.visto ||= {})[k]); if (!L.length) { save(); return Promise.resolve(); } L.forEach(k => S.col.visto[k] = 1); save();
  return aberta = new Promise(fim => {
    const antes = !S.col.ini && L.length > 3, o = el('<div class="rev" role="dialog" aria-modal="true"><div class="rl"></div><div class="rc"></div></div>'), fx = new Fx(o); S.col.ini = true; save(); document.body.append(o); let i = -1; const volta = () => fecha(); camadas.push(volta);
    const fecha = (f) => { if (o.classList.contains('out')) return; fecho = null; camadas.splice(camadas.indexOf(volta), 1); o.classList.add('out'); fx.amb = null; setTimeout(() => { o.remove(); fx.desliga(); }, 260); aberta = null; fim(); f?.(); };
    // Entrou-se num jogo por um atalho: sai da frente e guarda o que falta para a próxima.
    fecho = () => { if (i >= 0) L.slice(i + 1).forEach(k => delete S.col.visto[k]); else L.forEach(k => delete S.col.visto[k]); save(); fecha(); };
    const festa = id => { if (calmo()) return; const E = EF[id]; fx.tam(); o.style.setProperty('--ef', E.c); setTimeout(() => { if (!o.isConnected) return; E.p(fx, innerWidth / 2, innerHeight * .4, 96, 1.6); fx.aro(innerWidth / 2, innerHeight * .4, 40, innerWidth * .62, E.c, { w: 7, v: .8 }); clima(fx, id); }, 330); };
    const um = () => { if (++i >= L.length) return fecha(); const k = L[i], id = k.slice(2), m = mundoDe(k), ef = m ? MUNDOS[m][2] : 'lascas', c = $('.rc', o);
      c.innerHTML = `<div class="rp ${k[0]}">${k[0] === 'p' ? ['bk', 'wq', 'bn'].map((t, j) => `<i style="background:${peca(id, t)};--j:${j}"></i>`).join('') : k[0] === 'b' ? `<i style="${url(`assets/boards/${id}.webp`)}"></i>` : `<img src="${selar(id)}" alt="">`}</div><p>${{ p: 'Ganhaste peças novas', b: 'Ganhaste um tabuleiro', e: 'Ganhaste um efeito' }[k[0]]}</p><h2>${nome(k)}</h2><div class="row"><button class="btn ghost" data-a="g">Guardar</button><button class="btn" data-a="u">Usar já</button></div>${L.length > 1 ? `<small>${i + 1} de ${L.length}</small>` : ''}`;
      c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); fx.it.length = 0; festa(ef); play('novo'); if (k[0] !== 'b') setTimeout(() => estrondo(EF[ef].som, .5), 330); Native.haptic('win'); };
    if (L.length > 3) { const c = $('.rc', o); c.classList.add('mt3', 'in'); c.innerHTML = `<h2>${L.length} prémios novos</h2><p>${antes ? 'Com o que já jogaste, tinhas isto tudo à tua espera.' : 'Ganhaste isto tudo de uma vez.'}</p><div class="rg3">${L.slice(0, 12).map((k, j) => `<span style="--j:${j}">${mini(k)}<b>${nome(k)}</b></span>`).join('')}</div>${L.length > 12 ? `<small>E mais ${L.length - 12} na coleção.</small>` : ''}<div class="row"><button class="btn ghost" data-a="d">Depois</button><button class="btn" data-a="v">Ver a coleção</button></div>`; festa(MUNDOS[mundoDe(L.at(-1))]?.[2] || 'tesouro'); play('novo'); Native.haptic('win'); } else um();
    act(o, { g: um, u: () => { vestir(L[i]); play('move', 1, PIECES[S.set.pieces][1]); toast(`<b>${esc(nome(L[i]))}</b> em uso`, { ms: 1600 }); um(); }, d: () => fecha(), v: () => fecha(() => go('colecao')) });
  });
}
globalThis.__rev = revelar;
// Fora das partidas, mostra o que estiver por revelar.
let onde = '', esp = 0, fecho = null; const CALMOS = ['home', 'camp', 'puz', 'train', 'me', 'expedicao', 'escada', 'lendas'];
addEventListener('magna-ecra', e => { onde = e.detail.name; clearTimeout(esp); if (CALMOS.includes(onde)) esp = setTimeout(() => CALMOS.includes(onde) && revelar(), 380); else fecho?.(); });
