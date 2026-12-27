"""Formas das peças por mundo: base + fuste + gola + cabeça, com deformações (facetas, torção, caneluras, inclinação) e cavalos."""
import bpy, bmesh, math, numpy as np
from scipy import ndimage as ndi
from pieces import spline, catmull_closed, HORSE, cross
TAU=2*math.pi
# tipo: (raio da base, altura do pescoço, cintura, raio do pescoço, raio da gola)
DIM={'p':(.36,.575,.125,.135,.225),'b':(.38,.80,.12,.14,.235),'q':(.41,.98,.128,.145,.26),'k':(.42,1.03,.14,.155,.27),'r':(.385,.70,.195,.215,0),'n':(.40,.235,0,0,0)}
FAT=dict(p=1.12,n=1.06,b=1.20,r=1.06,q=1.17,k=1.17)
c='c'
def base(s,B):
    if s=='classica': return [(0,0,c),(B*.97,0,c),(B,.012),(B,.075),(B*.985,.09,c),(B*.90,.10,c),(B*.905,.115),(B*.86,.15),(B*.74,.185),(B*.70,.20,c),(B*.745,.205,c),(B*.77,.222),(B*.745,.24,c),(B*.66,.245,c)]
    if s=='cupula': return [(0,0,c),(B*.93,0,c),(B,.03),(B*1.0,.08),(B*.94,.14),(B*.80,.19),(B*.62,.225),(B*.5,.245)]
    if s=='degraus': return [(0,0,c),(B,0,c),(B,.075,c),(B*.86,.075,c),(B*.86,.135,c),(B*.72,.135,c),(B*.72,.19,c),(B*.58,.19,c),(B*.58,.245,c)]
    if s=='plinto': return [(0,0,c),(B*.98,0,c),(B*.98,.10,c),(B*.90,.13,c),(B*.84,.13,c),(B*.74,.245,c)]
    if s=='trompa': return [(0,0,c),(B,0,c),(B,.035,c),(B*.90,.055),(B*.70,.11),(B*.52,.18),(B*.42,.245)]
    if s=='toros': return [(0,0,c),(B*.95,0,c),(B,.03),(B*.95,.065,c),(B*.80,.07,c),(B*.86,.10),(B*.80,.13,c),(B*.62,.135,c),(B*.70,.165),(B*.62,.195,c),(B*.42,.20,c),(B*.36,.245)]
    if s=='cone': return [(0,0,c),(B,0,c),(B,.06,c),(B*.94,.075,c),(B*.66,.245,c)]
    if s=='disco': return [(0,0,c),(B*.97,0,c),(B,.02,c),(B,.075,c),(B*.96,.095,c),(B*.80,.095,c),(B*.80,.125,c),(B*.88,.125,c),(B*.88,.185,c),(B*.84,.20,c),(B*.52,.20,c),(B*.52,.245,c)]
    if s=='gotica': return [(0,0,c),(B,0,c),(B,.05,c),(B*.88,.07,c),(B*.88,.11,c),(B*.70,.14,c),(B*.60,.185),(B*.50,.245)]
    if s=='gema': return [(0,0,c),(B*.88,0,c),(B,.07,c),(B*.80,.17,c),(B*.52,.245,c)]
def stem(s,z0,r0,zn,w,rn):
    L=zn-z0; f=lambda t:z0+L*t
    if s=='concavo': return [(w+(r0-w)*.42,f(.17)),(w*1.16,f(.48)),(w,f(.78)),(rn,zn,c)]
    if s=='reto': return [(w*1.32,z0,c),(w*1.22,zn,c)]
    if s=='conico': return [(w*1.75,z0,c),(w*.98,zn,c)]
    if s=='jarra': return [(w*1.75,f(.14)),(w*1.95,f(.36)),(w*1.45,f(.66)),(w*1.05,f(.86)),(rn,zn,c)]
    if s=='contas':
        n=max(2,round(L/.15)); o=[]
        for i in range(n):
            a=f(i/n); h=L/n; k=1.55-.42*i/n
            o+=[(w*.72,a+h*.02,c),(w*k*.86,a+h*.22),(w*k,a+h*.5),(w*k*.86,a+h*.78),(w*.72,a+h*.98,c)]
        return o+[(rn,zn,c)]
    if s=='fino': return [(w*1.25,f(.18)),(w*.86,f(.5)),(w*.80,f(.8)),(rn*.9,zn,c)]
    if s=='andares':
        n=3 if L>.4 else 2; o=[]
        for i in range(n): k=1.62-.30*i; o+=[(w*k,f(i/n),c),(w*k,f((i+1)/n),c)]
        return o
    if s=='gema': return [(w*1.55,f(.0),c),(w*1.10,f(.55),c),(w*1.35,zn,c)]
