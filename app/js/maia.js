// Rede neuronal Maia (humana) em JS + WASM SIMD. Sem dependências.
const PIECES = 'pnbrqk';
let conv, mem, policyMap;

export async function initMaia(load) {
  const wasm = await WebAssembly.instantiate(await load('assets/maia/conv.wasm'), { env: { abort() {} } });
  conv = wasm.instance.exports.conv3; mem = wasm.instance.exports.memory;
  policyMap = JSON.parse(new TextDecoder().decode(await load('assets/maia/policy.json')));
}

// Cada rede ocupa ~2.4 MB em float32 na memória WASM.
let heap = 1 << 16;
const alloc = n => { const p = (heap + 15) & ~15; heap = p + n * 4; if (heap > mem.buffer.byteLength) mem.grow(Math.ceil((heap - mem.buffer.byteLength) / 65536) + 4); return p; };
let bufs;

export function parseNet(ab) {
  const dv = new DataView(ab); let off = 0;
  const tensor = n => {
    const lo = dv.getFloat32(off, true), st = dv.getFloat32(off + 4, true); off += 8;
    const p = alloc(n), a = new Float32Array(mem.buffer, p, n), q = new Uint16Array(ab, off, n);
    for (let i = 0; i < n; i++) a[i] = lo + q[i] * st;
    off += (n + (n & 1)) * 2; return p;
  };
  const cv = (i, o) => ({ w: tensor(9 * i * o), b: tensor(o), i, o });
  const net = { input: cv(112, 64), res: [] };
  for (let r = 0; r < 6; r++) net.res.push({ c1: cv(64, 64), c2: cv(64, 64), w1: tensor(512), b1: tensor(8), w2: tensor(1024), b2: tensor(128) });
  net.p1 = cv(64, 64); net.p2 = cv(64, 80);
  if (!bufs) bufs = { x: alloc(64 * 112), a: alloc(64 * 80), b: alloc(64 * 80), c: alloc(64 * 80) };
  return net;
}

// boards: do mais recente para o mais antigo, [{fen, rep}] até 8 posições
export function encode(boards, x) {
  x.fill(0);
  const cur = boards[0].fen.split(' '), black = cur[1] === 'b';
  boards.slice(0, 8).forEach((bd, h) => {
    const rows = bd.fen.split(' ', 1)[0].split('/'), base = h * 13;
    for (let r = 0; r < 8; r++) {
      let f = 0;
      for (const ch of rows[r]) {
        const cc = ch.charCodeAt(0);
        if (cc < 58) { f += cc - 48; continue; }
        const low = ch.toLowerCase(), white = ch !== low, ours = white !== black;
        const rank = black ? r : 7 - r;
        x[(rank * 8 + f) * 112 + base + PIECES.indexOf(low) + (ours ? 0 : 6)] = 1; f++;
      }
    }
    if (bd.rep) for (let s = 0; s < 64; s++) x[s * 112 + base + 12] = 1;
  });
  const c = cur[2], we = black ? 'qk' : 'QK', th = black ? 'QK' : 'qk', r50 = +cur[4] || 0;
  const p = [c.includes(we[0]), c.includes(we[1]), c.includes(th[0]), c.includes(th[1]), black, r50, 0, 1];
  for (let s = 0; s < 64; s++) for (let k = 0; k < 8; k++) x[s * 112 + 104 + k] = +p[k];
}

const mirror = m => m.replace(/[1-8]/g, d => 9 - d);

// Devolve [{uci, p}] ordenado, para os lances legais (uci) dados.
export function policy(net, boards, legal, { castle = 'king-rook' } = {}) {
  const black = boards[0].fen.split(' ')[1] === 'b';
  encode(boards, new Float32Array(mem.buffer, bufs.x, 64 * 112));
  let a = bufs.a, b = bufs.b; const c = bufs.c;
  const run = (l, i, o, relu) => conv(i, l.w, l.b, o, l.i, l.o, relu);
  run(net.input, bufs.x, a, 1);
  const pool = new Float32Array(64), h1 = new Float32Array(8), h2 = new Float32Array(128);
  for (const r of net.res) {
    run(r.c1, a, b, 1); run(r.c2, b, c, 0);
    const A = new Float32Array(mem.buffer, a, 4096), C = new Float32Array(mem.buffer, c, 4096);
    const W1 = new Float32Array(mem.buffer, r.w1, 512), B1 = new Float32Array(mem.buffer, r.b1, 8), W2 = new Float32Array(mem.buffer, r.w2, 1024), B2 = new Float32Array(mem.buffer, r.b2, 128);
    pool.fill(0); for (let s = 0; s < 64; s++) for (let k = 0; k < 64; k++) pool[k] += C[s * 64 + k];
    for (let j = 0; j < 8; j++) { let v = B1[j]; for (let k = 0; k < 64; k++) v += pool[k] / 64 * W1[j * 64 + k]; h1[j] = v > 0 ? v : 0; }
    for (let j = 0; j < 128; j++) { let v = B2[j]; for (let k = 0; k < 8; k++) v += h1[k] * W2[j * 8 + k]; h2[j] = v; }
    for (let k = 0; k < 64; k++) h2[k] = 1 / (1 + Math.exp(-h2[k]));
    for (let s = 0; s < 64; s++) for (let k = 0; k < 64; k++) { const i = s * 64 + k, v = A[i] + C[i] * h2[k] + h2[64 + k]; A[i] = v > 0 ? v : 0; }
  }
  run(net.p1, a, b, 1); run(net.p2, b, c, 0);
  const P = new Float32Array(mem.buffer, c, 64 * 80);
  const out = legal.map(uci => {
    let m = black ? mirror(uci) : uci;
    if (m.endsWith('n')) m = m.slice(0, 4); // promoção a cavalo é o índice base
    if (m === 'e1g1' && isKing(boards[0].fen, uci)) m = castle === 'king-rook' ? 'e1h1' : m;
    if (m === 'e1c1' && isKing(boards[0].fen, uci)) m = castle === 'king-rook' ? 'e1a1' : m;
    const i = policyMap[m]; const l = i === undefined ? -20 : P[(i & 63) * 80 + (i >> 6)];
    return { uci, l };
  });
  const mx = Math.max(...out.map(o => o.l)); let z = 0;
  for (const o of out) z += (o.p = Math.exp(o.l - mx));
  for (const o of out) o.p /= z;
  return out.sort((p, q) => q.p - p.p);
}
function isKing(fen, uci) {
  const rows = fen.split(' ', 1)[0].split('/'), row = rows[8 - +uci[1]]; let f = 0;
  for (const ch of row) { if (ch < '9') f += +ch; else { if (f === uci.charCodeAt(0) - 97) return ch === 'k' || ch === 'K'; f++; } }
  return false;
}
