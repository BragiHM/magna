import { spawn } from 'child_process';
const PATH = process.env.SF; // caminho para bin/stockfish-19-lite-single.js do pacote npm "stockfish"
export class SF {
  constructor() { this.p = spawn(process.execPath, [PATH], { stdio: 'pipe' }); this.buf = ''; this.wait = null; this.p.stdout.on('data', d => { this.buf += d; let i; while ((i = this.buf.indexOf('\n')) >= 0) { const l = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); this.on?.(l); } }); }
  cmd(c) { this.p.stdin.write(c + '\n'); }
  until(cmds, re, each) { return new Promise(r => { this.on = l => { each?.(l); if (re.test(l)) { this.on = null; r(l); } }; cmds.forEach(c => this.cmd(c)); }); }
  async init(opts = {}) { await this.until(['uci'], /^uciok/); for (const k in opts) this.cmd(`setoption name ${k} value ${opts[k]}`); await this.until(['isready'], /^readyok/); return this; }
  async analyse(fen, { depth = 10, multipv = 1, moves, ms, nodes } = {}) {
    const L = {}; const c = [`setoption name MultiPV value ${multipv}`, `position fen ${fen}`, `go ${depth ? 'depth ' + depth : ''} ${ms ? 'movetime ' + ms : ''} ${nodes ? 'nodes ' + nodes : ''} ${moves ? 'searchmoves ' + moves.join(' ') : ''}`];
    const bm = await this.until(c, /^bestmove/, l => { const m = l.match(/^info depth (\d+).* multipv (\d+) score (cp|mate) (-?\d+)(?! (?:upper|lower)bound).* pv (.+)/); if (m) L[m[2]] = { depth: +m[1], uci: m[5].split(' ')[0], pv: m[5].split(' '), [m[3]]: +m[4] }; });
    const out = Object.values(L); if (!out.length) out.push({ uci: bm.split(' ')[1], cp: 0 }); return out;
  }
  quit() { this.p.kill(); }
}
