import './screens.js'; import './game.js'; import './review.js'; import './puzzles.js'; import './training.js'; import './modos.js'; import './lendas.js'; import './raiox.js'; import './musica.js'; import './colecao.js';
import { $, $$, go, ic, toast, TABS } from './ui.js'; import { Native } from './native.js'; import { bootEngines } from './engine.js'; import { S, save } from './store.js'; import { esc } from './san.js';
const names = { home: 'Início', camp: 'Campanha', puz: 'Puzzles', train: 'Treino', me: 'Perfil' };
$('#tabs').innerHTML = TABS.map(t => `<button data-t="${t}">${ic(t)}<span>${names[t]}</span></button>`).join('');
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b && b.getAttribute('aria-current') !== 'page') { Native.haptic('tick'); go(b.dataset.t); } };
// Margens reais do ecrã (furo da câmara e barra de gestos), enviadas pelo Android em dp.
globalThis.__insets = (t, b) => { document.documentElement.style.setProperty('--st', t + 'px'); document.documentElement.style.setProperty('--sb', b + 'px'); };
if (globalThis.__ins) globalThis.__insets(...globalThis.__ins);
globalThis.__shortcut = a => { if (a === 'puzzle') go('puzzle', { mode: 'daily' }); else if (a === 'continuar') S.live ? go('game', { resume: true }) : go('setup'); else if (a === 'jogar') go('setup'); };
addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
if (!Native.is) addEventListener('keydown', e => { if (e.key === 'Escape') globalThis.__back(); });
// O Android avisa aqui quando há novidades. Nunca interrompe uma partida: sem toque, a versão entra na abertura seguinte.
globalThis.__upd = (s, name) => { globalThis.__updState = { s, name }; dispatchEvent(new CustomEvent('magna-upd', { detail: { s, name } })); if (s === 'pronta' && !$('.game') && !$('.pz') && !$('.settings')) toast(`<b>Versão ${esc(name)} pronta</b>`, { label: 'Atualizar', act: () => { save(true); Native.applyUpdate(); }, ms: 9000 }); };
await go('home'); document.body.dataset.ready = 1; Native.booted(); if (globalThis.__go) globalThis.__shortcut(globalThis.__go);
setTimeout(() => bootEngines().catch(e => console.error('motores', e)), 250);
