"""Junta os puzzles gerados, remove repetidos e define a dificuldade. pack_puzzles.py <pasta> <saida> [ids a excluir, um por linha]"""
import json,glob,sys,math,hashlib,collections
seen=set(); O=[]
for f in sorted(glob.glob(sys.argv[1]+'/*.jsonl')):
    for l in open(f):
        try: p=json.loads(l)
        except ValueError: continue
        k=' '.join(p['fen'].split()[:2])
        if k in seen: continue
        seen.add(k); n=(len(p['sol'].split())+1)//2; lg=(790+130*n-p['r'])/350; h=int(hashlib.md5(k.encode()).hexdigest(),16); th=p['th'].split()
        r=740+95*n-360*lg-(130 if 'mate1' in th else 0)-(110 if 'hanging' in th else 0)+(h%121-60)
        O.append([hashlib.md5(k.encode()).hexdigest()[:6],p['fen'],p['pre'],p['sol'],int(max(400,min(2100,r))),p['th']])
drop={l.split()[0] for l in open(sys.argv[3]) if l.strip()} if len(sys.argv)>3 else set(); O=[p for p in O if p[0] not in drop]
O.sort(key=lambda p:p[4]); json.dump(O,open(sys.argv[2],'w'),separators=(',',':'))
R=[p[4] for p in O]; print(len(O),'puzzles', dict(collections.Counter(t for p in O for t in p[5].split())), [R[i*len(R)//10] for i in range(10)]+[R[-1]], 'hard',sum(p[4]>=1350 and ' ' in p[3] for p in O),'daily',sum(900<p[4]<1500 and ' ' in p[3] for p in O))
