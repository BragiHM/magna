"""Folha de contacto dos conjuntos: folha.py <pasta> <saída.png> <conjuntos> <px>"""
import sys; from PIL import Image; import os
d,o,s,p=sys.argv[1],sys.argv[2],sys.argv[3].split(','),int(sys.argv[4]); W=Image.new('RGB',(12*p,len(s)*p),(0,0,0))
for j,n in enumerate(s):
    for i,k in enumerate(['wk','wq','wb','wn','wr','wp','bk','bq','bb','bn','br','bp']):
        W.paste((186,150,112) if (i+j)%2 else (96,62,40),(i*p,j*p,i*p+p,j*p+p)); f=f'{d}/{n}_{k}.png'
        if os.path.exists(f): im=Image.open(f).convert('RGBA').resize((p,p),Image.LANCZOS); W.paste(im,(i*p,j*p),im)
W.save(o)
