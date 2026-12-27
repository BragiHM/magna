"""Leva os renders para a app: mundos_app.py <app/assets> <pastas de peças, tabuleiros (board_*) e cenas (c_*)...>
Cada conjunto fica numa folha 6x2 (pnbrqk; brancas em cima), para a atualização ter poucos ficheiros. Só refaz o que mudou. Várias pastas com a mesma peça: ganha a última."""
import sys, os; from multiprocessing import Pool; from PIL import Image; from vestir import dress
out=sys.argv[1]; K='pnbrqk'
def velho(src,*d): return any(not os.path.exists(x) or os.path.getmtime(x)<os.path.getmtime(src) for x in d)
def ler(src,s,t):
    im=Image.open(src).convert('RGBA')
    return im.resize((300,300),Image.NEAREST) if s=='pixel' else im if s=='flat' else dress(im,t[0]).resize((300,300),Image.LANCZOS)
def folha(a):
    s,L=a; d=f'{out}/pieces/{s}.webp'
    if not any(velho(f,d) for f in L.values()): return 0
    W=Image.new('RGBA',(1800,612))
    for t,f in L.items(): W.paste(ler(f,s,t),(K.index(t[1])*300,0 if t[0]=='w' else 312))
    W.save(d,lossless=True) if s=='pixel' else W.save(d,quality=88,method=4)
    return 1
def faz(src):
    f=os.path.basename(src)[:-4]
    if f.startswith('board_'):
        a=f'{out}/boards/{f[6:]}.webp'
        if velho(src,a): Image.open(src).convert('RGB').save(a,quality=82,method=4); return 1
    else:
        i=f[2:]; a,b=f'{out}/cenas/{i}.webp',f'{out}/cenas/{i}-m.webp'
        if velho(src,a,b): im=Image.open(src).convert('RGB').resize((1320,900),Image.LANCZOS); im.save(a,quality=84,method=4); im.resize((760,518),Image.LANCZOS).save(b,quality=82,method=4); return 1
    return 0
def minis():
    P=sorted(f[:-5] for f in os.listdir(f'{out}/pieces') if f[0]!='_' and f.endswith('.webp')); B=sorted(f[:-5] for f in os.listdir(f'{out}/boards') if f[0]!='_' and f.endswith('.webp')); n=200
    W=Image.new('RGBA',(len(P)*n,2*n+8)); X=Image.new('RGB',(len(B)*n,n))
    for i,s in enumerate(P):
        f=Image.open(f'{out}/pieces/{s}.webp').convert('RGBA'); W.paste(f.crop((1200,312,1500,612)).resize((n,n),Image.LANCZOS),(i*n,0)); W.paste(f.crop((300,0,600,300)).resize((n,n),Image.LANCZOS),(i*n,n+8))
    for i,s in enumerate(B): X.paste(Image.open(f'{out}/boards/{s}.webp').convert('RGB').crop((300,300,600,600)).resize((n,n),Image.LANCZOS),(i*n,0))
    W.save(f'{out}/pieces/_mini.webp',quality=86,method=4); X.save(f'{out}/boards/_mini.webp',quality=82,method=4); return len(P),len(B)
if __name__=='__main__':
    L={}; S={}
    for d in sys.argv[2:]:
        for f in sorted(os.listdir(d)):
            if not f.endswith('.png'): continue
            if f.startswith(('board_','c_')): L[f]=f'{d}/{f}'
            else: s,t=f[:-4].rsplit('_',1); S.setdefault(s,{})[t]=f'{d}/{f}'
    for d in ('boards','cenas','pieces'): os.makedirs(f'{out}/{d}',exist_ok=True)
    for s,x in S.items(): assert len(x)==12,(s,len(x))
    with Pool(3) as p: a=sum(p.imap_unordered(folha,S.items())); b=sum(p.imap_unordered(faz,L.values(),2))
    print(a,'conjuntos,',b,'imagens, miniaturas de',*minis())
