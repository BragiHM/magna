// Banda sonora: faixas em assets/musica, uma lista por ambiente. Sem faixas, não aparece nada em lado nenhum.
// lista.json: [{ "f": "ficheiro.mp3", "t": "Título", "onde": ["menu", "batalha"] }]
import { S } from './store.js'; import { load } from './engine.js';
let L = [], A = {}, cur = null, want = null, asked = false; const VOL = .55, TYPE = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', opus: 'audio/ogg' };
export const tracks = () => L;
const list = k => L.filter(t => t.onde.includes(k));
function sound(t) { return t.a ||= load('assets/musica/' + t.f).then(b => { const a = new Audio(URL.createObjectURL(new Blob([b], { type: TYPE[t.f.split('.').pop()] || 'audio/mpeg' }))); a.volume = 0; a.onended = () => { if (cur?.a === a) { A[cur.k] = (A[cur.k] + 1) % list(cur.k).length; const k = cur.k; cur = null; if (want === k) start(k); } }; return a; }); }
function fade(a, to, ms, end) { clearInterval(a.fd); const from = a.volume, t0 = performance.now(); a.fd = setInterval(() => { const x = Math.min(1, (performance.now() - t0) / ms); a.volume = from + (to - from) * x; if (x === 1) { clearInterval(a.fd); end?.(); } }, 40); }
function stop(ms = 700) { if (!cur) return; const a = cur.a; cur = null; fade(a, 0, ms, () => a.pause()); }
async function start(k) { const l = list(k); if (!l.length) return; A[k] ??= 0; const t = l[A[k] % l.length]; let a; try { a = await sound(t); } catch { return; } if (want !== k || (cur && cur.a === a) || document.hidden) return; stop(); cur = { k, a }; try { await a.play(); fade(a, VOL, 1400); } catch { if (cur?.a === a) cur = null; asked = true; } } // sem toque ainda: arranca no primeiro toque
// Escolhe o ambiente. null: silêncio (partidas normais, puzzles e análise pedem cabeça).
export function ambience(k) { want = S.set.music && L.length ? k : null; if (cur && cur.k === want) return; if (!want) return stop(); if (!list(want).length) { want = null; return stop(); } start(want); }
const MENU = ['home', 'camp', 'puz', 'train', 'me', 'setup', 'settings', 'expedicao', 'escada', 'lendas', 'raiox']; let last = null;
const pick = (n, p) => n === 'game' ? ((p?.resume ? S.live?.cfg : p?.cfg)?.mode === 'expedicao' ? 'batalha' : null) : MENU.includes(n) ? 'menu' : null;
export const refresh = () => ambience(last);
addEventListener('magna-ecra', e => { last = pick(e.detail.name, e.detail.params); refresh(); });
addEventListener('visibilitychange', () => { if (document.hidden) { cur?.a.pause(); } else if (cur) cur.a.play().catch(() => {}); else refresh(); });
addEventListener('pointerdown', () => { if (asked) { asked = false; refresh(); } }, { capture: true });
export const ready = load('assets/musica/lista.json').then(b => { L = JSON.parse(new TextDecoder().decode(b)); refresh(); }).catch(() => {});
