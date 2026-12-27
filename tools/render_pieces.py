import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import bpy, math, time; from pieces import build; from scene import *
SETS={
 'ivory':  (dict(color=(.95,.84,.64),wood=(.86,.70,.47),rough=.34,coat=.45,scale=.7), dict(color=(.020,.018,.018),rough=.40,coat=.6)),
 'wood':   (dict(color=(.72,.46,.21),wood=(.50,.27,.09),rough=.32,coat=.8), dict(color=(.105,.045,.022),wood=(.028,.012,.008),rough=.28,coat=.8)),
 'metal':  (dict(color=(.86,.86,.88),rough=.17,metal=1), dict(color=(.36,.17,.07),rough=.20,metal=1)),
 'jade':   (dict(color=(.80,.86,.82),noise=(.62,.74,.68),rough=.12,coat=1,sss=.0,scale=1.2), dict(color=(.02,.12,.075),noise=(.008,.045,.03),rough=.12,coat=1,scale=1.4)),
}
def lights(dark):
    world((.55,.6,.7),.35 if dark else .42)
    area((-2.6,-3.2,3.6),(0,0,.7),1.6,150 if dark else 190,(1,.95,.88)); area((2.8,-1.2,2.0),(0,0,.8),1.0,110 if dark else 40,(.85,.92,1),sy=2.6)
    area((.6,2.8,2.6),(0,0,.9),2.0,240 if dark else 110,(1,.93,.85)); area((-3.0,1.2,1.2),(0,0,.7),.6,70 if dark else 14,(1,.9,.8),sy=2.4)
def go(out,sets,kinds,size,spp):
    for st in sets:
        for ci,c in enumerate('wb'):
            for k in kinds:
                reset(size,size,spp); lights(c=='b'); o=build(k); setmat(o,mat('m',**SETS[st][ci]))
                tilt=math.radians(13); H=dict(p=1.0,n=1.30,b=1.40,r=1.02,q=1.62,k=1.84)[k]; span=dict(p=1.38,n=1.52,b=1.62,r=1.42,q=1.80,k=2.02)[k]
                D=8; camera((0,-D*math.cos(tilt),H/2+D*math.sin(tilt)-.02),(0,0,H/2-.02),ortho=span)
                t=time.time(); shot(f'{out}/{st}_{c}{k}.png'); print('OK',st,c,k,round(time.time()-t,1),flush=True)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    go(a[0],a[1].split(','),a[2],int(a[3]),int(a[4]))
