"""Máxima verosimilhança do Elo de cada nível, com as âncoras Stockfish UCI_Elo fixas."""
import json,glob,sys,math,numpy as np,collections
G=[json.loads(l) for f in glob.glob(sys.argv[1]+'/ladder*.jsonl') for l in open(f)]
P=sorted({g['w'] for g in G}|{g['b'] for g in G}); I={p:i for i,p in enumerate(P)}
fx=np.array([p.startswith('SF') for p in P]); e=np.array([float(p[2:]) if p.startswith('SF') else 300+int(p[1:])*200. for p in P]); e0=e.copy()
w=np.array([I[g['w']] for g in G]); b=np.array([I[g['b']] for g in G]); r=np.array([g['r'] for g in G]); H=30
for _ in range(20000):
    p=1/(1+10**((e[b]-e[w]-H)/400)); d=r-p; gr=np.bincount(w,d,len(P))-np.bincount(b,d,len(P))-(e-e0)*np.where(fx,.004,.00002); e+=gr*6; 
n=np.bincount(w,minlength=len(P))+np.bincount(b,minlength=len(P)); p=1/(1+10**((e[b]-e[w]-H)/400)); info=np.bincount(w,p*(1-p),len(P))+np.bincount(b,p*(1-p),len(P))
print(len(G),'jogos')
for q in sorted(P,key=lambda q:(q[:2]=='SF',int(q.lstrip('LSF')))): i=I[q]; print(f'{q:7} {e[i]:7.0f}  ±{400/math.log(10)/math.sqrt(info[i]+.01):4.0f}  n={n[i]}')