def collar(s,r,z,t=.055):
    if s=='classica': return [(r*.80,z,c),(r*.99,z+t*.12),(r,z+t*.5),(r*.99,z+t*.85),(r*.78,z+t,c)]
    if s=='suave': return [(r*.62,z,c),(r*.86,z+t*.3),(r*.88,z+t*.6),(r*.6,z+t,c)]
    if s=='lamina': return [(r*1.05,z+t*.25,c),(r*1.05,z+t*.6,c),(r*.7,z+t,c)]
    if s=='dupla': return [(r*.95,z,c),(r*1.02,z+t*.2),(r*.95,z+t*.42,c),(r*.62,z+t*.44,c),(r*.62,z+t*.56,c),(r*.80,z+t*.58,c),(r*.84,z+t*.78),(r*.80,z+t,c)]
    if s=='bloco': return [(r*.95,z,c),(r*.95,z+t,c)]
    if s=='ponta': return [(r*1.16,z+t*.5,c),(r*.6,z+t,c)]
    return []
HD={
 'p':{'bola':[(.12,0,c),(.17,.025),(.205,.085),(.215,.15),(.195,.225),(.14,.29),(.07,.32),(0,.327)],
      'gota':[(.10,0,c),(.175,.05),(.195,.12),(.165,.21),(.10,.31),(.045,.40),(0,.47)],
      'bloco':[(.17,0,c),(.17,.10,c),(.24,.14,c),(.24,.33,c),(.165,.33,c),(.165,.23,c),(0,.23)],
      'deco':[(.225,0,c),(.225,.09,c),(.18,.09,c),(.18,.175,c),(.13,.175,c),(.13,.25,c),(.06,.275),(0,.28)],
      'gema':[(.10,0,c),(.235,.13,c),(.235,.20,c),(.13,.33,c),(0,.33)],
      'disco':[(.13,0,c),(.13,.03,c),(.21,.03,c),(.225,.05,c),(.225,.25,c),(.18,.29,c),(0,.29)]},
 'b':{'bola':[(.15,0,c),(.17,.013),(.155,.033,c),(.115,.04,c),(.17,.08),(.20,.145),(.198,.215),(.165,.305),(.105,.395),(.055,.44),(.045,.45,c),(.062,.47),(.066,.495),(.045,.53),(0,.543)],
      'gota':[(.10,0,c),(.175,.06),(.200,.15),(.175,.27),(.115,.41),(.055,.55),(.018,.66),(0,.70)],
      'bloco':[(.17,0,c),(.17,.15,c),(.225,.18,c),(.225,.27,c),(.255,.27,c),(0,.62)],
      'deco':[(.215,0,c),(.215,.12,c),(.172,.12,c),(.172,.24,c),(.127,.24,c),(.127,.35,c),(.08,.35,c),(.08,.45,c),(.035,.45,c),(.035,.53,c),(0,.55)],
      'gema':[(.10,0,c),(.23,.17,c),(.21,.25,c),(.05,.53,c),(0,.57)],
      'disco':[(.12,0,c),(.12,.03,c),(.20,.03,c),(.21,.05,c),(.21,.24,c),(.05,.50,c),(0,.50)]},
 'q':{'bola':[(.165,0,c),(.185,.02),(.165,.04,c),(.125,.05,c),(.14,.125),(.18,.215),(.24,.295),(.31,.35,c),(.30,.375,c),(.225,.365,c),(.19,.405),(.12,.45),(.06,.465,c),(.055,.47,c),(.082,.5),(.078,.54),(.045,.573),(0,.58)],
      'gota':[(.12,0,c),(.13,.09),(.17,.18),(.235,.26),(.30,.32,c),(.29,.345,c),(.215,.335,c),(.17,.39),(.09,.45),(.05,.50,c),(.07,.54),(.04,.62),(0,.72)],
      'bloco':[(.19,0,c),(.19,.16,c),(.325,.23,c),(.325,.43,c),(.24,.43,c),(.225,.32,c),(.17,.32,c),(.17,.44,c),(.20,.44,c),(.195,.50,c),(.16,.57,c),(.09,.62,c),(.035,.64,c),(.035,.67,c),(.06,.70,c),(.035,.735,c),(0,.75)],
      'deco':[(.14,0,c),(.14,.09,c),(.195,.09,c),(.195,.18,c),(.255,.18,c),(.255,.27,c),(.32,.27,c),(.32,.40,c),(.25,.40,c),(.25,.34,c),(.12,.34,c),(.12,.47,c),(.07,.51),(0,.54)],
      'gema':[(.12,0,c),(.315,.27,c),(.315,.35,c),(.215,.33,c),(.12,.42,c),(.12,.46,c),(0,.60)],
      'disco':[(.12,0,c),(.12,.05,c),(.17,.05,c),(.17,.16,c),(.30,.29,c),(.315,.35,c),(.235,.35,c),(.21,.28,c),(.09,.28,c),(.09,.37,c),(.125,.37,c),(.125,.50,c),(.09,.54,c),(0,.54)]},
 'k':{'bola':[(.175,0,c),(.195,.02),(.175,.04,c),(.135,.05,c),(.15,.135),(.185,.255),(.225,.335,c),(.235,.345,c),(.235,.37,c),(.20,.38,c),(.17,.415),(.10,.46),(.05,.475,c),(.05,.49,c),(0,.495)],
      'gota':[(.13,0,c),(.14,.10),(.18,.22),(.235,.33,c),(.215,.35,c),(.16,.37),(.10,.44),(.05,.53),(0,.56)],
      'bloco':[(.20,0,c),(.20,.17,c),(.28,.22,c),(.28,.40,c),(.21,.40,c),(.21,.30,c),(.15,.30,c),(.15,.47,c),(0,.47)],
      'deco':[(.15,0,c),(.15,.12,c),(.195,.12,c),(.195,.24,c),(.24,.24,c),(.24,.34,c),(.17,.34,c),(.17,.40,c),(.10,.40,c),(.10,.46,c),(0,.46)],
      'gema':[(.12,0,c),(.25,.24,c),(.25,.32,c),(.12,.46,c),(0,.47)],
      'disco':[(.12,0,c),(.12,.04,c),(.18,.04,c),(.21,.30,c),(.25,.32,c),(.25,.38,c),(.21,.40,c),(.10,.46,c),(0,.46)]},
 'r':{'bola':[(.27,.01,c),(.285,.03),(.27,.05,c),(.235,.06,c),(.245,.10),(.275,.135,c),(.285,.15,c),(.29,.30,c),(.215,.30,c),(.205,.20,c),(0,.19)],
      'gota':[(.21,0,c),(.24,.05),(.30,.10,c),(.30,.36,c),(.225,.36,c),(.225,.15,c),(0,.15)],
      'bloco':[(.235,0,c),(.325,.07,c),(.325,.33,c),(.235,.33,c),(.235,.18,c),(0,.18)],
      'deco':[(.24,0,c),(.24,.07,c),(.285,.07,c),(.285,.15,c),(.33,.15,c),(.33,.32,c),(.245,.32,c),(.245,.22,c),(0,.22)],
      'gema':[(.20,0,c),(.325,.13,c),(.325,.31,c),(.225,.31,c),(.21,.20,c),(0,.20)],
      'disco':[(.20,0,c),(.20,.04,c),(.29,.04,c),(.31,.06,c),(.31,.29,c),(.225,.29,c),(.225,.19,c),(0,.19)]}}
