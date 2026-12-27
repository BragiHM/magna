"""Contorno fino e sombra suave nos sprites, para se lerem em qualquer casa."""
import numpy as np; from PIL import Image; from scipy import ndimage as ndi
def dress(im,col):
    a=np.array(im).astype(float); al=a[...,3]/255; k=im.width/300; w=max(3,int(round(5*k))|1)
    ol=np.clip(ndi.gaussian_filter(ndi.maximum_filter(al,w),.9*k)*(.88 if col=='w' else .58),0,1); dx,dy=int(5*k),int(7*k)
    sh=np.zeros_like(al); s=ndi.gaussian_filter(al,7*k); sh[dy:,dx:]=s[:-dy,:-dx]*(.58 if col=='w' else .5); sh=np.maximum(sh,ol)
    oc=np.array([26,14,6] if col=='w' else [255,238,212]); shc=np.array([14,8,4]); m=np.clip(ol/np.maximum(sh,1e-6),0,1)[...,None]; b=m*oc+(1-m)*shc
    A=al+sh*(1-al); rgb=(a[...,:3]*al[...,None]+b*(sh*(1-al))[...,None])/np.maximum(A,1e-6)[...,None]; return Image.fromarray(np.dstack([rgb,A*255]).clip(0,255).astype('uint8'))
