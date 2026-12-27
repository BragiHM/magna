// Ponte para o Android. Num browser normal tudo degrada sem erros.
const A = globalThis.Android;
const call = (f, ...a) => { try { return A?.[f]?.(...a); } catch { return undefined; } };
export const Native = {
  is: !!A,
  haptic: k => { if (A) call('haptic', k); else navigator.vibrate?.({ tick: 4, move: 9, capture: 18, check: [12, 40, 12], win: [20, 60, 20, 60, 40], bad: [30, 40, 30], select: 3 }[k] || 8); },
  share: (title, text) => { if (A) call('share', title, text); else navigator.clipboard?.writeText(text); },
  awake: on => call('keepAwake', !!on),
  save: s => call('save', s), load: () => call('load') || null,
  exit: () => call('exit'), version: () => call('version') || 'web',
  copy: s => { if (A) call('copy', s); else navigator.clipboard?.writeText(s); },
  paste: () => call('paste') || '',
  // Atualizações do conteúdo do jogo (só existem a partir do APK 1.1)
  canUpdate: !!A?.checkUpdate, booted: () => call('booted'), checkUpdate: () => call('checkUpdate'), applyUpdate: () => call('applyUpdate'), getApk: () => call('getApk'),
};