def turn(name,prof,seg=128,f=None,flat=False,slot=None,ang=35):
    """torno com UV (ângulo, altura), deformação livre f(r,z,a)->(x,y,z) e material por faixa slot(r,z,a)->0..2"""
    V=[];R=[]
    for r,z in prof:
        if r<1e-4: V.append((0,0,z) if not f else (*f(0,z,0)[:2],f(0,z,0)[2])); R.append([len(V)-1]); continue
        g=[]
        for k in range(seg):
            a=TAU*k/seg; V.append(f(r,z,a) if f else (r*math.cos(a),r*math.sin(a),z)); g.append(len(V)-1)
        R.append(g)
    F=[];U=[];M=[]
    for (A,(ra,za)),(B,(rb,zb)) in zip(zip(R,prof),zip(R[1:],prof[1:])):
        if len(A)==1 and len(B)==1: continue
        sl=(lambda a:slot((ra+rb)/2,(za+zb)/2,a)) if slot else (lambda a:0)
        for k in range(seg):
            j=(k+1)%seg; u,v=k/seg,(k+1)/seg
            if len(A)==1: F.append((A[0],B[j],B[k])); U+=[(u,za),(v,zb),(u,zb)]
            elif len(B)==1: F.append((A[k],A[j],B[0])); U+=[(u,za),(v,za),(u,zb)]
            else: F.append((A[k],A[j],B[j],B[k])); U+=[(u,za),(v,za),(v,zb),(u,zb)]
            M.append(sl(TAU*(k+.5)/seg))
    return mesh(name,V,F,U,M,flat,ang)
