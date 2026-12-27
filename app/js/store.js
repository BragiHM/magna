// Estado persistente: localStorage + cópia nativa (sobrevive a limpezas do WebView).
import { Native } from './native.js';
const KEY = 'magna.v1';
const DEF = {
  v: 1, name: '', rating: 800, rated: 0, ratingHist: [], games: [], live: null, days: { last: '', streak: 0 },
  camp: { diff: 'casual', stars: {}, trials: {} }, puz: { rating: 900, n: 0, ok: 0, streak: 0, best: 0, storm: 0, seen: {}, daily: '' },
  mistakes: [], ach: {}, end: {}, lines: {}, coord: 0, wins: 0,
  run: null, runs: { n: 0, best: 0, won: 0 }, esc: 0, lend: {}, dia: { d: '', q: [], i: 0, ok: 0, res: [], done: false }, dias: 0, col: { got: {}, novo: [], ini: false },
  set: { board: 'nogueira', pieces: 'ivory', fxs: 'lascas', fx: true, mundo: true, sound: true, music: true, haptic: true, coach: true, evalbar: false, coords: true, dots: true, autoQueen: false, talk: true, unlockAll: false, zen: false },
  last: { opp: 'espelho', elo: 800, color: 'w', tc: 0, mode: 'bot' },
};
const merge = (d, s) => { if (typeof d !== 'object' || !d || Array.isArray(d)) return s === undefined ? d : s; const o = { ...d }; for (const k in s || {}) o[k] = k in d && d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) ? merge(d[k], s[k]) : s[k]; return o; };
let raw = null; try { raw = localStorage.getItem(KEY); } catch {} raw ||= Native.load();
export let S; try { S = merge(DEF, JSON.parse(raw || '{}')); } catch { S = merge(DEF, {}); }
// Erros guardados por versões anteriores entram na repetição espaçada.
const up = () => { for (const m of S.mistakes) if (m.box === undefined) { m.box = m.ok >= 2 ? 4 : m.ok || 0; m.due = 0; } }; up();
// Repetição espaçada: 1, 3, 8 e 21 dias. Ao quarto acerto seguido, está aprendido.
const GAPS = [1, 3, 8, 21], day = n => { const d = new Date(); d.setHours(4, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime(); };
export const due = () => S.mistakes.filter(m => m.box < 4 && m.due <= Date.now()), pending = () => S.mistakes.filter(m => m.box < 4);
export function review(m, clean) { if (!clean) { m.box = 0; m.due = day(1); } else if (m.due <= Date.now()) { m.due = day(GAPS[m.box]); m.box++; m.ok = m.box; } save(); }
let t = 0;
export function save(now) { clearTimeout(t); const w = () => { const j = JSON.stringify(S); try { localStorage.setItem(KEY, j); } catch {} Native.save(j); }; now ? w() : t = setTimeout(w, 250); }
export function importState(json) { const o = JSON.parse(json); if (!o || o.v !== 1) throw new Error('formato'); S = merge(DEF, o); up(); save(true); }
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function touchDay() { const d = today(); if (S.days.last === d) return; const y = new Date(); y.setDate(y.getDate() - 1); S.days.streak = S.days.last === today(y) ? S.days.streak + 1 : 1; S.days.last = d; save(); }
addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
