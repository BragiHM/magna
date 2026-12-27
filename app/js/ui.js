// Navegação, folhas inferiores, avisos e ícones.
import { Native } from './native.js'; import { esc } from './san.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const P = {
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8L16.2 9.500"/>', ring: '<circle cx="12" cy="12" r="9"/>',
  home: '<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>', camp: '<path d="M6 21V4m0 1h11l-2.5 3.5L17 12H6"/>', puz: '<path d="M10 4a2 2 0 1 1 4 0v2h5v5h-2a2 2 0 1 0 0 4h2v5h-5v-2a2 2 0 1 0-4 0v2H5v-5h2a2 2 0 1 0 0-4H5V6h5z"/>',
  train: '<path d="M3 9l9-4 9 4-9 4zM7 11v5c2.5 2.3 7.5 2.3 10 0v-5M21 9v6"/>', me: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', undo: '<path d="M9 7 4.5 11.5 9 16M5 11.500h9a5 5 0 0 1 0 10h-3" transform="translate(0 -2.5)"/>', hint: '<path d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.6 10.800c.9.7 1.1 1.4 1.1 2.200h5c0-.8.2-1.5 1.1-2.200A6 6 0 0 0 12 3z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', flag: '<path d="M6 21V4m0 1h11l-2.5 3.500L17 12H6"/>', flip: '<path d="M7 4v15m0 0-3-3m3 3 3-3M17 20V5m0 0-3 3m3-3 3 3"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z"/>',
  chart: '<path d="M4 19V5m0 14h16M7.5 15l3.5-5 3 3 5-7"/>', share: '<path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v7h14v-7"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.600l2.1 2.100m8.6 8.6 2.1 2.100M5.6 18.400l2.1-2.100m8.6-8.6 2.1-2.1"/>', half: '<path d="M8 12h8M5 5h14v14H5z"/>', first: '<path d="M6 5v14M18 5l-8 7 8 7"/>', bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>', star: '<path d="M12 3.500l2.6 5.5 6 .8-4.4 4.1 1.1 6L12 17l-5.3 2.9 1.1-6L3.4 9.800l6-.8z"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.600l1.4 1.4m10 10 1.4 1.4M5.6 18.400l1.4-1.4m10-10 1.4-1.400"/>', map: '<path d="M4 18c4 0 3-6 8-6s3-6 8-6"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="6" r="1.6"/>', ladder: '<path d="M8 3v18M16 3v18M8 7h8M8 12h8M8 17h8"/>', book: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.5 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>', scan: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16"/>',
  two: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 19c.4-3.6 2.6-5.5 5.5-5.500s5.1 1.9 5.5 5.500M15 14.200c3.4-.6 6 1.2 6.5 4.8"/>',
};
export const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
export const stars = (a = [], cls = '') => `<span class="stars ${cls}" aria-label="${a.filter(Boolean).length} de 3 estrelas">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${a[i] ? 'on' : ''}">${P.star}</svg>`).join('')}</span>`;

const reg = {}, stack = []; let cur = null;
export const screen = (n, f) => reg[n] = f;
export const TABS = ['home', 'camp', 'puz', 'train', 'me'];
const app = () => $('#app');
function swap(fn, dir) { const root = document.documentElement; root.dataset.dir = dir; if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return fn(); const t = document.startViewTransition(fn); t.finished.catch(() => {}); t.ready.catch(() => {}); return t.updateCallbackDone; }
function show(name, params, dir) {
  return swap(() => { closeSheet(true); cur?.hide?.(); const s = reg[name](params || {}); s.name = name; s.params = params; app().replaceChildren(s.el); s.el.classList.add('scr'); cur = s; s.show?.(); dispatchEvent(new CustomEvent('magna-ecra', { detail: { name, params } })); const tab = TABS.includes(name); $('#tabs').classList.toggle('off', !tab); $$('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.t === name ? 'page' : 'false')); if (params?.scroll) s.el.scrollTop = params.scroll; }, dir);
}
export function go(name, params) { if (cur) { if (TABS.includes(name)) stack.length = 0; else stack.push([cur.name, { ...cur.params, scroll: cur.el.scrollTop }]); } return show(name, params, TABS.includes(name) ? 'tab' : 'fwd'); }
export function swapTo(name, params) { return show(name, params, 'fwd'); }
export function back() { const p = stack.pop(); return p ? show(...p, 'back') : show('home', {}, 'back'); }
// Volta a um ecrã de modo sem o deixar repetido no histórico.
export function leaveTo(name, params = {}) { while (stack.length && stack.at(-1)[0] === name) stack.pop(); return show(name, params, 'back'); }
export function reset(...names) { stack.length = 0; names.forEach(n => stack.push(n)); }
// Camadas por cima de tudo (a revelação) tratam primeiro do botão voltar.
export const camadas = [];
export function handleBack() { if (camadas.length) { camadas.at(-1)(); return true; } if (sheetEl) { if (sheetEl.dataset.lock !== '1') closeSheet(); return true; } if (cur?.back) { cur.back(); return true; } if (stack.length) { back(); return true; } if (cur?.name !== 'home') { show('home', {}, 'back'); return true; } return false; }
globalThis.__back = () => handleBack();

let sheetEl = null, onClose = null;
export function sheet(html, { cls = '', lock, close } = {}) {
  closeSheet(true); sheetEl = el(`<div class="shw ${cls}"><div class="sh" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`); if (lock) sheetEl.dataset.lock = '1'; onClose = close; $('#over').append(sheetEl);
  const box = sheetEl.firstElementChild; let y0 = null, dy = 0; sheetEl.addEventListener('pointerdown', e => { if (e.target === sheetEl && !lock) closeSheet(); });
  if (!lock) { const g = box.firstElementChild; g.addEventListener('pointerdown', e => { y0 = e.clientY; g.setPointerCapture(e.pointerId); }); g.addEventListener('pointermove', e => { if (y0 !== null) { dy = Math.max(0, e.clientY - y0); box.style.transform = `translateY(${dy}px)`; } }); g.addEventListener('pointerup', () => { if (dy > 90) closeSheet(); else box.style.transform = ''; y0 = null; dy = 0; }); }
  return sheetEl;
}
export function closeSheet(now) { const s = sheetEl; if (!s) return; sheetEl = null; const f = onClose; onClose = null; if (now) s.remove(); else { s.classList.add('out'); setTimeout(() => s.remove(), 220); } f?.(); }
export function toast(html, { act, label, ms = 3200, cls = '' } = {}) { $('#toast').innerHTML = ''; const t = el(`<div class="toast ${cls}" role="status"><span>${html}</span>${label ? `<button>${esc(label)}</button>` : ''}</div>`); $('#toast').append(t); const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 200); }; const h = setTimeout(kill, ms); if (label) $('button', t).onclick = () => { clearTimeout(h); kill(); act(); }; return kill; }
export const ask = (title, text, yes, no = 'Cancelar') => new Promise(r => { let v = false; const s = sheet(`<h2>${title}</h2><p class="mut">${text}</p><div class="row"><button class="btn ghost" data-n>${no}</button><button class="btn" data-y>${yes}</button></div>`, { close: () => r(v) }); $('[data-n]', s).onclick = () => closeSheet(); $('[data-y]', s).onclick = () => { v = true; closeSheet(); }; });
// Cliques delegados: data-a="ação" data-v="valor"
export function act(root, map) { root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || !root.contains(b) || b.disabled) return; const f = map[b.dataset.a]; if (f) { Native.haptic('tick'); f(b.dataset.v, b, e); } }); return root; }
export const head = (t, right = '') => `<header class="top"><button class="ib" data-a="back" aria-label="Voltar">${ic('back')}</button><h1>${t}</h1><span class="sp">${right}</span></header>`;