def mesh(name,V,F,U=None,M=None,flat=False,ang=35):
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F)
    if U: uv=me.uv_layers.new(name='uv'); uv.data.foreach_set('uv',np.array(U,'f').ravel())
    if M: me.polygons.foreach_set('material_index',np.array(M,'i'))
    me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    bm=bmesh.new(); bm.from_mesh(me)
    if not flat:
        for p in bm.faces: p.smooth=True
        for e in bm.edges:
            if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(ang): e.smooth=False
    bm.to_mesh(me); bm.free(); return o
def poly(name,pts,t,z0=0,bev=.012,seg=2,slot=0):
    """polígono (x,z) extrudido em y, com aresta biselada"""
    n=len(pts); V=[(x,-t,z0+z) for x,z in pts]+[(x,t,z0+z) for x,z in pts]
    F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('material_index',[slot]*len(me.polygons)); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if bev: m=o.modifiers.new('b','BEVEL'); m.width=bev; m.segments=seg; m.limit_method='ANGLE'
    return o
# ---------- deformações ----------
def gon(n,rot=0,k=1): # polígono de n lados
    h=math.pi/n
    return lambda r,a:(r*(1-k+k*math.cos(h)/math.cos(((a-rot)%(2*h))-h)*1.03),a)
def flutes(n,amp): return lambda r,a:(r*(1-amp*(.5-.5*math.cos(a*n))**.7),a)
def crown(n,amp,out,z0,r0=.215): # pontas da coroa
    def f(r,z,a):
        if z>z0 and r>r0: k=(.5+.5*math.cos(a*n))**.8; q=min(1,(r-r0)/.095); return r*(1+out*k*q),z+amp*k*q
        return r,z
    return f
def merlons(n,ztop,depth,r0,gap=.26,point=0): # ameias
    def f(r,z,a):
        if z>ztop-.02 and r>r0:
            k=(a/TAU*n)%1
            if k<gap: return r,ztop-depth
            if point: q=abs((k-gap)/(1-gap)-.5)*2; return r,z+point*(1-q)-point*.35
        return r,z
    return f
