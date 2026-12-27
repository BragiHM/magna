// Stockfish em Web Worker (dois processos: adversário e análise) + redes Maia no fio principal.
import { initMaia, parseNet } from './maia.js';
const URL_SF = 'assets/engine/stockfish-19-lite-single.js';
export const load = async p => { const r = await fetch(p); if (!r.ok && r.status) throw new Error(p + ' ' + r.status); return r.arrayBuffer(); };

// Cópia em memória do motor: usada se o WebView não deixar o worker ler os ficheiros locais.
let blobUrl; const viaBlob = () => blobUrl ||= Promise.all([load(URL_SF), load(URL_SF.replace(/js$/, 'wasm'))]).then(([j, w]) => URL.createObjectURL(new Blob([j], { type: 'text/javascript' })) + '#' + encodeURIComponent(URL.createObjectURL(new Blob([w], { type: 'application/wasm' }))));
const late = (p, ms) => { let t; return Promise.race([p, new Promise((_, r) => { t = setTimeout(() => r(new Error('motor sem resposta')), ms); })]).finally(() => clearTimeout(t)); };

export class Engine {
  constructor(hash = 32, blob = false) { this.chain = Promise.resolve(); this.on = null; this.hash = hash; this.blob = blob; this.ready = this.boot(); }
  async boot() {
    for (let i = 0; ; i++) try { return await late(this.start(this.blob ? await viaBlob() : URL_SF), i ? 25000 : 9000); } catch (e) { this.w?.terminate(); this.on = null; if (i > 1) throw e; this.blob = !this.blob; }
  }
  async start(url) {
    const w = this.w = new Worker(url); let bad; const err = new Promise((_, r) => { bad = r; }); err.catch(() => {});
    w.onmessage = e => { const l = typeof e.data === 'string' ? e.data : ''; this.seen = performance.now(); for (const x of l.split('\n')) this.on?.(x.trim()); };
    w.onerror = e => { e.preventDefault?.(); bad(new Error(e.message || 'worker')); this.fail?.(new Error(e.message || 'worker')); };
    await Promise.race([err, this.until(['uci'], /^uciok/)]); this.cmd(`setoption name Hash value ${this.hash}`); await Promise.race([err, this.until(['isready'], /^readyok/)]);
  }
  cmd(c) { this.w.postMessage(c); }
  until(cmds, re, each) { return new Promise(r => { this.on = l => { each?.(l); if (re.test(l)) { this.on = null; r(l); } }; cmds.forEach(c => this.cmd(c)); }); }
  // Igual a until, mas falha se o motor deixar de responder durante 15 s (ou rebentar).
  guarded(cmds, re, each) {
    this.seen = performance.now(); let iv; const dead = new Promise((_, r) => { this.fail = r; iv = setInterval(() => { if (performance.now() - this.seen > 15000) r(new Error('motor parado')); }, 1000); });
    return Promise.race([dead, this.until(cmds, re, each)]).finally(() => { clearInterval(iv); this.fail = null; });
  }
  stop() { if (this.busy) this.cmd('stop'); }
  // Devolve linhas [{uci, pv, cp|mate, depth}] na perspetiva de quem joga. token.cancel aborta.
  analyse(fen, { depth, multipv = 1, moves, ms, nodes } = {}, token) {
    const job = async retry => {
      await this.ready; if (token?.cancel) return null;
      const L = {}; this.busy = true; if (token) token.stop = () => this.stop();
      const go = ['go', depth && `depth ${depth}`, ms && `movetime ${ms}`, nodes && `nodes ${nodes}`, moves && `searchmoves ${moves.join(' ')}`].filter(Boolean).join(' ');
      try {
        const bm = await this.guarded([`setoption name MultiPV value ${multipv}`, `position fen ${fen}`, go], /^bestmove/, l => {
          const m = l.match(/^info depth (\d+).* multipv (\d+) score (cp|mate) (-?\d+)(?! (?:upper|lower)bound).* pv (.+)/);
          if (m) { L[m[2]] = { depth: +m[1], uci: m[5].split(' ')[0], pv: m[5].split(' '), [m[3]]: +m[4] }; if (token?.info && m[2] === '1') token.info(L[1]); }
        });
        if (token?.cancel) return null; const out = Object.values(L); if (!out.length) out.push({ uci: bm.split(' ')[1], pv: [], cp: 0 }); return out;
      } catch (e) { this.w.terminate(); this.on = null; this.ready = this.boot(); if (retry === true) throw e; return job(true); } finally { this.busy = false; if (token) token.stop = null; }
    };
    const p = this.chain.then(() => job()); this.chain = p.catch(() => {}); return p;
  }
}
export const NET_IDS = [1100, 1300, 1500, 1700, 1900];
export const nets = {}; export let bot, ana;
let booting;
export function bootEngines() {
  return booting ||= (async () => {
    bot = new Engine(32); ana = new Engine(48);
    await initMaia(load); for (const n of NET_IDS) nets[n] = parseNet(await load(`assets/maia/maia-${n}.bin`));
    await bot.ready;
  })();
}
