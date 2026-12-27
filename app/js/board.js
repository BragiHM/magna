// Tabuleiro: toque, arrasto, pré-lances, setas e animações no compositor (120 Hz).
import { S } from './store.js'; import { Native } from './native.js'; import { play, estrondo } from './sound.js';
import { PIECES, BOARDS, meuTema, peca, fig } from './mundos.js'; import { Fx, EF, calmo, foto, guardar, captura, rasto, xeque, coroar, mate } from './efeitos.js';
const F = 'abcdefgh';
export const parseFen = fen => { const o = {}; fen.split(' ')[0].split('/').forEach((row, r) => { let f = 0; for (const c of row) { if (c < '9') f += +c; else { o[F[f] + (8 - r)] = (c < 'a' ? 'w' : 'b') + c.toLowerCase(); f++; } } }); return o; };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Board {
  // cb: { mine(sq)->bool, targets(sq)->[{to,capture}], move(from,to,drag), premove(from,to)?, tap(sq)? }
  // tema: { b: tabuleiro, w/k: peças das brancas e das pretas, ew/ek: efeitos de cada lado }
  constructor(el, cb = {}, tema) {
    this.el = el; this.cb = cb; this.fixo = !!tema; this.T = tema || meuTema(); this.flip = false; this.pcs = {}; this.sel = null; this.marks = {}; this.locked = false;
    el.classList.add('board'); el.innerHTML = '<div class="bg"></div><div class="co"></div><div class="mk"></div><div class="ps"></div><svg class="ar" viewBox="0 0 8 8"></svg>';
    [this.bg, this.co, this.mk, this.ps, this.ar] = el.children; this.skin(); this.coords();
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.moveP(e)); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => this.up(e, t));
  }
  skin(tema) { if (tema) this.T = tema; else if (!this.fixo) this.T = meuTema(); const T = this.T; this.bg.style.backgroundImage = `url(assets/boards/${T.b}.webp)`; this.el.dataset.b = T.b; this.el.dataset.m = BOARDS[T.b][1]; for (const c of 'wb') this.el.dataset[c] = this.set(c); for (const k in this.pcs) this.img(this.pcs[k].el, this.pcs[k].t); }
  set(c) { return c === 'w' ? this.T.w : this.T.k; }
  src(t) { return peca(this.set(t[0]), t); }
  fig(t) { return fig(this.set(t[0]), t); }
  som(c) { return PIECES[this.set(c)][1]; }
  ef(c) { return c === 'w' ? this.T.ew : this.T.ek; }
  img(el, t) { el.style.background = this.src(t); }
  get e() { return this._e ||= new Fx(this.el, { my: 130 }); }
  // Deixa as imagens prontas para os efeitos não chegarem atrasados.
  prepara() { guardar([this.T.w, this.T.k]); for (const c of 'wb') for (const t of 'pnbrqk') foto(this.fig(c + t)); }
  meio(sq) { const s = this.el.offsetWidth / 8, [x, y] = this.xy(sq); return [(x + .5) * s, (y + .5) * s, s]; }
  coords() { this.co.innerHTML = S.set.coords ? [...'01234567'].map(i => { const f = this.flip ? 7 - i : +i, r = this.flip ? +i + 1 : 8 - i; return `<i class="f ${i % 2 ? 'l' : 'd'}" style="left:${i * 12.5}%">${F[f]}</i><i class="r ${i % 2 ? 'd' : 'l'}" style="top:${i * 12.5}%">${r}</i>`; }).join('') : ''; }
  setFlip(f) { if (this.flip === f) return; this.flip = f; this.coords(); for (const k in this.pcs) this.place(this.pcs[k].el, k); this.render(); }
  xy(sq) { const f = F.indexOf(sq[0]), r = +sq[1] - 1; return this.flip ? [7 - f, r] : [f, 7 - r]; }
  at(e) { const b = this.rect ||= this.el.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * 8), y = Math.floor((e.clientY - b.top) / b.height * 8); if (x < 0 || y < 0 || x > 7 || y > 7) return null; return this.flip ? F[7 - x] + (y + 1) : F[x] + (8 - y); }
  place(el, sq) { const [x, y] = this.xy(sq); el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
  make(t, sq) { const el = document.createElement('div'); el.className = 'pc ' + t; this.img(el, t); this.ps.append(el); this.place(el, sq); return { el, t }; }
  slide(el, from, to, dur) { const [a, b] = this.xy(from), [x, y] = this.xy(to); this.place(el, to); if (reduced() || !dur) return; el.style.zIndex = 5; const an = el.animate([{ transform: `translate(${a * 100}%,${b * 100}%) scale(1)` }, { transform: `translate(${(a + x) * 50}%,${(b + y) * 50 - 6}%) scale(1.09)`, offset: .45 }, { transform: `translate(${x * 100}%,${y * 100}%) scale(1)` }], { duration: dur, easing: 'cubic-bezier(.3,.1,.2,1)' }); an.onfinish = () => el.style.zIndex = ''; return an.finished.catch(() => {}); }
  // Sincroniza com qualquer posição, animando o que mudou. noAnim: casa de destino já colocada pelo dedo.
  sync(fen, { last, dur = 190, noAnim, burst } = {}) {
    const nw = parseFen(fen), old = this.pcs, add = [], gone = []; this.pcs = {}; let done;
    for (const k in old) nw[k] === old[k].t ? this.pcs[k] = old[k] : gone.push([k, old[k]]);
    for (const k in nw) if (!this.pcs[k]) add.push(k);
    const d = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) + Math.abs(a[1] - b[1]);
    if (last) add.sort((a, b) => (b === last[1]) - (a === last[1]));
    for (const k of add) { let c = gone.filter(g => g[1].t === nw[k]); c.sort((a, b) => last && k === last[1] ? (b[0] === last[0]) - (a[0] === last[0]) || d(a[0], k) - d(b[0], k) : d(a[0], k) - d(b[0], k)); if (c.length) { const g = c[0]; gone.splice(gone.indexOf(g), 1); this.pcs[k] = g[1]; done = this.slide(g[1].el, g[0], k, noAnim === k ? 0 : dur); } else { this.pcs[k] = this.make(nw[k], k); if (dur) this.pcs[k].el.animate([{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }], { duration: dur, easing: 'ease-out' }); } }
    const fx = burst && last && !calmo(), mv = last && this.pcs[last[1]], cor = mv?.t[0];
    if (fx && mv && dur && noAnim !== last[1]) { const [a, b, z] = this.meio(last[0]), [x, y] = this.meio(last[1]); rasto(this.e, this.ef(cor), a, b, x, y, z, dur / 1000, this.fig(mv.t)); }
    for (const [k, g] of gone) { const el = g.el; el.style.zIndex = 0; if (!dur || reduced()) { el.remove(); continue; } const cap = fx && mv && g.t[0] !== cor && !add.some(q => q !== last[1] && nw[q] === g.t);
      if (cap) { const dl = noAnim === last[1] ? 0 : dur * .62 / 1000, [x, y, z] = this.meio(k), [a, b] = this.meio(last[0]); captura(this.e, this.ef(cor), this.fig(g.t), x, y, z, { dl, dir: Math.atan2(y - b, x - a) }); setTimeout(estrondo, dl * 1000, EF[this.ef(cor)].som, .5); el.remove(); continue; }
      const isCap = last && k === last[1]; el.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: isCap ? .5 : .8 }], { duration: isCap ? 150 : 170, delay: isCap && noAnim !== k ? dur * .55 : 0, fill: 'both', easing: 'ease-in' }).onfinish = () => el.remove(); }
    if (last !== undefined) this.marks.last = last || null; this.sel = null; this.render(); return done || Promise.resolve();
  }
  xeque(sq, c) { if (!sq || calmo()) return; const [x, y, z] = this.meio(sq); xeque(this.e, this.ef(c), x, y, z); }
  coroa(sq, c) { if (calmo()) return; const [x, y, z] = this.meio(sq); coroar(this.e, this.ef(c), x, y, z); }
  mate(sq, c) { if (calmo()) return; const [x, y, z] = this.meio(sq); mate(this.e, this.ef(c), x, y, z); }
  // Entrada das peças: cada conjunto chega à sua maneira, das colunas do meio para fora.
  entra() { if (calmo()) return 0; let max = 0; for (const k in this.pcs) { const { el, t } = this.pcs[k], [x, y] = this.xy(k), modo = ENTRA[PIECES[this.set(t[0])][2]] || ENTRA.cair, cima = y < 4, d = Math.abs(x - 3.5) * 46 + (cima ? y : 7 - y) * 90 + (cima ? 0 : 60), [kf, ms, ease] = modo(el.style.transform, cima, x); el.animate(kf, { duration: ms, delay: d, easing: ease || 'linear', fill: 'backwards' }); max = Math.max(max, d + ms); } return max; }
  render() {
    const m = this.marks, out = []; const sq = (s, c) => { if (!s) return; const [x, y] = this.xy(s); out.push(`<b class="${c}" style="transform:translate(${x * 100}%,${y * 100}%)"></b>`); };
    m.last?.forEach(s => sq(s, 'last')); m.pre?.forEach(s => sq(s, 'pre')); m.hint?.forEach(s => sq(s, 'hint')); m.good?.forEach(s => sq(s, 'good')); m.bad?.forEach(s => sq(s, 'bad')); sq(m.check, 'chk'); sq(this.sel, 'sel');
    if (this.sel && S.set.dots) for (const t of this.tg || []) sq(t.to, t.capture ? 'ring' : 'dot'); sq(this.over, 'over'); this.mk.innerHTML = out.join('');
  }
  mark(k, v) { this.marks[k] = v; this.render(); }
  arrows(list) { this.ar.innerHTML = list.map(([a, b, c = 'jade']) => { const [x1, y1] = this.xy(a).map(v => v + .5), [x2, y2] = this.xy(b).map(v => v + .5), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, hx = x2 - ux * .38, hy = y2 - uy * .38, w = .085, W = .235; const P = (x, y, k) => `${x - uy * k},${y + ux * k}`; return `<polygon class="${c}" points="${P(x1 + ux * .25, y1 + uy * .25, w)} ${P(hx, hy, w)} ${P(hx, hy, W)} ${x2 + ux * .08},${y2 + uy * .08} ${P(hx, hy, -W)} ${P(hx, hy, -w)} ${P(x1 + ux * .25, y1 + uy * .25, -w)}"/>`; }).join(''); }
  select(sq) { this.sel = sq; this.tg = sq ? this.cb.targets?.(sq) || [] : []; this.render(); }
  down(e) {
    if (this.locked || !e.isPrimary) return; this.rect = null; const sq = this.at(e); if (!sq) return; if (this.cb.tap?.(sq)) return;
    if (this.sel && this.sel !== sq && this.tg.some(t => t.to === sq)) { const f = this.sel; this.select(null); this.cb.move(f, sq, false); return; }
    if (this.cb.mine?.(sq) && this.pcs[sq]) { this.was = this.sel === sq; if (!this.was) { this.select(sq); Native.haptic('select'); } this.dr = { sq, el: this.pcs[sq].el, x: e.clientX, y: e.clientY, on: false }; this.el.setPointerCapture(e.pointerId); }
    else { this.cb.cancel?.(); this.select(null); }
  }
  moveP(e) {
    const d = this.dr; if (!d) return; if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; d.on = true; d.el.classList.add('drag'); play('lift', .7, this.som(this.pcs[d.sq]?.t[0] || 'w')); }
    const b = this.rect ||= this.el.getBoundingClientRect(), s = b.width / 8, x = e.clientX - b.left - s / 2, y = e.clientY - b.top - s / 2; d.el.style.transform = `translate(${x}px,${y - s * .62}px) scale(1.7)`;
    const o = this.at(e), ov = o && this.tg.some(t => t.to === o) ? o : null; if (ov !== this.over) { this.over = ov; if (ov) Native.haptic('select'); this.render(); }
  }
  up(e, t) {
    const d = this.dr; if (!d) return; this.dr = null; this.over = null; if (!d.on) { if (this.was) this.select(null); return; }
    d.el.classList.remove('drag'); const sq = t === 'pointerup' ? this.at(e) : null;
    if (sq && this.tg.some(x => x.to === sq)) { this.place(d.el, sq); this.select(null); if (this.cb.move(d.sq, sq, true) === false) this.place(d.el, d.sq); }
    else { this.place(d.el, d.sq); d.el.animate([{ transform: `translate(${e.clientX - this.rect.left - this.rect.width / 16}px,${e.clientY - this.rect.top - this.rect.width / 8}px) scale(1.5)` }, {}], { duration: 160, easing: 'ease-out' }); this.render(); }
  }
  topple(sq) { const p = this.pcs[sq]; if (!p || reduced()) return; const [x, y] = this.xy(sq), t = `translate(${x * 100}%,${y * 100}%)`; p.el.style.transformOrigin = '50% 88%'; p.el.animate([{ transform: t + ' rotate(0)' }, { transform: t + ' rotate(-9deg)', offset: .2 }, { transform: t + ' rotate(86deg)', offset: .72 }, { transform: t + ' rotate(78deg)', offset: .86 }, { transform: t + ' rotate(84deg)' }], { duration: 900, delay: 250, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }); }
}
// t: posição final. Devolve [fotogramas, duração, curva].
const MOLA = 'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)', DECEL = 'cubic-bezier(.12,.8,.2,1)';
const ENTRA = {
  cair: t => [[{ transform: `${t} translateY(-190%) scale(1.25)`, opacity: 0 }, { transform: `${t} translateY(0) scale(1)`, opacity: 1, offset: .55, easing: 'ease-out' }, { transform: `${t} translateY(-9%) scale(1.02)`, offset: .75, easing: 'ease-in' }, { transform: `${t}` }], 420, 'cubic-bezier(.5,0,.9,.6)'],
  martelo: t => [[{ transform: `${t} translateY(-320%) scale(1.5)`, opacity: 0 }, { transform: `${t} translateY(0) scale(1.14,.82)`, opacity: 1, offset: .6, easing: 'ease-out' }, { transform: `${t}` }], 430, 'cubic-bezier(.7,0,1,.5)'],
  nascer: t => [[{ transform: `${t} translateY(30%) scale(.1)`, opacity: 0 }, { transform: t, opacity: 1 }], 720, MOLA],
  subir: t => [[{ transform: `${t} translateY(46%) scale(1,.02)`, opacity: 0 }, { transform: `${t} translateY(24%) scale(1,.5)`, opacity: 1, offset: .5 }, { transform: t }], 520, DECEL],
  rodar: t => [[{ transform: `${t} perspective(300px) rotateY(540deg) scale(.4)`, opacity: 0 }, { transform: `${t} perspective(300px) rotateY(0deg) scale(1)`, opacity: 1 }], 760, DECEL],
  rolar: (t, c, x) => [[{ transform: `${t} translateX(${x < 4 ? -420 : 420}%) rotate(${x < 4 ? -540 : 540}deg)`, opacity: 0 }, { transform: `${t} translateX(0) rotate(0deg)`, opacity: 1 }], 640, DECEL],
  correr: (t, c, x) => [[{ transform: `${t} translateX(${x < 4 ? -700 : 700}%) skewX(${x < 4 ? 30 : -30}deg)`, opacity: 0 }, { transform: `${t} translateX(${x < 4 ? 8 : -8}%) skewX(${x < 4 ? -9 : 9}deg)`, opacity: 1, offset: .7 }, { transform: `${t} translateX(0) skewX(0deg)` }], 460, DECEL],
  fantasma: t => [[{ transform: `${t} translateY(-22%) scale(1.3)`, opacity: 0, filter: 'blur(9px) brightness(2)' }, { transform: t, opacity: 1, filter: 'blur(0) brightness(1)' }], 760, 'ease-out'],
  derreter: t => [[{ transform: `${t} translateY(44%) scale(1.5,.06)`, opacity: 0 }, { transform: `${t} translateY(41%) scale(1.3,.14)`, opacity: 1, offset: .3 }, { transform: `${t} translateY(-6%) scale(.84,1.16)`, offset: .72 }, { transform: t }], 680, 'ease-in-out'],
  digital: t => [[{ transform: `${t} translateX(30%)`, opacity: 0, clipPath: 'inset(0 0 100% 0)', filter: 'brightness(4)' }, { transform: `${t} translateX(-14%)`, opacity: 1, clipPath: 'inset(0 0 55% 0)', filter: 'brightness(3)', offset: .4 }, { transform: `${t} translateX(6%)`, clipPath: 'inset(0 0 20% 0)', offset: .7 }, { transform: t, clipPath: 'inset(0 0 0 0)', filter: 'brightness(1)' }], 440, 'steps(9)'],
  imprimir: t => [[{ transform: t, clipPath: 'inset(100% 0 0 0)' }, { transform: t, clipPath: 'inset(0 0 0 0)' }], 700, 'steps(22)'],
};