# ---------- cavalos ----------
ESPINHOS=[(-.255,-.02),(-.235,.17),(-.17,.265),(-.105,.35),(-.075,.42),(-.115,.445),(-.25,.375),(-.305,.345),(-.352,.358),(-.392,.435),(-.405,.495),(-.385,.55),(-.335,.61),(-.285,.685),(-.245,.765),(-.225,.81),(-.42,1.02),(-.185,.875),(-.145,.935),(-.105,1.10),(-.05,.965),(.06,1.06),(.075,.90),(.205,.96),(.175,.80),(.315,.82),(.245,.665),(.385,.65),(.28,.525),(.41,.48),(.285,.38),(.38,.30),(.272,.24),(.268,.12),(.265,-.02)]
ANGULAR=[(-.255,-.02),(-.255,.16),(-.09,.36),(-.09,.43),(-.27,.35),(-.375,.37),(-.41,.50),(-.27,.70),(-.20,.86),(-.13,1.04),(-.055,.94),(.10,.90),(.23,.74),(.285,.52),(.285,.26),(.265,-.02)]
VENTO=[(-.255,-.02),(-.235,.17),(-.17,.265),(-.105,.35),(-.075,.42),(-.115,.445),(-.25,.375),(-.305,.355),(-.352,.368),(-.392,.445),(-.402,.495),(-.385,.55),(-.285,.685),(-.205,.835),(-.165,.885),(-.09,1.05),(-.035,.935),(.10,.925),(.34,.94),(.20,.80),(.42,.74),(.262,.64),(.45,.53),(.285,.45),(.42,.33),(.28,.26),(.268,.12),(.265,-.02)]
def horse(z0=.235,out='classico',res=420,modo='relevo',facet=0,mane=1,shear=0,steps=0,thick=1.0,flat=False,noise=0):
    from PIL import Image, ImageDraw
    P=dict(classico=HORSE,espinhos=ESPINHOS,angular=ANGULAR,vento=VENTO)[out]
    pts=catmull_closed(P) if out in('classico',) else np.array(P)
    x0,y0,w=-.5,-.06,1.24
    im=Image.new('L',(res*3,res*3),0); ImageDraw.Draw(im).polygon([((x-x0)/w*res*3,(y-y0)/w*res*3) for x,y in pts],fill=255)
    M=np.array(im.resize((res,res),Image.LANCZOS))>127; px=w/res
    if out in('espinhos','vento'): M=ndi.gaussian_filter(M.astype(float),1.6)>.5
    d=ndi.distance_transform_edt(M)*px; X,Y=np.meshgrid(np.arange(res)*px+x0,np.arange(res)*px+y0)
    T=.185-.055*np.clip((.10-X)/.45,0,1)*np.clip((Y-.3)/.25,0,1)-.035*np.clip((Y-.75)/.25,0,1)+.045*np.clip(1-(Y/.22),0,1); T=T*thick
    R=.17-.04*np.clip((-.1-X)/.25,0,1); u=np.clip(d/R,0,1); H=T*np.sqrt(np.clip(1-(1-u)**2,0,1))
    def blob(cx,cy,rx,ry,a,rot=0):
        c_,s_=math.cos(rot),math.sin(rot); dx,dy=X-cx,Y-cy; q=((dx*c_+dy*s_)/rx)**2+((-dx*s_+dy*c_)/ry)**2; return a*np.exp(-q*1.6)
    reg=np.zeros((res,res),int)
    if modo=='placa': H=np.where(d>.02,T*.82,T*.82*np.sqrt(np.clip(d/.02,0,1))); H-=blob(-.19,.70,.05,.05,.07)*(d>.03); ln=np.abs((Y-.445)-(X+.41)*.12); H-=.03*(ln<.010)*(X<-.23)
    elif modo=='liso': H=ndi.gaussian_filter(H,6)*M; H-=blob(-.198,.70,.045,.03,.02,1.0)
    else:
        H+=blob(-.10,.555,.095,.10,.036)*(d>0); H-=blob(-.115,.44,.05,.02,.016,.5); H-=blob(-.198,.735,.055,.03,.028,1.0); H+=blob(-.198,.738,.022,.019,.036); H+=blob(-.19,.782,.05,.012,.018,.75)
        H-=blob(-.362,.485,.020,.012,.03,.9); H-=blob(-.255,.60,.07,.025,.012,.95); ln=np.abs((Y-.432)-(X+.392)*.10-.02*np.sin((X+.39)*14)); H-=.022*np.exp(-(ln/.0075)**2)*(X<-.255)*(X>-.45)
        ang=np.arctan2(Y-.42,X+.03); m=np.clip(1-(d/.12),0,1)*np.clip((X-.06)/.08,0,1)*np.clip((Y-.02)/.1,0,1); H-=.016*np.exp(-((d-.125)/.012)**2)*np.clip((X-.10)/.06,0,1)*np.clip((Y-.05)/.1,0,1)
        H+=m**.5*(.020*np.sin(ang*15+d*24)-.004)*(d>.004); H-=blob(-.118,.955,.012,.045,.03,-.25)
    if mane: reg[(d<.115)&(X>.09)&(Y>.06)]=1
    reg[((X+.198)/.026)**2+((Y-.738)/.021)**2<1]=2
    if noise: rng=np.random.default_rng(3); H+=ndi.gaussian_filter(rng.normal(0,1,(res,res)),7)*noise*7*(d>.02)
    if steps: q=T.max()/steps; H=np.where(M,(np.floor(H/q)+.98)*q,0)
    H=np.where(M,np.maximum(ndi.gaussian_filter(np.where(M,np.maximum(H,.002),0),.5 if steps else .9),0),0)
    B_=M&~ndi.binary_erosion(M); idx=-np.ones((2,res,res),int); V=[];F=[];U=[];S=[]
    for side,sg in ((0,-1),(1,1)):
        ys,xs=np.nonzero(M)
        for y,x in zip(ys,xs):
            if side==1 and B_[y,x]: idx[1,y,x]=idx[0,y,x]; continue
            idx[side,y,x]=len(V); h=0 if B_[y,x] else H[y,x]; V.append((X[y,x]+shear*Y[y,x],sg*h,z0+Y[y,x]))
        for y in range(res-1):
            for x in np.nonzero(M[y,:-1]&M[y,1:]&M[y+1,:-1]&M[y+1,1:])[0]:
                q=[(y,x),(y,x+1),(y+1,x+1),(y+1,x)]; q=q if side==0 else q[::-1]; F.append(tuple(idx[side,a,b] for a,b in q)); U+=[(X[a,b],Y[a,b]+z0) for a,b in q]; S.append(reg[y,x])
    o=mesh('horse',V,F,U,S,False,180)
    if not steps and modo!='placa': m=o.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=3
    if facet:
        m=o.modifiers.new('d','DECIMATE'); m.ratio=facet
        for p in o.data.polygons: p.use_smooth=False
    return o
