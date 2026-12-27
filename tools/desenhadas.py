"""Conjuntos desenhados: pixéis, giz e papel recortado. desenhadas.py <saída> <pasta com silhuetas (pf)>"""
import sys, os, math, numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as ndi
out,src=sys.argv[1],sys.argv[2]; T=340
# ---------- pixéis 20x20: X contorno, # corpo, + luz, - sombra, o friso ----------
PX={
'p':["","","","","","","       XXXXXX       ","      X++##--X      ","      X+####-X      ","      X+###--X      ","       X##--X       ","      XoooooX       ","       X+#-X        ","       X+#-X        ","      X+##--X       ","     X+###---X      ","    XooooooooX      ","   X+######---X     ","   XXXXXXXXXXXX     ",""],
'r':["","","","    XXX  XX  XXX    ","    X+X  XX  X-X    ","    X+XXX##XXX-X    ","    X+########-X    ","     XoooooooooX    ","      X+###--X      ","      X+###--X      ","      X+###--X      ","      X+###--X      ","      X+###--X      ","     X+####---X     ","    XooooooooooX    ","   X+########---X   ","   X+########---X   ","   XXXXXXXXXXXXXX   ","",""],
'n':["","","       XX  X        ","       X+XX#X       ","      X+####-X      ","     X+#####--X     ","    X+#X#####-oX    ","   X+########-oX    ","   X+#########-oX   ","   X##XX#####--oX   ","    XX  X+###--oX   ","       X+####--oX   ","      X+####---oX   ","      X+####---X    ","     X+####----X    ","    XoooooooooooX   ","   X+########---X   ","   XXXXXXXXXXXXXX   ","",""],
'b':["","         XX         ","        XooX        ","         XX         ","        X+-X        ","       X+#X-X       ","      X+#X#--X      ","      X+X###-X      ","      X+####-X      ","       X##--X       ","      XooooooX      ","       X+#-X        ","       X+#-X        ","       X+#--X       ","      X+##--X       ","     X+###---X      ","    XooooooooooX    ","   X+########---X   ","   XXXXXXXXXXXXXX   ",""],
'q':["","   X    XX    X     ","  XoX  XooX  XoX    ","   X    XX    X     ","   XX  X+-X  XX     ","   X+X X+-X X-X     ","   X+#X+##-X#-X     ","    X+######--X     ","    X+######-X      ","     X+####--X      ","     XooooooX       ","      X+##-X        ","      X+##-X        ","      X+##--X       ","     X+####--X      ","    X+#####---X     ","   XooooooooooX     ","  X+########---X    ","  XXXXXXXXXXXXXX    ",""],
'k':["         XX         ","        XooX        ","      XXXooXXX      ","      XooooooX      ","      XXXooXXX      ","    XXX XooX XXX    ","   X++#XXXXXX#--X   ","   X+####XX####-X   ","   X+##########-X   ","    X+########-X    ","     X+######-X     ","      XooooooX      ","      X+###--X      ","      X+###--X      ","     X+####---X     ","    X+######---X    ","   XoooooooooooooX  ","   X+##########--X  ","   XXXXXXXXXXXXXXX  ",""]}
PAL={'w':{'X':(58,40,36),'#':(238,224,190),'+':(255,250,232),'-':(196,168,128),'o':(226,108,60)},'b':{'X':(20,18,34),'#':(74,72,112),'+':(124,126,172),'-':(48,44,78),'o':(86,196,176)}}
def pixel(c,k):
    g=[(r+' '*20)[:20] for r in (PX[k]+['']*20)[:20]]; a=np.zeros((20,20,4),'uint8')
    for y,r in enumerate(g):
        for x,ch in enumerate(r):
            if ch in PAL[c]: a[y,x]=(*PAL[c][ch],255)
    al=a[...,3]>0; ys,xs=np.nonzero(al); dx=int(round(9.5-(xs.min()+xs.max())/2)); dy=18-ys.max(); a=np.roll(np.roll(a,dx,1),dy,0)
    if c=='b': # fio claro por fora, para se ler nas casas escuras
        al=a[...,3]>0; out_=ndi.binary_dilation(al)&~al; a[out_]=(150,150,186,255)
    return Image.fromarray(a).resize((T,T),Image.NEAREST)
def sil(c,k,st='ivory'):
    f=f'{src}/{st}_{c}{k}.png'; im=Image.open(f).convert('RGBA').resize((T,T),Image.LANCZOS); return im
