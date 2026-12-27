"""Cor de parede de cada adversário (--w-*), tirada da metade direita da cena dele. Limita a luz para o texto claro se ler."""
import re,os,colorsys; from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','app'); p=R+'/css/app.css'; s=open(p).read()
for f in sorted(os.listdir(R+'/assets/cenas')):
    if not f.endswith('-m.webp'): continue
    i=f[:-7]; im=Image.open(f'{R}/assets/cenas/{f}').convert('RGB'); w,h=im.size; c=im.crop((int(w*.5),int(h*.12),w,int(h*.7))).resize((1,1),Image.BOX).getpixel((0,0))
    H,L,S=colorsys.rgb_to_hls(*[x/255 for x in c]); L=min(.40,max(.13,L)); S=min(.85,S*1.15); c=[round(x*255) for x in colorsys.hls_to_rgb(H,L,S)]
    s,n=re.subn(r'(--w-%s:)#[0-9a-f]+'%i,r'\g<1>#%02x%02x%02x'%tuple(c),s); assert n==1,(i,n); print(i,'#%02x%02x%02x'%tuple(c),end='  ')
open(p,'w').write(s)