# ---------- montagem ----------
def compose(st,kind):
    B,zn,w,rn,rc=DIM[kind]; b=base(st.get('base','classica'),B); r0=b[-1][0]
    if kind=='n': return b+[(B*.72,.262),(0,.27)] if st.get('nbase',1) else b
    s=stem(st.get('stem','concavo') if kind!='r' else st.get('rstem',st.get('stem','concavo')),.245,r0,zn,w,rn)
    g=collar(st.get('gola','classica'),rc,zn) if kind!='r' else []; z=zn+(.055 if kind!='r' else 0)
    return b+s+g+[(p[0],p[1]+z,*p[2:]) for p in HD[kind][st.get('head','bola')]]
def cut(o,z,x=.115,rot=32,t=.032):
    bpy.ops.mesh.primitive_cube_add(size=1); q=bpy.context.object; q.scale=(t,.8,.30); q.rotation_euler=(0,math.radians(rot),0); q.location=(x,0,z); q.hide_render=True; q['aux']=1
    m=o.modifiers.new('cut','BOOLEAN'); m.object=q; m.operation='DIFFERENCE'; m.solver='EXACT'; return q
# Cabeça de peão redonda, igual em todos os estilos que a pedem: um peão tem de se ler como peão ao primeiro olhar.
HD['p']['esfera']=[(.105,0,'c')]+[(.212*math.sin(t),.20-.212*math.cos(t)) for t in [math.pi*(.17+.83*i/15) for i in range(16)]]
def build(st,kind,fat=True):
    """st: dicionário do estilo. Devolve os objetos da peça; o material vai por índice (0 corpo, 1 friso, 2 brilho)."""
    if 'custom' in st: o=st['custom'](kind); return o
    if kind=='p' and 'peao' in st: st={**st,**st['peao']}
    B,zn,w,rn,rc=DIM[kind]; pts=compose(st,kind); prof=spline(pts,st.get('n',10)) if not st.get('raw') else [(p[0],p[1]) for p in pts]
    q=[prof[0]] # subdivide troços direitos, para torcer e canelar
    for p1 in prof[1:]:
        p0=q[-1]; m=max(1,int(abs(p1[1]-p0[1])/.022)) if st.get('twist') or st.get('lobos') else 1
        q+=[(p0[0]+(p1[0]-p0[0])*i/m,p0[1]+(p1[1]-p0[1])*i/m) for i in range(1,m+1)]
    prof=q; top=max(z for _,z in prof); zh=zn+(.055 if kind!='r' else 0); hd=st.get('head','bola'); pre=None
    if kind=='q': n,amp,out=st.get('coroa',(8,.085,.05)); rim=max((r,z) for r,z in prof if z>zh+.2); pre=crown(n,amp,out,rim[1]-.06,rim[0]-.085)
    if kind=='r' or (hd=='bloco' and kind in 'pqk'):
        n,gap,pt=st.get('ameias',(6,.26,0)); rt={'r':HD['r'][hd]}.get(kind,HD[kind][hd]); zt=zh+max(q[1] for q in rt if q[0]>.21); ri=.205 if kind!='p' else .16; dp=st.get('fenda',.09)*(1 if kind!='p' else .7)
        m=merlons(n,zt,dp,ri,gap,pt)
        pre=m if kind!='q' else m
    pol=st.get('pol'); tw=st.get('twist',0); sh=st.get('shear',0); wob=st.get('wob',0); lob=st.get('lobos'); fl=st.get('estrias'); seg=st.get('seg',{'r':240,'q':216}.get(kind,144))
    def f(r,z,a):
        z1=z
        if pre: r,z1=pre(r,z,a)
        inst=.245<z<zn
        if fl and inst: r=flutes(*fl)(r,a)[0]
        if lob and inst: n,amp=lob; t=(z-.245)/(zn-.245); k=math.sin(math.pi*min(1,max(0,t)))**.6; r=r*(1+amp*k*math.cos(n*(a-tw*(z-.245)*TAU)))
        elif tw and not lob: a=a+tw*z
        if pol and not (st.get('redonda') and z>=zh-.001): r=gon(pol,st.get('rot',0)+(tw*z if tw and not lob else 0))(r,a)[0]
        x,y=r*math.cos(a),r*math.sin(a)
        if wob: x+=wob*math.sin(z*5.1+1)*z; y+=wob*math.cos(z*4.3); r2=1+wob*.8*math.sin(2*a+z*3); x*=r2; y*=r2
        return x+sh*z,y,z1
    slot=st.get('slot'); sl=(lambda r,z,a:slot(kind,r,z,a,zn,zh,top)) if slot else None
    o=[turn(kind,prof,seg,f,st.get('flat',False),sl,st.get('ang',35))]
    if kind=='b' and st.get('corte',True): z,x,rt=st.get('cut',(zh+.305,.115,32)); o.append(cut(o[0],z if z>.5 else zh+z,x+sh*z,rt))
    if kind=='k': o.append(kingcross(st,top,sh))
    if kind=='n': h=horse(**{**dict(z0=.235),**st.get('cavalo',{})}); o.append(h)
    if fat:
        g=FAT[kind]*st.get('fat',1)
        for x in o:
            if x.get('aux'): x.scale=(x.scale[0],x.scale[1],x.scale[2]); x.location.x*=g
            else: x.scale=(g*x.scale[0],g*x.scale[1],x.scale[2])
    for x in o: x['peca']=kind
    return o
