"""Converte os pesos Maia (lc0 .pb.gz) para um binário compacto (int16 por tensor) já com o batch-norm fundido."""
import gzip, sys, json, re, struct, numpy as np
src, out = sys.argv[1], sys.argv[2]
sys.path.insert(0, src)
import net_pb2
def layer(l):
    a = np.frombuffer(l.params, dtype='<u2').astype(np.float64)
    return l.min_val + a/65535.0*(l.max_val-l.min_val)
def block(b, k):
    w = layer(b.weights); m = layer(b.bn_means); v = layer(b.bn_stddivs); g = layer(b.bn_gammas); be = layer(b.bn_betas)
    oc = len(m); w = w.reshape(oc, -1, k, k); g = g/np.sqrt(v+1e-5)
    return w*g[:,None,None,None], -g*m+be
hwio = lambda w: w.transpose(2,3,1,0)  # [ky][kx][in][out]
for n in (1100,1300,1500,1700,1900):
    net = net_pb2.Net(); net.ParseFromString(gzip.open(f'{src}/maia-{n}.pb.gz').read()); W = net.weights
    t = []
    w,b = block(W.input,3); t += [hwio(w), b]
    for r in W.residual:
        for c in (r.conv1, r.conv2):
            w,b = block(c,3); t += [hwio(w), b]
        t += [layer(r.se.w1), layer(r.se.b1), layer(r.se.w2), layer(r.se.b2)]
    w,b = block(W.policy1,3); t += [hwio(w), b]
    t += [hwio(layer(W.policy.weights).reshape(80,64,3,3)), layer(W.policy.biases)]
    with open(f'{out}/maia-{n}.bin','wb') as f:
        for a in t:
            a = a.ravel(); lo, hi = float(a.min()), float(a.max())
            q = np.round((a-lo)/((hi-lo) or 1)*65535).astype('<u2')
            f.write(struct.pack('<ff', lo, (hi-lo)/65535)); f.write(q.tobytes())
            if len(q)%2: f.write(b'\0\0')
        print(n, f.tell(), len(t))
bb = open(f'{src}/bitboard.cc').read(); moves = re.findall(r'"([a-h][1-8][a-h][1-8][qrb]?)"', bb[bb.index('kIdxToMove[] = {'):bb.index('};', bb.index('kIdxToMove[] = {'))])
pm = open(f'{src}/policy_map.h').read(); body = pm[pm.index('{', pm.index('kConvPolicyMap'))+1:pm.rindex('};')]
idx = [int(x) for x in re.findall(r'-?\d+', body)]
assert len(moves)==1858, len(moves)
assert len(idx)==73*64, len(idx)
inv = {moves[m]: i for i,m in enumerate(idx) if m>=0}
assert len(inv)==1858
json.dump(inv, open(f'{out}/policy.json','w'), separators=(',',':'))
