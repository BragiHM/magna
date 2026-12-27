// Tabuleiro: toque, arrasto, pré-lances, setas e animações no compositor (120 Hz).
import { S } from './store.js'; import { Native } from './native.js'; import { play } from './sound.js';
const F = 'abcdefgh';
export const parseFen = fen => { const o = {}; fen.split(' ')[0].split('/').forEach((row, r) => { let f = 0; for (const c of row) { if (c < '9') f += +c; else { o[F[f] + (8 - r)] = (c < 'a' ? 'w' : 'b') + c.toLowerCase(); f++; } } }); return o; };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Board {
  // cb: { mine(sq)->bool, targets(sq)->[{to,capture}], move(from,to,drag), premove(from,to)?, tap(sq)? }
  constructor(el, cb = {}) {
    this.el = el; this.cb = cb; this.flip = false; this.pcs = {}; this.sel = null; this.marks = {}; this.locked = false;
    el.classList.add('board'); el.innerHTML = '<div class="bg"></div><div class="co"></div><div class="mk"></div><div class="ps"></div><svg class="ar" viewBox="0 0 8 8"></svg><div class="fx"></div>';
    [this.bg, this.co, this.mk, this.ps, this.ar, this.fx] = el.children; this.skin(); this.coords();
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.moveP(e)); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => this.up(e, t));
  }
  skin() { this.bg.style.backgroundImage = `url(assets/boards/${S.set.board}.webp)`; this.el.dataset.p = S.set.pieces; this.el.dataset.b = S.set.board; for (const k in this.pcs) this.img(this.pcs[k].el, this.pcs[k].t); }
  img(el, t) { el.style.backgroundImage = `url(assets/pieces/${S.set.pieces}/${t}.webp)`; }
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
    for (const [k, g] of gone) { const el = g.el; el.style.zIndex = 0; if (!dur || reduced()) { el.remove(); continue; } const isCap = burst && last && k === last[1]; el.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: isCap ? .5 : .8 }], { duration: isCap ? 150 : 170, delay: isCap && noAnim !== k ? dur * .55 : 0, fill: 'both', easing: 'ease-in' }).onfinish = () => el.remove(); if (isCap) this.chips(k, g.t[0], noAnim === k ? 0 : dur * .7); }
    if (last !== undefined) this.marks.last = last || null; this.sel = null; this.render(); return done || Promise.resolve();
  }
  chips(sq, col, delay = 0) { if (reduced()) return; const [x, y] = this.xy(sq), n = 9; for (let i = 0; i < n; i++) { const c = document.createElement('i'); c.className = 'chip ' + col; c.style.left = x * 12.5 + 6.25 + '%'; c.style.top = y * 12.5 + 7 + '%'; this.fx.append(c); const a = Math.random() * 6.28, r = 18 + Math.random() * 30; c.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * .7 - 8}px) rotate(${Math.random() * 500}deg) scale(.2)`, opacity: 0 }], { duration: 380 + Math.random() * 220, delay, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).onfinish = () => c.remove(); } }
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
    const d = this.dr; if (!d) return; if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; d.on = true; d.el.classList.add('drag'); play('lift', .7); }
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