def kingcross(st,top,sh):
    k=st.get('cruz','pattee'); z=top-.03
    if k=='pattee': o=cross(z,1.55)
    elif k=='reta': a,l=.036,.27; o=poly('cruz',[(-a,0),(-a,l*.42),(-l*.40,l*.42),(-l*.40,l*.42+2*a),(-a,l*.42+2*a),(-a,l),(a,l),(a,l*.42+2*a),(l*.40,l*.42+2*a),(l*.40,l*.42),(a,l*.42),(a,0)],.036,z,.006)
    elif k=='punhal': a,l=.024,.36; o=poly('cruz',[(-a,0),(-a*1.1,l*.46),(-l*.33,l*.40),(-l*.40,l*.52),(-l*.33,l*.62),(-a*1.1,l*.57),(-a*1.2,l*.75),(0,l),(a*1.2,l*.75),(a*1.1,l*.57),(l*.33,l*.62),(l*.40,l*.52),(l*.33,l*.40),(a*1.1,l*.46),(a,0)],.024,z,.006)
    elif k=='gema': l=.15; o=poly('cruz',[(0,0),(-l*.36,l*.75),(-l*.95,l*1.0),(-l*.36,l*1.25),(0,l*2.05),(l*.36,l*1.25),(l*.95,l*1.0),(l*.36,l*.75)],.045,z,.018,1)
    s=st.get('slotcruz',1); o.data.materials.clear(); o.data.polygons.foreach_set('material_index',[s]*len(o.data.polygons)); o.location.x+=sh*top; return o
