"""Pós-processamento: contorno e sombra nos sprites, conjunto 2D, WebP dos tabuleiros e retratos."""
import sys, os, numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
def dress(im, col):
    a=np.array(im).astype(float); al=a[...,3]/255
    # contorno fino e escuro para separar da casa + sombra suave em baixo à direita
    ol=np.clip(ndi.gaussian_filter(ndi.maximum_filter(al,5),.9)*(.62 if col=='w' else .30),0,1)
    sh=np.zeros_like(al); s=ndi.gaussian_filter(al,7); sh[7:,5:]=s[:-7,:-5]*.42; sh=np.maximum(sh,ol)
    oc=np.array([26,14,6] if col=='w' else [255,236,205]); shc=np.array([14,8,4]); mix=(ol/(np.maximum(sh,1e-6)))[...,None]; base=np.clip(mix,0,1)*oc+(1-np.clip(mix,0,1))*shc
    A=al+sh*(1-al); rgb=(a[...,:3]*al[...,None]+base*(sh*(1-al))[...,None])/np.maximum(A,1e-6)[...,None]
    return Image.fromarray(np.dstack([rgb,A*255]).clip(0,255).astype('uint8'))
K='pnbrqk'
for st in ('ivory','wood','metal','jade'):
    os.makedirs(f'{out}/pieces/{st}',exist_ok=True)
    for c in 'wb':
        for k in K:
            f=f'{src}/{st}_{c}{k}.png'
            if os.path.exists(f): dress(Image.open(f),c).save(f'{out}/pieces/{st}/{c}{k}.webp',quality=90,method=6)
# conjunto 2D clássico: "cburnett" de Colin M.L. Burnett (GPLv2+), via lichess-org/lila
os.makedirs(f'{out}/pieces/flat',exist_ok=True)
for c in 'wb':
    for k in K: dress(Image.open(f'{src}/flat_{c}{k}.png').convert('RGBA'),c).save(f'{out}/pieces/flat/{c}{k}.webp',quality=92,method=6)
for b in ('nogueira','preto','marmore','ardosia','torneio','obsidiana'):
    f=f'{src}/board_{b}.png'
    if os.path.exists(f):
        im=Image.open(f).convert('RGB'); im.save(f'{out}/boards/{b}.webp',quality=90,method=6); im.crop((300,300,600,600)).resize((200,200),Image.LANCZOS).save(f'{out}/boards/{b}-t.webp',quality=86)
for f in os.listdir(src):
    if f.startswith('p_'): Image.open(f'{src}/{f}').convert('RGB').save(f'{out}/opp/{f[2:-4]}.webp',quality=88,method=6)
    if f=='hero.png': Image.open(f'{src}/{f}').convert('RGB').save(f'{out}/art/hero.webp',quality=88,method=6)
    if f.startswith('plank'): Image.open(f'{src}/{f}').convert('RGB').save(f'{out}/art/{f[:-4]}.webp',quality=86,method=6)
