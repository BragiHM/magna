"""Cenários dos adversários: cada um no seu lugar. cenas.py <saída> <ids> <largura> <amostras> [pasta dos tabuleiros]"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import random; from mundos import *; from mathutils import Vector
TAB=sys.argv[5] if len(sys.argv)>5 else '.'
def col(o,m): o.data.materials.clear(); o.data.materials.append(m); return o
def plano(m,loc=(0,0,0),rot=(0,0,0),s=40,sub=0,f=None,adereco=False):
    if sub: bpy.ops.mesh.primitive_grid_add(x_subdivisions=sub,y_subdivisions=sub,size=s,location=loc,rotation=rot)
    else: bpy.ops.mesh.primitive_plane_add(size=s,location=loc,rotation=rot)
    o=bpy.context.object
    if f:
        for v in o.data.vertices: v.co.z=f(v.co.x,v.co.y)
        for p in o.data.polygons: p.use_smooth=True
    o['chao']=0 if s<1 else 1; return col(o,m)
def caixa(m,loc,s,rot=(0,0,0),bev=.01):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return col(o,m)
def bola(m,loc,r,seg=32): bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=seg,ring_count=seg//2); o=bpy.context.object; [setattr(p,'use_smooth',True) for p in o.data.polygons]; return col(o,m)
def anel(m,loc,R,r,rot=(0,0,0)): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,rotation=rot,major_segments=96,minor_segments=16); o=bpy.context.object; [setattr(p,'use_smooth',True) for p in o.data.polygons]; return col(o,m)
def cone(m,loc,r,h,rot=(0,0,0),v=6,r2=0): bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r2,depth=h,location=loc,rotation=rot); return col(bpy.context.object,m)
def tubo(m,pts,r,esc=None):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=6; sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_endpoint_u=True; sp.order_u=4
    for i,p in enumerate(pts): sp.points[i].co=(*p,1); sp.points[i].radius=esc(i/(len(pts)-1)) if esc else 1
    o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o); cu.materials.append(m); return o
def tex(f,rep,rough=.4,coat=0,bump=.2,metal_=0,mapa='UV'):
    g=G('tex',rough=rough,coat=coat,metal=metal_); im=bpy.data.images.load(f'{TAB}/board_{f}.png'); x=g.t.nodes.new('ShaderNodeTexImage'); x.image=im; g.put(x.inputs[0],g.xf(g.uv(),(rep,rep,1))); g.p(col=x.outputs[0]); 
    if bump: g.p(normal=g.bump(x.outputs[0],bump,.02))
    return g.m
def torno(pts,m,loc,seg=96,f=1): o=turn('t',spline(pts,8),seg); o.location=loc; o.scale=(f,f,f); return col(o,m)
def chavena(m,loc,f=1,cafe=True):
    o=[torno([(0,.02,c),(.12,.02,c),(.13,.0,c),(.15,.0,c),(.16,.03),(.25,.14),(.30,.30),(.31,.40,c),(.285,.40,c),(.27,.30),(.22,.16),(0,.10)],m,loc,96,f)]; x,y,z=loc
    o.append(anel(m,(x+.36*f,y,z+.22*f),.095*f,.026*f,(math.pi/2,0,0))); o.append(torno([(0,-.03,c),(.42,-.03),(.50,.02,c),(.50,.035,c),(.40,.0),(0,.0)],m,(x,y,z),96,f))
    if cafe: o.append(torno([(0,.33,c),(.278,.33,c)],liso((.055,.018,.006),.08,coat=1.0),loc,64,f))
    return o
def petala(m,loc,s,rot): o=plano(m,loc,rot,s,6,lambda x,y:-(x*x+y*y)*1.1/s); return o
def bokeh(n,cores,x=(-1.6,3.4),y=(2.6,6),z=(.2,2.6),r=(.02,.07),forca=6,seed=1):
    R=random.Random(seed); M=[brilho(q,forca) for q in cores]
    for _ in range(n): bola(R.choice(M),(R.uniform(*x),R.uniform(*y),R.uniform(*z)),R.uniform(*r),12)
def fumo(d,cor=(1,1,1),loc=(0,2,1),s=(12,6,4),anis=.35):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=s; m=bpy.data.materials.new('fumo'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); v=t.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value=d; v.inputs['Color'].default_value=(*cor,1); v.inputs['Anisotropy'].default_value=anis; q=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(v.outputs[0],q.inputs['Volume']); o['chao']=1; o.data.materials.append(m); return o
def foco(loc,alvo,pot,cor=(1,1,1),ang=40,r=.1): l=bpy.data.lights.new('s','SPOT'); l.energy=pot; l.spot_size=math.radians(ang); l.spot_blend=.6; l.shadow_soft_size=r; l.color=cor; o=bpy.data.objects.new('s',l); o.location=loc; o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o)
REC=[] # luzes de recorte: iluminam a peça e os adereços, nunca o chão nem as paredes
def luzes(key=(1,.95,.88),rim=(.75,.86,1),k=190,r=170,lado=60): area((-2.4,-2.6,3.0),(0,0,.8),1.5,k,key); REC.append(area((2.3,1.2,1.7),(0,0,.9),.5,r,rim,sy=2.4)); REC.append(area((-1.9,1.5,1.0),(0,0,.8),.4,lado,rim,sy=2.0))
def cortina(m,y=3.2,amp=.16,f=5.5): return plano(m,(0,y,2),(math.pi/2,0,0),12,240,lambda x,yy:amp*math.sin(x*f+.5*math.sin(x*1.7))+amp*.3*math.sin(x*f*2.3+1))
def cena_to():
    world((.32,.17,.08),.30); plano(tex('tasca',11,.75,0,.1),(0,0,0),(0,0,.35),12); plano(oleado((.20,.085,.03),(.09,.035,.014),.95),(0,4.4,0),(math.pi/2,0,0),20)
    for i in range(-3,8): caixa(oleado((.15,.06,.022),(.07,.028,.01),.9),(i*.62-.2,4.3,1.2),(.05,.08,5))
    chavena(liso((.90,.87,.80),.12,coat=1.0),(1.42,.55,.03),1.05); q=barro((.55,.19,.08),(.36,.11,.04)).m; torno([(0,0,c),(.20,0,c),(.24,.05),(.30,.25),(.25,.50),(.13,.64),(.115,.74),(.17,.80,c),(.15,.80,c),(.10,.72),(0,.70)],q,(2.25,1.5,0),96,1.25); anel(q,(2.62,1.5,.62),.17,.035,(math.pi/2,0,0))
    for x,y in ((.86,-.35),(1.02,-.22),(.74,.95)): bola(liso((.18,.20,.04),.25,coat=.6),(x,y,.055),.055)
    bokeh(9,[(1,.55,.18)],(-1.2,3.2),(3.4,4),(1.5,2.4),(.06,.10),9,3); luzes((1,.80,.58),(1,.55,.25)); area((1.6,-1,2.4),(1.6,.8,.2),.8,45,(1,.8,.6))
def cena_amelia():
    world((.55,.60,.70),.38); plano(tex('azulejos',3.4,.12,.9,.05),(0,3.0,0),(math.pi/2,0,0),16); plano(liso((.80,.78,.72),.6,sheen=.3))
    p=liso((.90,.90,.88),.1,coat=1.0); az=liso((.03,.08,.36),.12,coat=1.0); chavena(p,(1.35,.35,.03),.95); anel(az,(1.35,.35,.40),.288,.012); anel(az,(1.35,.35,.05),.45,.010)
    torno([(0,0,c),(.32,0,c),(.40,.05),(.58,.10,c),(.58,.12,c),(.38,.07),(0,.05)],p,(2.35,1.0,0),96,1.0); b=acucar((.78,.48,.20))
    for i,(x,y,z,r) in enumerate(((2.2,.95,.10,0),(2.45,.85,.10,0),(2.38,1.15,.10,0),(2.32,.95,.17,.1),(2.42,1.05,.24,-.12))): torno([(0,0,c),(.15,0,c),(.165,.02),(.16,.05),(.12,.065),(0,.07)],b,(x,y,z),24).rotation_euler=(r,r,0)
    luzes((1,.96,.88),(.70,.84,1),160,130); area((3.4,-1.4,3.2),(1.4,2.8,1.2),1.6,130,(1,.93,.80))
def cena_abilio():
    world((.60,.72,.42),.50); plano(tex('calcada',3.2,.8,0,.35),(0,0,0),(0,0,.1),22); R=random.Random(4); G_=[liso(q,.7) for q in ((.05,.14,.02),(.10,.22,.03),(.16,.30,.05),(.30,.36,.06))]
    for _ in range(560): o=bola(R.choice(G_),(R.uniform(-3,5),R.uniform(3.4,5.2),R.uniform(-.1,3.6)),R.uniform(.12,.30),14)
    plano(liso((.045,.10,.02),.9),(0,5.4,0),(math.pi/2,0,0),24)
    bokeh(26,[(1,.95,.55),(.8,1,.5)],(-2.5,4.4),(3.2,3.4),(.6,2.8),(.02,.06),7,5); w=oleado((.34,.17,.07),(.18,.08,.03),.5)
    for i in range(4): caixa(w,(2.2,2.3+i*.17,.78),(2.2,.13,.05))
    for i in range(3): caixa(w,(2.2,3.05,1.02+i*.17),(2.2,.05,.13))
    for x in (1.3,3.1): caixa(liso((.05,.055,.05),.4,metal=1.0),(x,2.5,.38),(.06,.55,.76))
    for i in range(15): petala(liso(R.choice([(.62,.26,.03),(.70,.42,.05),(.42,.40,.07)]),.6),(R.uniform(-1,2.6),R.uniform(-.9,1.6),.035),R.uniform(.10,.17),(R.uniform(-.2,.2),R.uniform(-.2,.2),R.uniform(0,6)))
    luzes((1,.93,.74),(.90,1,.62),130,130); foco((3.5,3,5.5),(.6,0,.4),800,(1,.90,.62),34,.12)
def cena_rui():
    world((.24,.07,.02),.35); plano(liso((.05,.045,.045),.16,coat=.6)); plano(liso((.35,.055,.012),.7),(0,5.5,0),(math.pi/2,0,0)); R=random.Random(6); M=[brilho((1,.60,.05),9),brilho((1,.24,.03),8),brilho((1,.85,.5),10)]
    for _ in range(46): y=R.uniform(1.6,4.8); L=R.uniform(.8,3.4); caixa(R.choice(M),(R.uniform(-2.5,4.5),y,R.uniform(.05,2.6)),(L,.012,R.uniform(.006,.022)),(0,0,0),0)
    z=[(.0,.9),(.42,.9),(.26,.42),(.60,.42),(-.12,-.75),(.10,.02),(-.24,.02)]; o=poly('raio',[(x*1.25,q*1.25) for x,q in z],.05,1.10,.02,2,0); o.location=(1.78,1.35,0); col(o,brilho((1,.62,.03),3.4)); o.rotation_euler=(0,math.radians(8),math.radians(-10))
    luzes((1,.95,.85),(1,.45,.12),200,230,90)
def cena_beatriz():
    world((.36,.46,.60),.30); plano(tex('lajes',4.0,.8,0,.35),(0,0,0),(0,0,.06),16); m=tijolo((.30,.33,.36),(.22,.25,.28),(.07,.075,.08)); w=plano(m,(0,3.1,0),(math.pi/2,0,0),14); g=bpy.data.materials['tijolo']; [setattr(n.inputs['Scale'],'default_value',(6.0,6.0,1)) for n in m.node_tree.nodes if n.type=='MAPPING']
    for x in (1.15,2.75): torno([(.0,0,c),(.34,0,c),(.34,.18,c),(.24,.24,c),(.24,2.7,c),(.34,2.8,c),(.34,3,c)],tijolo((.42,.44,.45),(.34,.36,.38),(.10,.10,.11)),(x,2.4,0),48)
    p=[(-.40,0),(-.40,1.0)]+[(-.40*math.cos(t),1.0+.62*math.sin(t)) for t in np.linspace(0,math.pi,20)]+[(.40,1.0),(.40,0)]; o=poly('jan',p,.04,.62,0,1,0); o.location=(1.95,3.02,0); col(o,brilho((.55,.75,1),1.8))
    for x in (1.95,): caixa(liso((.03,.03,.035),.5,metal=1.0),(x,2.9,1.4),(.035,.03,1.7)); 
    for z_ in (1.0,1.45,1.9): caixa(liso((.03,.03,.035),.5,metal=1.0),(1.95,2.9,z_),(.8,.03,.03))
    luzes((.92,.96,1),(.60,.80,1),200,170); area((-2.6,.6,1.6),(0,0,.9),.5,60,(1,.55,.2)); fumo(.035,(.7,.82,1),(0,2,1),(12,3,4))
def cena_valerio():
    world((.24,.13,.06),.30); plano(oleado((.20,.085,.032),(.10,.04,.016),.3)); R=random.Random(8); cs=[(.24,.03,.02),(.03,.07,.13),(.05,.11,.05),(.26,.14,.04),(.13,.05,.10),(.35,.26,.14)]; md=oleado((.16,.07,.028),(.08,.034,.014),.45); lom=[liso(q,.55) for q in cs]; fil=ouro(.3)
    for z in (0,.86,1.72,2.58): caixa(md,(1,3.5,z),(9,.5,.06)); 
    for z in (.03,.89,1.75):
        x=-1.7
        while x<3.9:
            w=R.uniform(.10,.20); h=R.uniform(.52,.74); caixa(R.choice(lom),(x+w/2,3.45,z+h/2),(w*.94,.36,h),(0,0,0),.008)
            if R.random()<.6: caixa(fil,(x+w/2,3.265,z+h*.8),(w*.90,.01,.02),(0,0,0),0)
            x+=w
    z=0
    for i,(w,d,h,q) in enumerate(((1.15,.85,.15,0),(1.0,.78,.12,2),(.9,.7,.16,1))): a=R.uniform(-.25,.25); caixa(liso(cs[q],.5),(1.72,.75,z+h/2),(w,d,h),(0,0,a)); caixa(liso((.80,.70,.52),.8),(1.72-.02,.74,z+h/2),(w*.97,d*1.005,h*.74),(0,0,a),0); z+=h
    o=ouro(.2); torno([(0,0,c),(.16,0,c),(.16,.03,c),(.05,.06),(.03,.20,c),(.03,.26,c)],o,(1.72,.75,z),64); zc=z+.60
    for a,b in ((0,0),(math.pi/2,0),(math.pi/2,math.pi/2),(math.radians(66),.5)): anel(o,(1.72,.75,zc),.36,.014,(a,0,b))
    bola(liso((.03,.10,.22),.2,coat=1.0),(1.72,.75,zc),.12); bola(brilho((1,.62,.22),12),(-1.15,1.6,1.55),.05); luzes((1,.86,.65),(1,.70,.4),200,170); area((2.8,-1.2,2.6),(1.7,.8,.6),.9,60,(1,.85,.62))
def cena_irina():
    world((.22,.03,.05),.30); plano(liso((.022,.010,.013),.09,coat=1.0)); plano(liso((.22,.010,.030),.55),(0,3.6,0),(math.pi/2,0,0)); g=ouro(.22)
    for i in range(19): a=math.pi*i/18; L=3.2; o=caixa(g,(1.75+math.cos(a)*L*.62,3.42,.05+math.sin(a)*L*.62),(L,.05,.028 if i%2 else .055),(0,-a,0),0)
    for r in (.55,.85,1.15): anel(g,(1.75,3.38,.05),r,.018,(math.pi/2,0,0))
    v=G('vidro',col=(1,.97,.94),rough=.0,trans=1.0,ior=1.45).m; t=[(0,0,c),(.24,0,c),(.24,.012,c),(.05,.04),(.025,.10),(.022,.52),(.05,.60),(.30,.70),(.345,.84,c),(.335,.84,c),(.28,.71),(0,.63)]; torno(t,v,(1.45,.45,0),96,1.0); torno([(0,.66,c),(.20,.685),(.312,.77,c),(0,.77)],G('champanhe',col=(1,.70,.30),rough=.02,trans=.9,ior=1.33).m,(1.45,.45,0),96,.985)
    R=random.Random(9); q=liso((.50,.006,.025),.45,sheen=.4)
    for i in range(22): petala(q,(R.uniform(-1,2.7),R.uniform(-.9,1.7),.05+R.random()*.02),R.uniform(.13,.21),(R.uniform(-.5,.5),R.uniform(-.5,.5),R.uniform(0,6)))
    luzes((1,.92,.90),(1,.35,.42),210,200,80); area((1.8,1.2,3.0),(1.75,3.4,.8),1.4,95,(1,.75,.6))
def cena_duque():
    world((.10,.02,.03),.18); plano(liso((.016,.012,.014),.13,coat=.6)); plano(liso((.020,.014,.017),.7),(0,3.9,0),(math.pi/2,0,0)); luz=brilho((1,.055,.03),1.25); fr=liso((.02,.018,.02),.5)
    def ogiva(w,h): 
        R_=w*1.6; a=math.acos((R_-w)/R_); return [(-w,0),(-w,h)]+[(R_-w-R_*math.cos(t),h+R_*math.sin(t)) for t in np.linspace(0,a,14)][1:]+[(-(R_-w-R_*math.cos(t)),h+R_*math.sin(t)) for t in np.linspace(a,0,14)][1:-1]+[(w,h),(w,0)]
    for x,k in ((.75,.80),(1.78,1.0),(2.81,.80)):
        o=poly('og',ogiva(.36*k+.04,1.05*k),.03,.35,0,1,0); o.location=(x,3.75,0); col(o,luz); caixa(fr,(x,3.68,1.2),(.045,.04,2.6),(0,0,0),0); [caixa(fr,(x,3.68,.35+.42*j),(1.0,.04,.035),(0,0,0),0) for j in range(1,5)]
    vela=liso((.62,.50,.36),.5); R=random.Random(3)
    for x,y,h in ((1.25,.9,.42),(1.55,1.15,.66),(1.88,.85,.30),(2.2,1.3,.5)): torno([(0,0,c),(.075,0,c),(.075,h,c),(.055,h-.02),(0,h-.03)],vela,(x,y,0),32); o=bola(brilho((1,.42,.10),14),(x,y,h+.07),.028,16); o.scale=(1,1,2.1); area((x,y-.1,h+.25),(x-.6,y-.6,.2),.1,5,(1,.45,.15))
    area((-1.9,-1.5,3.4),(0,0,.9),.7,110,(1,.78,.70)); REC.append(area((2.3,.9,1.6),(0,0,.9),.5,190,(1,.12,.07),sy=2.4)); REC.append(area((-1.9,1.5,1.0),(0,0,.8),.4,80,(1,.12,.07),sy=2)); fumo(.05,(1,.35,.3),(0,2.2,1),(12,3.4,4),.5)
def cena_condessa():
    world((.05,.14,.09),.32); plano(liso((.012,.030,.022),.10,coat=1.0)); g=G('veludo',col=(.010,.115,.065),rough=.75,sheen=.8); cortina(g.m,3.3,.17,5.0); g2=G('cobra',rough=.22,coat=.8); u=g2.obj(); v=g2.vor(u,24); g2.p(col=g2.ramp(v,[(.10,(.55,.42,.08)),(.32,(.05,.30,.13)),(.6,(.008,.07,.04))]),normal=g2.bump(v,-.6,.03))
    P=[]; n=74
    for i in range(n): t=i/(n-1); a=-.6+t*8.6; r=.98-.30*t+.05*math.sin(a*2); P.append((.02+r*math.cos(a)+(1.9*(max(0,.20-t)/.20)**1.5),.05+r*math.sin(a)*.92+(max(0,.2-t)*4.0),.12+(.0 if t<.52 else (t-.52)*1.15)))
    esc=lambda t:min(1,.12+t*3.5)*(1 if t<.90 else 1-(t-.9)*3.2); 
    P2=[(2.75,1.4,.06),(2.45,.75,.10),(2.05,.45,.12),(1.62,.62,.12),(1.45,1.10,.12),(1.75,1.45,.12),(2.2,1.32,.14),(2.32,.95,.24),(2.10,.62,.42),(1.80,.55,.66),(1.62,.52,.92),(1.60,.42,1.14),(1.52,.22,1.24),(1.38,.04,1.24)]
    tubo(g2.m,P2,.135,lambda t:min(1,.15+t*3.0)*(1 if t<.80 else 1-(t-.80)*1.6)); h=bola(g2.m,(1.33,-.02,1.235),.135); h.scale=(1.25,1.05,.72); h.rotation_euler=(0,.12,.75)
    for s in (-1,1): bola(brilho((1,.62,.05),3.5),(1.30+s*.055-.02,-.105+s*.055,1.275),.026,16)
    tubo(liso((.5,.01,.03),.3),[(1.22,-.13,1.20),(1.12,-.24,1.19),(1.04,-.32,1.15)],.008)
    luzes((.95,1,.94),(.45,1,.72),200,180,80); area((2.8,-1.3,2.6),(1.8,.8,.6),.9,85,(1,.95,.8),gloss=False)
def cena_carrasco():
    world((.06,.02,.01),.22); plano(lava((.035,.030,.030),(1,.075,.004),4.2,.5,.4,1.7,.022)); plano(liso((.040,.028,.024),.8),(0,4.0,0),(math.pi/2,0,0)); f=metal((.13,.12,.12),.38,.3,10)
    for x,y,n0 in ((1.05,1.7,15),(2.45,1.2,17),(1.75,2.6,13)):
        for i in range(n0): o=anel(f,(x,y,2.6-i*.115),.055,.017,(math.pi/2,0,(i%2)*math.pi/2)); o.scale=(1,1.45,1)
        o=torno([(0,0,c),(.10,0),(.10,.04),(0,.06)],f,(x,y,2.6-n0*.115-.03),24)
    b=[(-.10,0),(-.10,.30),(-.30,.38),(-.42,.42),(-.42,.62),(.30,.62),(.30,.50),(.12,.36),(.12,0)]; o=poly('big',[(x*1.5,z*1.1) for x,z in b],.22,0,.02,2,0); o.location=(1.85,.85,0); o.rotation_euler=(0,0,.25); col(o,metal((.09,.085,.085),.42,.4,8)); caixa(brilho((1,.10,.008),3),(1.90,.78,.715),(.62,.07,.05),(0,0,.45),.008)
    bokeh(110,[(1,.16,.015),(1,.34,.05)],(-1.4,3.2),(-.6,3.4),(.1,2.5),(.004,.012),7,7); area((-1.9,-1.5,3.4),(0,0,.9),.7,120,(1,.84,.68)); REC.append(area((2.3,.9,1.0),(0,0,.8),.6,150,(1,.28,.06),sy=2.0)); REC.append(area((-1.8,1.4,.7),(0,0,.7),.5,80,(1,.22,.04),sy=1.6)); area((1.6,2.6,.1),(1.6,4,1.4),1.4,46,(1,.16,.02)); fumo(.045,(1,.5,.3),(0,2.2,1),(12,3.6,4),.4)
def cena_cristal():
    world((.16,.30,.55),.30); plano(liso((.10,.20,.36),.10,coat=1.0)); plano(liso((.022,.055,.14),.8),(0,5,0),(math.pi/2,0,0)); R=random.Random(12); M=[gelo((.16,.42,.80),(.05,.20,.52),.75,.04),gelo((.30,.60,.92),(.10,.34,.70),.7,.03),gelo((.06,.20,.56),(.02,.08,.28),.6,.03)]
    for i in range(34):
        x=R.uniform(-1.7,3.3); y=R.uniform(2.0,3.6) if x<.95 else R.uniform(.5,3.4); h=R.uniform(.4,1.9)*(.65 if y<1.2 else 1); o=cone(R.choice(M),(x,y,h*.42),h*.17,h,(R.uniform(-.32,.32),R.uniform(-.36,.36),R.random()*3),6,h*.10); cone(o.data.materials[0],(0,0,h*.5+h*.11),h*.10,h*.22,(0,0,0),6).parent=o
    for i in range(16): cone(R.choice(M),(R.uniform(-1.9,3.6),R.uniform(2.2,3.6),2.5),R.uniform(.05,.12),R.uniform(.5,1.2),(math.pi,0,0),6)
    bokeh(70,[(1,1,1)],(-1.4,3.2),(-.8,2.6),(.1,2.4),(.004,.012),4,2); luzes((1,1,1),(.72,.90,1),230,300,170); area((.3,3.2,2.2),(0,0,.9),1.2,70,(.75,.9,1)); estudio(.34)
def cena_rei():
    world((.28,.17,.07),.30); plano(tex('salao',2.4,.08,1.0,0),(0,0,0),(0,0,0),18); plano(liso((.10,.055,.022),.6),(0,5.0,0),(math.pi/2,0,0)); o=ouro(.2); mm=marmore((.72,.64,.52),(.40,.31,.21),.16,1.2)
    for x in (.62,2.95): torno([(0,0,c),(.30,0,c),(.30,.10,c),(.24,.15),(.20,.20,c),(.19,1.95,c),(.26,2.05),(.30,2.12,c),(.30,2.3,c)],mm,(x,3.0,0),64); anel(o,(x,3.0,.18),.215,.03); anel(o,(x,3.0,1.98),.205,.03)
    for i,(w,y) in enumerate(((2.3,2.7),(1.95,2.95),(1.6,3.2))): caixa(mm,(1.78,y,.06+i*.12),(w,.9,.12)); caixa(liso((.30,.010,.018),.8,sheen=.6),(1.78,y-.02,.065+i*.12),(.72,.92,.125))
    caixa(liso((.30,.010,.018),.8,sheen=.6),(1.78,.4,.006),(.72,4,.012),(0,0,0),0); r=liso((.26,.008,.02),.7,sheen=.7); caixa(o,(1.78,3.35,1.12),(.86,.10,1.5)); caixa(r,(1.78,3.28,1.14),(.66,.06,1.24)); caixa(o,(1.78,3.05,.66),(.86,.62,.10)); caixa(r,(1.78,3.02,.73),(.72,.54,.08)); [caixa(o,(1.78+s*.42,3.02,.88),(.09,.6,.09)) for s in (-1,1)]; [bola(o,(1.78+s*.38,3.33,1.95),.085) for s in (-1,1)]; torno([(0,0,c),(.10,0),(.12,.08),(.05,.18),(.07,.24),(0,.32)],o,(1.78,3.33,1.86),48)
    anel(brilho((1,.62,.22),2.2),(1.78,3.7,1.45),.86,.012,(math.pi/2,0,0)); foco((2.7,.6,5.0),(1.75,3.1,.9),900,(1,.82,.5),32,.2); foco((-1.5,-.6,5.2),(0,0,.5),700,(1,.86,.6),26,.15); luzes((1,.90,.72),(1,.75,.4),170,170); fumo(.028,(1,.85,.6),(0,1.6,1.2),(12,5,5),.6)
def cena_espelho():
    world((.55,.60,.68),.45); plano(metal((.80,.82,.86),.045)); plano(liso((.34,.38,.44),.5),(0,9,0),(math.pi/2,0,0)); f=metal((.90,.91,.94),.12); b=brilho((.86,.93,1),3.2)
    for i in range(7):
        y=1.3+i*1.05; s=.92**i; 
        for dx,dz,w,h in ((0,2.35,2.6,.07),(-1.27,1.17,.07,2.4),(1.27,1.17,.07,2.4)): caixa(f if i%2 else b,(1.55-.10*i+dx*s,y,dz*s),(w*s,.05,h*s if h>1 else h),(0,0,0),.01)
    st=S['mercurio']['st']
    for i in range(1,5): o=build(st,'p'); paint(o,S['mercurio']['w' if i%2 else 'b']('p')); [setattr(x,'location',(1.52-.08*i,.55+i*1.05,0)) or setattr(x,'scale',tuple(q*1.42*(1-.05*i) for q in x.scale)) for x in o]
    luzes((1,1,1),(.82,.92,1),190,190,90); estudio(.62)
def cena_maquina():
    world((.01,.05,.07),.30); plano(tex('grelha',1.7,.18,.6,0),(0,0,0),(0,0,0),16); 
    for o in [bpy.context.object]:
        t=o.data.materials[0].node_tree; b=t.nodes['Principled BSDF']; im=[n for n in t.nodes if n.type=='TEX_IMAGE'][0]; t.links.new(im.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.9
    plano(liso((.006,.018,.024),.7),(0,6,0),(math.pi/2,0,0)); R=random.Random(13); A=[brilho((.0,.55,.95),5),brilho((.0,.32,.62),3),brilho((1,.01,.16),5)]; k=liso((.012,.016,.02),.25,coat=.8)
    for i in range(26): x=R.uniform(-2.2,4.2); y=R.uniform(2.3,5.2); h=R.uniform(.7,3.0); w=R.uniform(.16,.34); caixa(k,(x,y,h/2),(w,w,h)); e=A[2] if R.random()<.22 else A[0]; [caixa(e,(x+R.uniform(-.4,.4)*w,y-w/2-.004,R.uniform(.06,.96)*h),(R.uniform(.02,.09),.006,.014),(0,0,0),0) for _ in range(9)]; caixa(e,(x-w/2,y-w/2,h/2),(.012,.012,h),(0,0,0),0)
    for z,r in ((.42,.66),(1.02,.56),(1.62,.62)): anel(A[0],(0,0,z),r,.008,(math.radians(8*(1 if z<1 else -1)),.06,0))
    bokeh(60,[(0,.6,1)],(-1.2,3.2),(-.4,2.4),(.05,2.4),(.004,.010),9,4); luzes((.70,.92,1),(.15,.80,1),150,190,90); area((2.3,-.6,1.0),(0,0,.8),.4,60,(1,.05,.25),sy=1.8)
# id: (conjunto, peça, cor, inclinação, materiais próprios)
P={'to':('barro','p','w',-12,lambda k:[barro((.60,.21,.085),(.40,.12,.045)).m,barro((.80,.62,.40),(.66,.46,.28)).m,liso((.05,.03,.02))]),'amelia':('azulejo','n','w',0,None),'abilio':('cortica','r','w',0,lambda k:[cortica((.70,.38,.15),(.50,.25,.09),(.20,.09,.035)),oleado((.40,.44,.14),(.24,.28,.07)),liso((.1,.05,.02))]),'rui':('relampago','b','w',-5,None),'beatriz':('muralha','r','w',0,None),'valerio':('latao','b','w',0,None),'irina':('rubi','q','b',5,None),
 'duque':('gotico','n','b',0,None),'condessa':('serpente','q','b',0,None),'carrasco':('forja','r','b',0,lambda k:[lava((.10,.085,.08),(1,.080,.004),4.5,larg=.014),metal((.055,.05,.05),.5,.5,14),brilho((1,.1,.01),4)]),'cristal':('gelo','q','w',0,None),'rei':('trono','k','w',0,lambda k:[metal((.93,.62,.22),.13),liso((.93,.89,.80),.14,coat=1.0),ouro()]),'espelho':('mercurio','p','w',0,None),'maquina':('circuito','k','b',0,lambda k:[liso((.020,.024,.030),.20,coat=1.0),liso((.03,.03,.04),.3,metal=1.0),brilho((.0,.55,1),5)])}
def cena(i,out,w,spp):
    s,k,c_,tilt,own=P[i]; h=int(w*900/1320); reset(w,h,spp,False); bpy.context.scene.cycles.max_bounces=7; bpy.context.scene.cycles.sample_clamp_indirect=4; o=build(S[s]['st'],k); paint(o,(own or S[s][c_])(k)); bpy.context.view_layer.update(); H=bounds(o)[:,2].max(); f=1.62/H if k!='p' else 1.42/H
    e=bpy.data.objects.new('root',None); bpy.context.collection.objects.link(e)
    for x in o: x.parent=e
    e.scale=(f,f,f); e.rotation_euler=(0,math.radians(tilt),0)
    if tilt: e.location=(0,0,.40*math.sin(abs(math.radians(tilt))))
    REC.clear(); globals()['cena_'+i](); lk=bpy.data.collections.new('recorte')
    for x in bpy.context.scene.objects:
        if x.type in('MESH','CURVE') and not x.get('chao'): lk.objects.link(x)
    for l in REC: l.light_linking.receiver_collection=lk
    q=camera((0,-6.2,1.30),(0,0,.84),lens=63.4,dof=6.15,fstop={'abilio':.55,'valerio':1.1}.get(i,1.7)); q.data.shift_x=.225; shot(f'{out}/c_{i}.png'); print('OK',i,flush=True)
if __name__=='__main__':
    for i in (list(P) if sys.argv[2]=='all' else sys.argv[2].split(',')): t=time.time(); cena(i,sys.argv[1],int(sys.argv[3]),int(sys.argv[4])); print(round(time.time()-t,1),flush=True)