def noise(seed,s): r=np.random.default_rng(seed); n=ndi.zoom(r.random((int(T/s)+3,)*2),s*1.1,order=1)[:T,:T]; return n
# ---------- giz ----------
def giz(c,k):
    im=sil(c,k); a=np.asarray(im,float); al=a[...,3]/255; L=(a[...,:3]@[.3,.59,.11])/255; sd=ord(k); wob=(noise(sd,26)-.5)*5; yy,xx=np.mgrid[0:T,0:T]; al=ndi.map_coordinates(al,[yy+wob,xx+(noise(sd+1,30)-.5)*5],order=1); L=ndi.map_coordinates(ndi.gaussian_filter(L,1.4),[yy+wob,xx],order=1)
    M=al>.5; d=ndi.distance_transform_edt(M); do=ndi.distance_transform_edt(~M); w=4.6+2.2*noise(sd+3,22); ln=np.clip((w-np.abs(d-3)*1.35)/2.2,0,1)*(M|(do<2)); g=np.hypot(ndi.sobel(ndi.gaussian_filter(L,1.6),0),ndi.sobel(ndi.gaussian_filter(L,1.6),1))*M; g/=np.percentile(g[M],97); inn=np.clip((g-.42)*2.2,0,1)*(d>8)
    gr=noise(sd+5,1.6)*.6+noise(sd+6,3.2)*.4; hat=np.clip(np.sin((xx+yy+wob*3)*math.pi/8.5)*.9+.15,0,1); ink=np.array([246,246,236] if c=='w' else [255,196,92]); base=np.array([206,212,202] if c=='w' else [26,44,38]); fill=.90 if c=='w' else .86
    dust=np.clip(.86+.26*(gr-.5)*2,0,1); w2=np.clip((w+2.4-np.abs(d-3.5)*1.2)/2.4,0,1)*(M|(do<2.5)); g2=np.clip((g-.62)*2.6,0,1)*(d>10)
    if c=='w':
        body=np.array([238,240,230]); rgb=body*(.93+.10*(gr[...,None]-.4)); dk=np.clip(g2*.8+np.clip(1-np.abs(d-11.5)/1.9,0,1)*M*.75,0,1)*np.clip((gr-.12)*2.6,0,1); rgb=rgb*(1-dk[...,None])+np.array([64,96,84])*dk[...,None]; A=np.clip(M*dust+w2*.4,0,1)
    else:
        line=np.clip(w2+g2*.8,0,1)*np.clip((gr-.10)*3.2,0,1); h=hat*np.clip((d-10)/4,0,1)*np.clip((gr-.35)*1.6,0,1)*.22; t=np.clip(line+h,0,1)[...,None]; rgb=np.array([18,34,30])*(1-t)+np.array([255,190,84])*t; A=np.clip(np.maximum(M*.95,line),0,1)
    return Image.fromarray(np.dstack([rgb,A*255]).clip(0,255).astype('uint8'))
# ---------- papel recortado ----------
def papel(c,k):
    im=sil(c,k,'ivory'); al=np.asarray(im)[...,3]/255.; al=ndi.gaussian_filter(al,1.6); n=noise(ord(k),1.4)*.5+noise(ord(k)+9,3)*.5; L=ndi.gaussian_filter((np.asarray(im,float)[...,:3]@[.3,.59,.11])/255,3)
    cs={'w':[(196,150,104),(222,188,146),(240,218,186),(252,242,224)],'b':[(26,34,58),(44,58,92),(70,90,130),(108,132,170)]}[c]; O=np.zeros((T,T,4))
    d=ndi.distance_transform_edt(al>.5); d=ndi.gaussian_filter(d,1.2)
    for i,(lv,cl) in enumerate(zip((0,8.5,18,29),cs)):
        m=np.clip((d-lv)/1.3,0,1) if lv else np.clip((al-.35)/.3,0,1)
        if m.max()<.2: break
        sh=np.zeros((T,T)); s=ndi.gaussian_filter(m,4.0); sh[6:,4:]=s[:-6,:-4]; sh*=.55
        if i: O[...,:3]=O[...,:3]*(1-(sh*(O[...,3]>0))[...,None])
        hi=np.clip(m-np.roll(np.roll(m,2,0),2,1),0,1); q=np.array(cl)*(.95+.10*n[...,None])+hi[...,None]*34; O[...,:3]=O[...,:3]*(1-m[...,None])+q*m[...,None]; O[...,3]=np.maximum(O[...,3],m)
    return Image.fromarray(np.dstack([O[...,:3],O[...,3]*255]).clip(0,255).astype('uint8'))
for c in 'wb':
    for k in 'pnbrqk': pixel(c,k).save(f'{out}/pixel_{c}{k}.png'); giz(c,k).save(f'{out}/giz_{c}{k}.png'); papel(c,k).save(f'{out}/papel_{c}{k}.png')
print('OK')
