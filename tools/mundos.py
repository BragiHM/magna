"""Os mundos: materiais e estilos de cada conjunto de peças. mundos.py <saída> <conjuntos> <peças> <tamanho> <amostras>"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, math, time, numpy as np; from scene import reset, world, area, camera, shot; from formas import *
TMP=os.environ.get('MAGNA_TMP','/tmp')
class G: # pequenos atalhos para nós de material
    def __init__(s,name,**kw): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes['Principled BSDF']; s.p(**kw)
    def put(s,k,v):
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,k)
        elif isinstance(v,tuple) and k.type=='RGBA' and len(v)==3: k.default_value=(*v,1)
        else: k.default_value=v
    N=dict(col='Base Color',rough='Roughness',metal='Metallic',coat='Coat Weight',coatr='Coat Roughness',trans='Transmission Weight',ior='IOR',sss='Subsurface Weight',normal='Normal',emit='Emission Color',es='Emission Strength',film='Thin Film Thickness',sheen='Sheen Weight',spec='Specular IOR Level')
    def p(s,**kw):
        for k,v in kw.items(): s.put(s.b.inputs[s.N[k]],v)
        return s
    def n(s,t,ins=None,out=0,**pr):
        x=s.t.nodes.new('ShaderNode'+t)
        for k,v in pr.items(): setattr(x,k,v)
        for k,v in (ins or {}).items(): s.put(x.inputs[k],v)
        return x.outputs[out]
    def obj(s): return s.n('TexCoord',out='Object')
    def uv(s): return s.n('TexCoord',out='UV')
    def xf(s,v,sc=(1,1,1),loc=(0,0,0)): return s.n('Mapping',{0:v,'Scale':sc,'Location':loc})
    def noise(s,v,sc=3,det=6,dis=0,r=.55): return s.n('TexNoise',{'Vector':v,'Scale':sc,'Detail':det,'Distortion':dis,'Roughness':r})
    def vor(s,v,sc=5,feat='F1',out=0,rnd=1): x=s.t.nodes.new('ShaderNodeTexVoronoi'); x.feature=feat; s.put(x.inputs['Vector'],v); x.inputs['Scale'].default_value=sc; x.inputs['Randomness'].default_value=rnd; return x.outputs[out]
    def math(s,op,a,b=0,c_=0,clamp=False): return s.n('Math',{0:a,1:b,2:c_},operation=op,use_clamp=clamp)
    def ramp(s,fac,stops,mode='LINEAR'):
        x=s.t.nodes.new('ShaderNodeValToRGB'); s.put(x.inputs[0],fac); e=x.color_ramp.elements; x.color_ramp.interpolation=mode
        while len(e)<len(stops): e.new(.5)
        for i,(p,c_) in enumerate(stops): e[i].position=p; e[i].color=(*c_,1) if len(c_)==3 else c_
        return x.outputs[0]
    def bump(s,h,st=.3,d=.02,nrm=None): i={'Height':h,'Strength':st,'Distance':d}; i.update({'Normal':nrm} if nrm else {}); return s.n('Bump',i)
    def sep(s,v,ax): return s.n('SeparateXYZ',{0:v},out=ax)
def liso(col,rough=.3,**k): return G('m',col=col,rough=rough,**k).m
def metal(col,rough=.2,martelo=0,esc=9,risco=0):
    g=G('metal',col=col,rough=rough,metal=1.0)
    if martelo: g.p(normal=g.bump(g.vor(g.obj(),esc),martelo,.03))
    if risco: g.p(rough=g.ramp(g.noise(g.xf(g.obj(),(1,1,30)),6),[(.3,(rough*.6,)*3),(.7,(rough*1.6,)*3)]))
    return g.m
def ouro(r=.16): return metal((.93,.60,.20),r)
def brilho(col,s): return G('luz',col=(0,0,0),emit=col,es=s).m
def barro(a,b,rough=.6):
    g=G('barro',rough=rough); o=g.obj(); n=g.noise(o,3.2,8,.8); z=g.sep(o,2); g.p(col=g.ramp(n,[(.36,b),(.62,a)])); w=g.math('SINE',g.math('MULTIPLY_ADD',z,95,g.math('MULTIPLY',n,3))); g.p(normal=g.bump(g.noise(o,60,2),.12,.01,g.bump(w,.16,.012))); return g
def azulejo_tex(path,fundo,tinta,claro):
    from PIL import Image, ImageDraw
    if os.path.exists(path): return
    W,H=2400,1700; k=3; im=Image.new('RGB',(W,H),fundo); d=ImageDraw.Draw(im); py=lambda z:int(H-z*1000) # u: 0..1 em volta, z: 0..1.7
    def faixa(z,h,c_): d.rectangle((0,py(z+h),W,py(z)),fill=c_)
    def flor(cx,cy,r,c1,c2,n=8,E=1.9):
        for i in range(n):
            a=TAU*i/n; x,y=cx+math.cos(a)*r*.60*E,cy+math.sin(a)*r*.60; d.ellipse((x-r*.30*E,y-r*.30,x+r*.30*E,y+r*.30),fill=c1)
        d.ellipse((cx-r*.40*E,cy-r*.40,cx+r*.40*E,cy+r*.40),fill=c2); d.ellipse((cx-r*.2*E,cy-r*.2,cx+r*.2*E,cy+r*.2),fill=c1)
    def onda(z,h,n,c_,w=9): d.line([(x,py(z+h*math.sin(x/W*TAU*n))) for x in range(0,W+8,8)],fill=c_,width=w)
    for z in (.02,.215,.60,.80,.84,1.0,1.045,1.10): faixa(z,.016,tinta)
    for i in range(12): flor((i+.5)*W/12,py(.115),46,tinta,claro,8,1.5)
    n=5
    for i in range(n): # ramos e flores no fuste
        cx=(i+.5)*W/n
        for z in (.40,.70,.93): flor(cx+(W/n/2 if z==.70 else 0),py(z),92,tinta,claro)
        d.line([(cx+math.sin(t*9)*70,py(.27+t*.72)) for t in np.linspace(0,1,90)],fill=tinta,width=11)
        for t in np.linspace(.05,.95,11):
            x,y=cx+math.sin(t*9)*70,py(.27+t*.72); s=1 if int(t*20)%2 else -1; d.ellipse((x+s*48-38,y-13,x+s*48+38,y+13),fill=tinta)
    for z in np.arange(1.13,1.66,.11): onda(z,.018,12,tinta)
    for z in np.arange(1.185,1.66,.11):
        for i in range(24): cx=(i+.5)*W/24; d.ellipse((cx-12,py(z)-12,cx+12,py(z)+12),fill=tinta)
    im.save(path)
def azulejo_n(path,fundo,tinta,claro): # motivo plano para o cavalo (coordenadas x,z)
    from PIL import Image, ImageDraw
    if os.path.exists(path): return
    S=1400; im=Image.new('RGB',(S,S),fundo); d=ImageDraw.Draw(im); q=S/7
    for i in range(8):
        for j in range(8):
            cx,cy=i*q+(q/2 if j%2 else 0),j*q
            for a in range(4):
                b=a*TAU/4+TAU/8; d.ellipse((cx+math.cos(b)*q*.30-q*.13,cy+math.sin(b)*q*.30-q*.13,cx+math.cos(b)*q*.30+q*.13,cy+math.sin(b)*q*.30+q*.13),outline=tinta,width=11)
            d.ellipse((cx-q*.14,cy-q*.14,cx+q*.14,cy+q*.14),fill=tinta); d.ellipse((cx-q*.055,cy-q*.055,cx+q*.055,cy+q*.055),fill=claro); d.ellipse((cx+q*.46,cy-q*.05,cx+q*.56,cy+q*.05),fill=tinta)
    im.save(path)
def porcelana(lado,kind):
    a=dict(w=((248,247,242),(96,136,204),(236,190,84)),b=((9,26,84),(98,140,206),(240,196,92)))[lado]; f=f'{TMP}/az_{lado}{"n" if kind=="n" else ""}.png'; (azulejo_n if kind=='n' else azulejo_tex)(f,*a)
    g=G('porc',rough=.10,coat=1.0); im=bpy.data.images.load(f); x=g.t.nodes.new('ShaderNodeTexImage'); x.image=im; x.extension='REPEAT'; g.put(x.inputs[0],g.xf(g.uv(),(1,1/1.7,1)) if kind!='n' else g.uv()); g.p(col=x.outputs[0]); return g.m
def cortica(a,b,c_):
    g=G('cortica',rough=.85); o=g.obj(); v=g.vor(o,26); n=g.noise(o,14,6,.5); g.p(col=g.ramp(g.math('MULTIPLY_ADD',n,.75,g.math('MULTIPLY',v,.45)),[(.34,c_),(.48,b),(.66,a)])); g.p(normal=g.bump(g.math('ADD',v,n),.45,.02)); return g.m
def fibra(col,b): # fibra de carbono
    g=G('fibra',rough=.25,coat=1.0,coatr=.03); u=g.xf(g.uv(),(26,46,1)); g.p(col=g.n('TexChecker',{0:u,1:col,2:b,3:1.0})); return g.m
def tijolo(a,b,j,rough=.8):
    g=G('tijolo',rough=rough); u=g.xf(g.uv(),(5.0,5.6,1)); x=g.t.nodes.new('ShaderNodeTexBrick'); g.put(x.inputs['Vector'],u); g.put(x.inputs['Color1'],a); g.put(x.inputs['Color2'],b); g.put(x.inputs['Mortar'],j); x.inputs['Scale'].default_value=1.0; x.inputs['Mortar Size'].default_value=.030; x.inputs['Mortar Smooth'].default_value=.3; x.inputs['Brick Width'].default_value=.42; x.inputs['Row Height'].default_value=.42
    n=g.noise(g.obj(),11,8); g.p(col=g.n('Mix',{'Factor':.55,6:x.outputs[0],7:g.ramp(n,[(.3,tuple(q*.55 for q in a)),(.7,tuple(min(1,q*1.15) for q in a))])},out=2,data_type='RGBA')); g.p(normal=g.bump(n,.30,.02,g.bump(x.outputs[1],-.85,.03))); return g.m
def telha(col): g=G('telha',rough=.6); g.p(col=g.ramp(g.noise(g.obj(),12),[(.3,tuple(q*.5 for q in col)),(.7,col)])); w=g.math('SINE',g.math('MULTIPLY',g.sep(g.uv(),0),TAU*22)); g.p(normal=g.bump(w,.5,.02)); return g.m
def osso(a,b): g=G('osso',rough=.42,coat=.25); g.p(col=g.ramp(g.noise(g.xf(g.obj(),(6,6,1.2)),3,8,.7),[(.36,b),(.60,a)])); g.p(normal=g.bump(g.noise(g.obj(),18),.18,.015)); return g.m
def escamas(col,b,metal_=0,film=0,sc=(22,15)):
    g=G('escamas',rough=.16,coat=1.0,metal=metal_,film=film); u=g.xf(g.uv(),(sc[0],sc[1],1)); v=g.vor(u,1.0,rnd=.0); g.p(col=g.ramp(g.noise(g.obj(),3.4,6,1.4),[(.38,b),(.62,col)])); g.p(normal=g.bump(v,-.65,.03)); return g.m
def lava(base_,quente,forca,rough=.55,met=.9,esc=5.5,larg=.022):
    g=G('lava',metal=met); o=g.obj(); o2=g.n('VectorMath',{0:o,1:g.n('VectorMath',{0:g.n('TexNoise',{'Vector':o,'Scale':4.0},out=1),1:(.22,.22,.22)},operation='MULTIPLY')},operation='ADD'); e=g.vor(o2,esc,'DISTANCE_TO_EDGE'); n=g.noise(o,7,8); g.p(col=g.ramp(n,[(.35,tuple(q*.45 for q in base_)),(.65,base_)]),rough=rough)
    m=g.ramp(g.math('MULTIPLY',e,1.0),[(0,(1,1,1)),(larg,(.6,.6,.6)),(larg*2.6,(0,0,0))]); q=g.ramp(g.noise(o,2.4,3),[(.40,(0,0,0)),(.58,(1,1,1))]); g.p(emit=quente,es=g.math('MULTIPLY',g.math('MULTIPLY',m,q),forca)); g.p(normal=g.bump(g.vor(o,11),.35,.03,g.bump(e,.5,.02))); return g.m
def gelo(col,b,trans=.75,rough=.06):
    g=G('gelo',rough=rough,trans=trans,ior=1.31,coat=.6); n=g.noise(g.obj(),3,8,1.2); fr=g.n('LayerWeight',{'Blend':.42},out=1); g.p(col=g.n('Mix',{'Factor':fr,6:g.ramp(n,[(.36,b),(.62,col)]),7:tuple(min(1,q*.7+.28) for q in col)},out=2,data_type='RGBA')); g.p(normal=g.bump(n,.10,.03),emit=tuple(col),es=g.math('MULTIPLY',g.math('POWER',fr,3.0),.22)); return g.m
def marmore(a,b,rough=.1,sc=1.6,pos=(.44,.52)): g=G('marmore',rough=rough,coat=.8); g.p(col=g.ramp(g.noise(g.obj(),sc,10,2.6,.62),[(pos[0],b),(pos[1],a)])); return g.m
def camadas(a,b,rough=.32,met=.0,topo=1.5,passo=300): # impressão 3D: linhas de camada e filamento bicolor
    g=G('pla',rough=rough,coat=.3,metal=met); z=g.sep(g.obj(),2); g.p(col=g.ramp(g.math('DIVIDE',z,topo),[(.05,b),(.85,a)])); g.p(normal=g.bump(g.math('SINE',g.math('MULTIPLY',z,passo)),.55,.012)); return g.m
def opala(fundo,cores,trans,film,forca):
    g=G('opala',rough=.08,trans=trans,ior=1.45,coat=1.0,film=film); o=g.obj(); v=g.vor(g.xf(o,(1,1,1.3)),9,out=1); h=g.sep(v,0); c_=g.ramp(h,[(i/(len(cores)-1),q) for i,q in enumerate(cores)]); n=g.ramp(g.noise(o,3.6,5,1.0),[(.42,(0,0,0)),(.64,(forca,)*3)]); g.p(col=g.n('Mix',{'Factor':n,6:fundo,7:c_},out=2,data_type='RGBA')); return g.m
def acucar(col): g=G('acucar',col=col,rough=.55,sss=.0,sheen=.2); g.p(normal=g.bump(g.noise(g.obj(),90,3),.22,.01,g.bump(g.noise(g.obj(),5,3),.10,.03))); return g.m
def granulado(fundo,rough):
    g=G('granulado',rough=rough,coat=.4); o=g.obj(); x=g.vor(o,17); cor=g.vor(o,17,out=1); c_=g.ramp(g.sep(cor,0),[(0,(.90,.12,.22)),(.25,(.98,.62,.08)),(.5,(.12,.60,.75)),(.75,(.95,.35,.55)),(1,(.35,.70,.25))],'CONSTANT'); f=g.math('LESS_THAN',x,.30); g.p(col=g.n('Mix',{'Factor':f,6:fundo,7:c_},out=2,data_type='RGBA')); g.p(normal=g.bump(g.math('MINIMUM',x,.32),-.5,.03)); return g.m
def oleado(a,b,rough=.45): g=G('mad',rough=rough,coat=.3); g.p(col=g.ramp(g.noise(g.xf(g.obj(),(8,8,.9)),2.2,8,.6),[(.32,b),(.7,a)])); return g.m
# ---------- faixas de material ----------
def aneis(*rs): return lambda k,r,z,a,zn,zh,top: 1 if any(q0<=z<=q1 for q0,q1 in rs) else 0
def gola_(k,r,z,a,zn,zh,top): return 1 if (k!='r' and zn-.002<=z<=zh+.002) or (k=='r' and zn+.0<=z<=zn+.062) or .195<=z<=.247 else 0
def s_barro(k,r,z,a,zn,zh,top): return 1 if z<.10 or (zn-.01<z<zh+.01) else 0
def s_vento(k,r,z,a,zn,zh,top): return 1 if .055<z<.12 or .33<z<.36 or .39<z<.42 or (k!='r' and zn<=z<=zh) or (k=='r' and zn+.05<z<zn+.12) else 0
def s_torre(k,r,z,a,zn,zh,top):
    if k=='b' and z>zh+.265: return 1
    if k=='q' and z>zh+.435: return 2
    return 0
def s_deco(k,r,z,a,zn,zh,top): return 1 if (k!='r' and zn<=z<=zh) or .070<z<.080 or .130<z<.140 or .185<z<.25 or (z>zh+.02 and top-z<.10 and k in 'pb') or (k in 'qr' and top-z<(.16 if k=='q' else .005)) else 0
def s_neon(k,r,z,a,zn,zh,top): return 2 if .094<z<.126 or (k!='r' and zn+.01<z<zh+.036) or (k=='r' and zn<z<zn+.042) or (k in 'pr' and False) else 1 if z<.03 else 0
def s_doce(k,r,z,a,zn,zh,top): return 1 if (k!='r' and zn-.01<=z<=zh+.005) or .20<z<.25 or (k=='q' and z>zh+.46) or (k=='b' and z>zh+.45) else 2 if z<.10 else 0
def s_bau(k,r,z,a,zn,zh,top): return 0
def bauhaus(kind):
    """sólidos geométricos à maneira da Bauhaus: esfera, cone, cubo, cilindro"""
    B=dict(p=.36,b=.40,r=.40,q=.44,k=.44,n=.42)[kind]; L=lambda pts,slot=0,seg=144:turn('g',[(r,z) for r,z,*_ in pts],seg,None,False,lambda *a:slot)
    disc=L([(0,0),(B-.015,0),(B,.015),(B,.10),(B-.015,.115),(0,.115)]); o=[disc]
    def ball(R,z,slot): n=40; return L([(R*math.sin(math.pi*i/n),z-R*math.cos(math.pi*i/n)) for i in range(n+1)],slot)
    def cube(w,h,z,slot,rot=0,b=.02):
        x=poly('cubo',[(-w,0),(-w,h),(w,h),(w,0)],w,z,b,3,slot); x.rotation_euler=(0,0,math.radians(rot)); return x
    if kind=='p': o+=[L([(.13,.115),(.13,.42)]),L([(.17,.27),(.17,.33)],2),L([(0,.27),(.17,.27)],2),L([(.17,.33),(0,.33)],2),ball(.27,.62,1)]
    if kind=='r': o+=[cube(.27,.58,.115,0,24),cube(.275,.08,.695,2,24)]; 
    if kind=='r':
        for sx,sy in ((-1,-1),(1,-1),(-1,1),(1,1)): q=cube(.09,.20,.775,1,24); a=math.radians(24); x,y=sx*.18,sy*.18; q.location=(x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a),0); o.append(q)
    if kind=='b': x=L([(.33,.115),(.035,1.06),(0,1.06)],1); o+=[x,ball(.105,1.13,2)]; q=cut(x,.72,.10,38,.03); o.append(q)
    if kind=='q': o+=[L([(.10,.115),(.10,.56)]),L([(.06,.50),(.36,1.10),(.36,1.16),(0,1.16)],1),ball(.20,1.33,2)]
    if kind=='k': o+=[L([(.20,.115),(.20,.92),(0,.92)]),cube(.25,.40,.92,1,24),poly('cruz',[(-.045,0),(-.045,.12),(-.15,.12),(-.15,.21),(-.045,.21),(-.045,.33),(.045,.33),(.045,.21),(.15,.21),(.15,.12),(.045,.12),(.045,0)],.045,1.32,.006,2,2)]
    if kind=='n':
        arc=[(.24-.50*math.cos(t),.115+.58*math.sin(t)) for t in np.linspace(0,math.pi/2,24)]
        o+=[poly('n1',[(-.26,.115),(-.26,.30),(-.02,.52),(-.02,.60),(.28,.60),(.28,.115)],.13,0,.015,2,0),poly('n2',[(-.40,.60),(-.40,.80),(-.08,1.12),(.0,1.27),(.07,1.12)]+[(.07+.24*math.sin(t),.60+.50*math.cos(t)) for t in np.linspace(.12,math.pi/2,16)]+[(-.02,.60)],.13,0,.015,2,1)]; e=ball(.055,.86,2); e.location=(-.10,-.13,0); o.append(e)
    for x in o: x['peca']=kind
    return o
# ---------- os conjuntos: forma, [corpo, friso, brilho] das brancas e das pretas ----------
AZ=lambda l:(lambda k:[porcelana(l,k),liso((.95,.62,.20),.2,metal=1.0),liso((.02,.05,.2),.1)])
S={
 'barro':dict(st=dict(rstem='concavo',base='cupula',stem='jarra',gola='suave',head='bola',wob=.022,fat=1.10,coroa=(6,.07,.10),slot=s_barro,cavalo=dict(thick=1.18,modo='relevo'),cruz='pattee',slotcruz=0),
   w=lambda k:[barro((.88,.72,.50),(.74,.54,.33)).m,barro((.62,.23,.09),(.42,.13,.05)).m,liso((.05,.03,.02))],b=lambda k:[barro((.060,.053,.050),(.028,.025,.024),.40).m,barro((.44,.14,.06),(.28,.08,.03)).m,liso((.6,.2,.08))]),
 'azulejo':dict(st=dict(rstem='concavo',base='classica',stem='jarra',gola='classica',head='bola',slot=aneis((.196,.247)),fat=1.02),w=AZ('w'),b=AZ('b')),
 'cortica':dict(st=dict(base='cone',stem='conico',gola='bloco',head='gema',pol=8,rot=math.pi/8,slot=gola_,raw=1,cruz='reta',ameias=(4,.30,0),cavalo=dict(out='angular',modo='placa',mane=1)),
   w=lambda k:[cortica((.88,.58,.29),(.72,.42,.18),(.34,.17,.07)),oleado((.40,.44,.14),(.24,.28,.07)),liso((.1,.05,.02))],b=lambda k:[cortica((.17,.10,.065),(.085,.05,.034),(.02,.012,.01)),oleado((.62,.36,.13),(.42,.21,.07)),liso((.8,.6,.3))]),
 'relampago':dict(st=dict(peao=dict(head='esfera'),base='trompa',stem='fino',gola='lamina',head='gota',shear=.17,slot=s_vento,cruz='punhal',coroa=(5,.13,.05),ameias=(5,.25,.06),cavalo=dict(out='vento',shear=.17)),
   w=lambda k:[liso((.98,.66,.015),.12,coat=1.0),liso((.93,.93,.90),.15,coat=1.0),liso((.02,.02,.02))],b=lambda k:[fibra((.012,.012,.014),(.055,.055,.062)),liso((.98,.60,.01),.15,coat=1.0),brilho((1,.6,.05),3)]),
 'muralha':dict(st=dict(peao=dict(head='esfera',redonda=1,pre=None),base='plinto',stem='reto',gola='bloco',head='bloco',pol=4,rot=math.radians(20),slot=s_torre,raw=1,ameias=(8,.40,0),corte=False,cruz='reta',fat=.94,cavalo=dict(out='angular',modo='placa',mane=0,thick=1.15),slotcruz=2),
   w=lambda k:[tijolo((.92,.86,.74),(.80,.73,.60),(.46,.39,.28)),telha((.62,.20,.08)),ouro(.25)],b=lambda k:[tijolo((.021,.022,.027),(.011,.012,.015),(.060,.064,.072)),telha((.03,.20,.40)),ouro(.25)]),
 'latao':dict(st=dict(base='toros',stem='contas',gola='dupla',head='bola',slot=gola_,coroa=(10,.07,.04),cruz='pattee',ameias=(8,.30,0)),
   w=lambda k:[metal((.86,.60,.24),.17,risco=1),liso((.90,.85,.72),.25,coat=.6),liso((.02,.02,.02))],b=lambda k:[metal((.050,.085,.200),.22,risco=1),metal((.86,.56,.20),.18),metal((.9,.6,.2),.2)]),
 'rubi':dict(st=dict(base='degraus',stem='andares',gola='bloco',head='deco',raw=1,slot=s_deco,cruz='reta',coroa=(12,.07,.0),ameias=(8,.24,0),estrias=(16,.10),cavalo=dict(steps=6,out='classico',mane=1)),
   w=lambda k:[liso((.94,.80,.68),.22,coat=1.0,film=0.0),ouro(),liso((.45,.01,.03),.1)],b=lambda k:[G('rubi',col=(.62,.006,.035),rough=.04,trans=.45,ior=1.76,coat=1.0).m,ouro(),ouro()]),
 'gotico':dict(st=dict(peao=dict(head='esfera',redonda=1),base='gotica',stem='fino',gola='ponta',head='gota',pol=8,estrias=(8,.26),slot=lambda k,r,z,a,zn,zh,top:1 if (k!='r' and zn<=z<=zh) else 0,coroa=(6,.22,.02),ameias=(6,.30,.13),cruz='punhal',ang=25,cavalo=dict(out='espinhos',mane=1)),
   w=lambda k:[osso((.84,.77,.62),(.60,.50,.35)),metal((.72,.72,.74),.3),liso((.25,.0,.0))],b=lambda k:[metal((.050,.048,.054),.34,.22,14),metal((.42,.012,.020),.22),brilho((1,.05,.02),9)]),
 'serpente':dict(st=dict(base='classica',stem='conico',gola='classica',head='bola',lobos=(3,.30),twist=1.55,slot=gola_,coroa=(7,.12,.02),fat=1.0),
   w=lambda k:[escamas((.80,.86,.68),(.60,.70,.52),0,300),ouro(),liso((.02,.2,.1))],b=lambda k:[escamas((.012,.20,.105),(.004,.075,.045)),ouro(),brilho((1,.75,.1),5)]),
 'forja':dict(st=dict(peao=dict(head='esfera',rot=.26),base='plinto',stem='conico',gola='bloco',head='disco',pol=6,raw=1,slot=lambda k,r,z,a,zn,zh,top:1 if (k!='r' and zn-.002<=z<=zh) or .10<z<.135 else 0,cruz='reta',slotcruz=0,ameias=(6,.34,0),cavalo=dict(out='angular',modo='placa',mane=1),fat=1.02),
   w=lambda k:[metal((.84,.85,.88),.26,.42,12),metal((.50,.24,.09),.3,.4,14),brilho((1,.35,.05),4)],b=lambda k:[lava((.10,.085,.08),(1,.085,.004),9,larg=.016),metal((.055,.05,.05),.5,.5,14),brilho((1,.30,.03),14)]),
 'gelo':dict(st=dict(base='gema',stem='gema',gola='ponta',head='gema',seg=8,flat=True,raw=1,coroa=(4,.10,.0),ameias=(4,.5,0),fenda=.11,cruz='gema',slotcruz=0,ang=1,corte=False,cavalo=dict(facet=.0032,mane=0),amb='estudio'),
   w=lambda k:[gelo((.80,.95,1),(.42,.74,.96),.62,.03),liso((1,1,1),.1),liso((.05,.2,.5),.1)],b=lambda k:[gelo((.010,.060,.25),(.003,.014,.085),.35,.03),liso((.5,.8,1),.1),brilho((.4,.8,1),5)]),
 'trono':dict(st=dict(base='classica',stem='concavo',gola='dupla',head='bola',estrias=(14,.17),slot=lambda k,r,z,a,zn,zh,top:1 if gola_(k,r,z,a,zn,zh,top) or z<.012 or .073<z<.112 or (k in 'qk' and top-z<(.24 if k=='q' else .165)) or (k=='r' and z>zn+.13) or (k=='b' and top-z<.105) else 0,coroa=(9,.13,.05),fat=1.03,ameias=(8,.30,0)),
   w=lambda k:[marmore((.93,.91,.86),(.62,.58,.52),.10,1.5,(.36,.46)),ouro(),liso((.02,.02,.02))],b=lambda k:[marmore((.012,.011,.013),(.10,.085,.06),.05,1.7,(.36,.42)),ouro(),brilho((1,.7,.2),4)]),
 'mercurio':dict(st=dict(peao=dict(head='esfera'),base='trompa',stem='concavo',gola='suave',head='gota',coroa=(5,.09,.06),corte=True,cruz='gema',slotcruz=0,ang=180,cavalo=dict(modo='liso',mane=0),fat=1.02,amb='estudio'),
   w=lambda k:[metal((.97,.97,.98),.05)]*3,b=lambda k:[metal((.13,.14,.18),.05)]*3),
 'circuito':dict(st=dict(peao=dict(head='esfera'),base='disco',stem='reto',gola='bloco',head='disco',raw=1,slot=s_neon,cruz='reta',slotcruz=2,coroa=(6,.13,.06),ameias=(4,.30,0),cavalo=dict(out='angular',modo='placa',mane=1)),
   w=lambda k:[liso((.86,.88,.90),.35),liso((.4,.45,.5),.3,metal=1.0),brilho((.0,.42,.95),2.6)],b=lambda k:[liso((.020,.022,.028),.28,coat=.6),liso((.03,.03,.04),.3,metal=1.0),brilho((1,.008,.13),2.8)]),
 'bauhaus':dict(st=dict(custom=bauhaus),w=lambda k:[liso((.88,.80,.66),.45,coat=.2),liso(dict(p=(.95,.62,.05),r=(.80,.07,.04),b=(.05,.20,.62),q=(.80,.07,.04),k=(.95,.62,.05),n=(.05,.20,.62))[k],.35,coat=.4),liso(dict(p=(.8,.1,.1),r=(.9,.6,.1),b=(.85,.08,.05),q=(.95,.65,.05),k=(.05,.20,.62),n=(.95,.65,.05))[k],.35,coat=.4)],
   b=lambda k:[liso((.022,.022,.025),.42,coat=.3),liso((.045,.045,.052),.30,coat=.6),liso(dict(p=(.8,.05,.03),r=(.80,.05,.03),b=(.90,.50,.02),q=(.80,.05,.03),k=(.90,.50,.02),n=(.90,.50,.02))[k],.35,coat=.4)]),
 'filamento':dict(st=dict(rstem='concavo',base='cone',stem='jarra',gola='lamina',head='bola',pol=7,twist=.55,ang=20,cruz='reta',slotcruz=0,ameias=(6,.28,0),cavalo=dict(facet=.0035,mane=0),coroa=(7,.08,.05)),
   w=lambda k:[camadas((.98,.80,.55),(.95,.42,.45),.28,.25,dict(p=.95,r=1.0,n=1.3).get(k,1.6))]*3,b=lambda k:[camadas((.03,.24,.36),(.13,.02,.30),.28,.35,dict(p=.95,r=1.0,n=1.3).get(k,1.6))]*3),
 'opala':dict(st=dict(base='classica',stem='concavo',gola='classica',head='bola',slot=gola_,coroa=(8,.10,.05)),
   w=lambda k:[opala((.74,.80,.86),[(.98,.42,.52),(.36,.80,.98),(.98,.86,.40),(.46,.52,1),(.36,.96,.66)],.15,380,1.0),metal((.93,.74,.66),.18),liso((.3,.3,.5))],b=lambda k:[opala((.012,.014,.040),[(.9,.05,.20),(.02,.35,.9),(.02,.65,.35),(.85,.45,.02),(.35,.05,.8)],.0,300,.62),metal((.93,.74,.66),.18),brilho((.3,.9,1),4)]),
 'doce':dict(st=dict(rstem='concavo',base='cupula',stem='jarra',gola='suave',head='bola',estrias=(12,.16),slot=s_doce,fat=1.08,coroa=(8,.08,.09),cruz='pattee',slotcruz=1),
   w=lambda k:[acucar((.97,.92,.84)),liso((.93,.30,.40),.25,coat=.8),granulado((.96,.90,.80),.4)],b=lambda k:[liso((.105,.040,.018),.24,coat=.6),liso((.86,.46,.10),.18,coat=1.0),granulado((.09,.032,.015),.3)]),
}
FILL=dict(p=.76,n=.87,b=.90,r=.80,q=.945,k=.965)
def estudio(forca): # ambiente de estúdio para metais e gelo: chão claro, horizonte escuro, teto claro
    w=bpy.context.scene.world; t=w.node_tree; b=t.nodes['Background']; c_=t.nodes.new('ShaderNodeTexCoord'); x=t.nodes.new('ShaderNodeSeparateXYZ'); m=t.nodes.new('ShaderNodeMapRange'); r=t.nodes.new('ShaderNodeValToRGB'); m.inputs[1].default_value=-1; m.inputs[2].default_value=1
    t.links.new(c_.outputs['Generated'],x.inputs[0]); t.links.new(x.outputs[2],m.inputs[0]); t.links.new(m.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs[0]); e=r.color_ramp.elements
    P=[(0,(.55,.52,.50)),(.40,(.90,.90,.92)),(.47,(.02,.02,.03)),(.53,(.05,.06,.08)),(.60,(.75,.82,.95)),(.80,(1,1,1)),(1,(.35,.40,.50))]
    while len(e)<len(P): e.new(.5)
    for q,(p,k) in zip(e,P): q.position=p; q.color=(*k,1)
    b.inputs[1].default_value=forca
def lights(dark):
    world((.55,.6,.7),.38 if dark else .28)
    area((-2.6,-3.2,3.6),(0,0,.7),1.6,165 if dark else 105,(1,.95,.88)); area((2.8,-1.2,2.0),(0,0,.8),1.0,100 if dark else 36,(.75,.86,1),sy=2.6)
    area((.6,2.8,2.6),(0,0,.9),2.0,200 if dark else 70,(1,.93,.85)); area((-3.0,1.2,1.2),(0,0,.7),.6,75 if dark else 14,(1,.9,.8),sy=2.4)
def paint(objs,mats):
    for x in objs:
        if x.get('aux'): continue
        idx=np.zeros(len(x.data.polygons),'i'); x.data.polygons.foreach_get('material_index',idx); x.data.materials.clear()
        for m in mats: x.data.materials.append(m)
        x.data.polygons.foreach_set('material_index',idx)
def bounds(objs):
    dg=bpy.context.evaluated_depsgraph_get(); P=[]
    for x in objs:
        if x.get('aux'): continue
        e=x.evaluated_get(dg); me=e.to_mesh(); v=np.zeros(len(me.vertices)*3,'f'); me.vertices.foreach_get('co',v); M=np.array(e.matrix_world); P.append(v.reshape(-1,3)@M[:3,:3].T+M[:3,3]); e.to_mesh_clear()
    return np.concatenate(P)
def go(out,sets,kinds,size,spp):
    T=math.radians(13)
    for s in sets:
        for c_ in 'wb':
            for k in kinds:
                f=f'{out}/{s}_{c_}{k}.png'
                if os.path.exists(f) and not os.environ.get('REFAZ'): continue
                t=time.time(); reset(size,size,spp); lights(c_=='b'); S[s]['st'].get('amb') and estudio(1.0 if c_=='w' else .8); o=build(S[s]['st'],k); paint(o,S[s][c_](k)); bpy.context.view_layer.update(); P=bounds(o)
                h=P[:,2]*math.cos(T)-(-P[:,1])*math.sin(T)*1.0; h=P[:,2]*math.cos(T)+P[:,1]*math.sin(T); lo,hi=h.min(),h.max(); x0,x1=P[:,0].min(),P[:,0].max()
                span=max((hi-lo)/FILL[k],(x1-x0)/.86); cx=(x0+x1)/2*.8; base_=.955; mid=lo+(.5-(1-base_))*span if (hi-lo)/span<.9 else (lo+hi)/2
                D=8; cz=mid/math.cos(T); camera((cx,-D*math.cos(T),cz+D*math.sin(T)),(cx,0,cz),ortho=span); shot(f); print('OK',s,c_,k,round(time.time()-t,1),flush=True)
if __name__=='__main__':
    a=sys.argv[1:]; go(a[0],list(S) if a[1]=='all' else a[1].split(','),a[2],int(a[3]),int(a[4]))
