// Convolução 3x3 em WASM SIMD. Layout: [casa][canal], pesos [ky][kx][in][out].
export function conv3(inp: usize, w: usize, b: usize, out: usize, ic: i32, oc: i32, relu: i32): void {
  const ob: usize = usize(oc) << 2;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const o = out + usize((r * 8 + c) * oc << 2);
    memory.copy(o, b, ob);
    for (let ky = 0; ky < 3; ky++) {
      const y = r + ky - 1; if (y < 0 || y > 7) continue;
      for (let kx = 0; kx < 3; kx++) {
        const x = c + kx - 1; if (x < 0 || x > 7) continue;
        let ip = inp + usize((y * 8 + x) * ic << 2);
        let wp = w + usize((ky * 3 + kx) * ic * oc << 2);
        for (let i = 0; i < ic; i++) {
          const v = load<f32>(ip); ip += 4;
          if (v != 0) {
            const vv = f32x4.splat(v);
            for (let j: usize = 0; j < ob; j += 16)
              v128.store(o + j, f32x4.add(v128.load(o + j), f32x4.mul(vv, v128.load(wp + j))));
          }
          wp += ob;
        }
      }
    }
    if (relu) { const z = f32x4.splat(0); for (let j: usize = 0; j < ob; j += 16) v128.store(o + j, f32x4.max(v128.load(o + j), z)); }
  }
}
