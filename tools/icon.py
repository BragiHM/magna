"""Ícone adaptativo: peão de marfim com sombra de dama numa parede iluminada."""
import sys, numpy as np; from PIL import Image, ImageFilter; from scipy import ndimage as ndi
src,out=sys.argv[1],sys.argv[2]; N=432*2
def sil(k): return Image.open(f'{src}/ivory_w{k}.png').convert('RGBA')
y,x=np.mgrid[0:N,0:N]/N
g=np.exp(-(((x-.60)/.42)**2+((y-.36)/.46)**2)); c0=np.array([58,28,14]); c1=np.array([232,150,72]); wall=c0+(c1-c0)*g[...,None]
fl=np.clip((y-.735)/.004,0,1)[...,None]; floor=np.array([34,18,10])+(np.array([150,88,44])-np.array([34,18,10]))*np.exp(-(((x-.5)/.5)**2+((y-.74)/.25)**2))[...,None]; bg=wall*(1-fl)+floor*fl
q=sil('q'); bb=q.getchannel('A').getbbox(); q=q.crop(bb).getchannel('A'); h=int(N*.525); q=q.resize((int(q.width*h/q.height*1.08),h),Image.LANCZOS); m=Image.new('L',(N,N)); m.paste(q,(int(N*.60-q.width/2),int(N*.742-h))); m=np.array(m.filter(ImageFilter.GaussianBlur(5)))/255.
bg=bg*(1-m[...,None]*.80)+np.array([16,8,5])*m[...,None]*.80
rng=np.random.default_rng(1); bg+=rng.normal(0,1.6,(N,N,1))
Image.fromarray(bg.clip(0,255).astype('uint8')).resize((432,432),Image.LANCZOS).save(f'{out}/drawable-xxxhdpi/ic_bg.png')
def fg(cx,base,H,shadow=True):
    p=sil('p'); p=p.crop(p.getchannel('A').getbbox()); p=p.resize((int(p.width*H/p.height),H),Image.LANCZOS); L=Image.new('RGBA',(N,N)); 
    if shadow:
        e=np.exp(-(((x-cx-.03)/.15)**2+((y-base+.004)/.022)**2)*1.3); sh=np.zeros((N,N,4)); sh[...,3]=e*185; sh[...,:3]=(12,6,3); L=Image.fromarray(sh.astype('uint8'))
    t=Image.new('RGBA',(N,N)); t.paste(p,(int(N*cx-p.width/2),int(N*base-H))); return Image.alpha_composite(L,t),t
f,t=fg(.41,.765,int(N*.375)); f.resize((432,432),Image.LANCZOS).save(f'{out}/drawable-xxxhdpi/ic_fg.png')
# monocromático: silhuetas
pa=np.array(t.getchannel('A'))/255.; pa2=ndi.binary_dilation(pa>.5,iterations=12); mono=np.maximum(pa,np.where(pa2,0,m)*.45); im=np.zeros((N,N,4)); im[...,:3]=255; im[...,3]=mono*255; Image.fromarray(im.astype('uint8')).resize((432,432),Image.LANCZOS).save(f'{out}/drawable-xxxhdpi/ic_mono.png')
# splash 288dp: círculo útil de 192dp
M=1152; s=Image.new('RGBA',(M,M)); p=sil('p'); p=p.crop(p.getchannel('A').getbbox()); H=430; p=p.resize((int(p.width*H/p.height),H),Image.LANCZOS); s.paste(p,(M//2-p.width//2,M//2-H//2)); s.save(f'{out}/drawable-xxxhdpi/splash.png')
b=Image.open(f'{out}/drawable-xxxhdpi/ic_bg.png').convert('RGBA'); ic=Image.alpha_composite(b,Image.open(f'{out}/drawable-xxxhdpi/ic_fg.png')); ic=ic.crop((72,72,360,360)); prev=Image.new('RGB',(900,300),(40,44,52)); mk=Image.new('L',(288,288)); from PIL import ImageDraw; ImageDraw.Draw(mk).rounded_rectangle((0,0,287,287),76,fill=255); prev.paste(ic,(6,6),mk); prev.paste(ic.resize((96,96),Image.LANCZOS),(330,100),mk.resize((96,96))); mo=Image.open(f'{out}/drawable-xxxhdpi/ic_mono.png').crop((72,72,360,360)); prev.paste((230,214,190),(500,6,788,294),mk); prev.paste((60,44,28),(500,6),mo.getchannel('A')); prev.save(sys.argv[3])
