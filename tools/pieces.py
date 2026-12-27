"""Modelação das peças Staunton (torneadas) e do cavalo (relevo esculpido), em bpy."""
import bpy, bmesh, math, numpy as np
from mathutils import Vector
from scipy import ndimage as ndi

def spline(pts, n=10):
    """pts: (r,z) ou (r,z,'c') para canto vivo. Catmull-Rom entre cantos."""
    segs, cur = [], []
    for p in pts:
        cur.append(p[:2])
        if len(p) > 2 and len(cur) > 1: segs.append(cur); cur = [p[:2]]
    if len(cur) > 1: segs.append(cur)
    out = []
    for s in segs:
        s = [np.array(q, float) for q in s]
        if len(s) == 2: out += [s[0]]; last = s[1]; continue
        e = [2*s[0]-s[1]] + s + [2*s[-1]-s[-2]]
        for i in range(1, len(e)-2):
            p0,p1,p2,p3 = e[i-1:i+3]
            for t in np.linspace(0,1,n,endpoint=False):
                out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
        last = s[-1]
    out.append(last)
    return [(max(0,float(a)),float(b)) for a,b in out]

def lathe(name, prof, seg=128, deform=None):
    bm = bmesh.new(); rings = []
    for r,z in prof:
        if r < 1e-4: rings.append([bm.verts.new((0,0,z))]); continue
        ring = []
        for k in range(seg):
            a = 2*math.pi*k/seg; rr, zz = deform(r,z,a) if deform else (r,z)
            ring.append(bm.verts.new((rr*math.cos(a), rr*math.sin(a), zz)))
        rings.append(ring)
    for A,B in zip(rings, rings[1:]):
        for k in range(seg):
            j = (k+1)%seg
            if len(A)==1 and len(B)==1: break
            if len(A)==1: bm.faces.new((A[0],B[j],B[k]))
            elif len(B)==1: bm.faces.new((A[k],A[j],B[0]))
            else: bm.faces.new((A[k],A[j],B[j],B[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    smooth(o); return o

def smooth(o, ang=35):
    for p in o.data.polygons: p.use_smooth = True
    m = o.data
    bm = bmesh.new(); bm.from_mesh(m)
    for e in bm.edges:
        if len(e.link_faces)==2 and e.calc_face_angle(0) > math.radians(ang): e.smooth = False
    bm.to_mesh(m); bm.free()

def base(B, h=1.0):
    """pé comum: disco, moldura e arranque do fuste"""
    return [(0,0,'c'),(B*.97,0,'c'),(B,.012),(B,.075),(B*.985,.09,'c'),(B*.90,.10,'c'),(B*.905,.115),(B*.86,.15),(B*.74,.185),(B*.70,.20,'c'),(B*.745,.205,'c'),(B*.77,.222),(B*.745,.24,'c'),(B*.66,.245,'c')]

def collar(r, z, t=.05):
    return [(r*.80,z,'c'),(r*.99,z+t*.12),(r,z+t*.5),(r*.99,z+t*.85),(r*.78,z+t,'c')]

def prof_pawn():
    B=.36; s=.02
    return spline(base(B)+[(.20,.30),(.145,.40),(.125,.50),(.135,.575,'c')]+collar(.225,.575,.055)+[(.12,.635,'c')]+[(.17,.66),(.205,.72),(.215,.785),(.195,.86),(.14,.925),(.07,.955),(0,.962)])
def prof_bishop():
    B=.38
    return spline(base(B)+[(.215,.31),(.15,.45),(.12,.62),(.125,.76),(.14,.80,'c')]+collar(.235,.80,.05)+[(.15,.853,'c'),(.17,.868),(.155,.888,'c'),(.115,.895,'c'),(.17,.935),(.20,1.0),(.198,1.07),(.165,1.16),(.105,1.25),(.055,1.295),(.045,1.305,'c'),(.062,1.325),(.066,1.35),(.045,1.385),(0,1.398)])
def prof_rook():
    B=.385
    return spline(base(B)+[(.255,.31),(.215,.42),(.195,.55),(.20,.66),(.215,.70,'c')]+[(.27,.71,'c'),(.285,.73),(.27,.75,'c'),(.235,.76,'c'),(.245,.80),(.275,.835,'c'),(.285,.85,'c'),(.29,1.0,'c'),(.215,1.0,'c'),(.205,.90,'c'),(0,.89)])
def prof_queen():
    B=.41
    return spline(base(B)+[(.235,.31),(.165,.46),(.13,.68),(.128,.90),(.145,.98,'c')]+collar(.26,.98,.055)+[(.165,1.038,'c'),(.185,1.055),(.165,1.075,'c'),(.125,1.085,'c'),(.14,1.16),(.18,1.25),(.24,1.33),(.31,1.385,'c'),(.30,1.41,'c'),(.225,1.40,'c'),(.19,1.44),(.12,1.485),(.06,1.50,'c'),(.055,1.505,'c'),(.082,1.535),(.078,1.575),(.045,1.608),(0,1.615)])
def prof_king():
    B=.42
    return spline(base(B)+[(.245,.31),(.175,.46),(.14,.70),(.14,.95),(.155,1.03,'c')]+collar(.27,1.03,.055)+[(.175,1.088,'c'),(.195,1.105),(.175,1.125,'c'),(.135,1.135,'c'),(.15,1.22),(.185,1.34),(.225,1.42,'c'),(.235,1.43,'c'),(.235,1.455,'c'),(.20,1.465,'c'),(.17,1.50),(.10,1.545),(.05,1.56,'c'),(.05,1.575,'c'),(0,1.58)])

def rook_cren(r,z,a):
    # ameias
    if z > .905 and r > .2:
        k = (a/(2*math.pi)*6)%1
        if k < .26 and z > .95: return r, .915
    return r,z

def cross(z0=1.55, s=1.0):
    pts = []
    def arm(w0,w1,l): return w0,w1,l
    # cruz pattée por polígono extrudido
    a,b,L = .026*s,.055*s,.115*s
    poly = [(-a,0),(-a*1.2,L*.62),(-b*1.55,L*.52),(-b*1.75,L*1.18),(-a*1.2,L*1.05),(-b,L*1.78),(b,L*1.78),(a*1.2,L*1.05),(b*1.75,L*1.18),(b*1.55,L*.52),(a*1.2,L*.62),(a,0)]
    bm = bmesh.new(); vs=[bm.verts.new((x,-.022*s,z0+z)) for x,z in poly]; f=bm.faces.new(vs)
    r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(0,.044*s,0),verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('cross'); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new('cross',me); bpy.context.collection.objects.link(o)
    m=o.modifiers.new('b','BEVEL'); m.width=.009*s; m.segments=3; return o

def catmull_closed(P, n=14):
    P=np.array(P,float); N=len(P); out=[]
    for i in range(N):
        p0,p1,p2,p3=P[(i-1)%N],P[i],P[(i+1)%N],P[(i+2)%N]
        for t in np.linspace(0,1,n,endpoint=False): out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return np.array(out)

HORSE=[(-.255,-.02),(-.262,.07),(-.235,.17),(-.17,.265),(-.105,.35),(-.075,.42),(-.115,.445),(-.185,.415),(-.25,.375),(-.305,.355),(-.352,.368),(-.375,.405),(-.392,.445),(-.402,.495),(-.385,.55),(-.335,.61),(-.285,.685),(-.245,.765),(-.205,.835),(-.165,.885),(-.145,.935),(-.125,1.035),(-.075,.985),(-.035,.935),(.03,.925),(.115,.875),(.19,.79),(.245,.675),(.278,.545),(.288,.40),(.28,.26),(.268,.12),(.265,-.02)]
def knight_head(z0=.235, s=1.0, res=520):
    from PIL import Image, ImageDraw
    c=catmull_closed(HORSE); x0,y0,w=-.5,-.06,1.14
    im=Image.new('L',(res*2,res*2),0); ImageDraw.Draw(im).polygon([((x-x0)/w*res*2,(y-y0)/w*res*2) for x,y in c],fill=255)
    M=np.array(im.resize((res,res),Image.LANCZOS))>127; px=w/res
    d=ndi.distance_transform_edt(M)*px
    X,Y=np.meshgrid(np.arange(res)*px+x0,np.arange(res)*px+y0)
    # espessura: pescoço largo, focinho fino
    T=.185-.055*np.clip((.10-X)/.45,0,1)*np.clip((Y-.3)/.25,0,1)-.035*np.clip((Y-.75)/.25,0,1)
    T=T+.045*np.clip(1-(Y/.22),0,1)
    R=.17-.04*np.clip((-.1-X)/.25,0,1)
    u=np.clip(d/R,0,1); H=T*np.sqrt(np.clip(1-(1-u)**2,0,1))
    def blob(cx,cy,rx,ry,a,rot=0):
        c_,s_=math.cos(rot),math.sin(rot); dx,dy=X-cx,Y-cy; q=((dx*c_+dy*s_)/rx)**2+((-dx*s_+dy*c_)/ry)**2; return a*np.exp(-q*1.6)
    # maxilar, órbita, olho, narina
    H+=blob(-.10,.555,.095,.10,.036)*(d>0); H-=blob(-.115,.44,.05,.02,.016,.5)
    H-=blob(-.198,.735,.055,.03,.028,1.0); H+=blob(-.198,.738,.022,.019,.036); H+=blob(-.19,.782,.05,.012,.018,.75)
    H-=blob(-.362,.485,.020,.012,.03,.9); H-=blob(-.255,.60,.07,.025,.012,.95)
    # boca
    ln=np.abs((Y-.432)-(X+.392)*.10-.02*np.sin((X+.39)*14)); H-=.022*np.exp(-(ln/.0075)**2)*(X<-.255)*(X>-.45)
    # crina em madeixas
    bk=catmull_closed(HORSE); cen=np.array([-.03,.42]); ang=np.arctan2(Y-cen[1],X-cen[0]); 
    mane=np.clip(1-(d/.12),0,1)*np.clip((X-.06)/.08,0,1)*np.clip((Y-.02)/.1,0,1)
    edge=np.exp(-((d-.125)/.012)**2)*np.clip((X-.10)/.06,0,1)*np.clip((Y-.05)/.1,0,1); H-=.016*edge
    ph=ang*15+d*24; H+=mane**.5*(.020*np.sin(ph)-.004)*(d>.004)
    # orelha
    H-=blob(-.118,.955,.012,.045,.03,-.25)
    H=ndi.gaussian_filter(np.where(M,np.maximum(H,.002),0),.9); 
    H=np.where(M,H,0)
    idx=-np.ones((2,res,res),int); V=[]; F=[]
    step=1
    B_=M&~ndi.binary_erosion(M)
    for side,sg in ((0,-1),(1,1)):
        ys,xs=np.nonzero(M)
        for y,x in zip(ys,xs):
            if side==1 and B_[y,x]: idx[1,y,x]=idx[0,y,x]; continue
            idx[side,y,x]=len(V); h=0 if B_[y,x] else H[y,x]
            V.append((X[y,x]*s, sg*h*s, z0+Y[y,x]*s))
        for y in range(res-1):
            for x in np.nonzero(M[y,:-1]&M[y,1:]&M[y+1,:-1]&M[y+1,1:])[0]:
                q=(idx[side,y,x],idx[side,y,x+1],idx[side,y+1,x+1],idx[side,y+1,x]); F.append(q if side==0 else q[::-1])
    me=bpy.data.meshes.new('horse'); me.from_pydata(V,[],F); me.update(); o=bpy.data.objects.new('horse',me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth=True
    m=o.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=3
    return o

def build(kind,fat=True):
    o=_build(kind)
    f=dict(p=1.12,n=1.06,b=1.20,r=1.06,q=1.17,k=1.17)[kind] if fat else 1
    if f!=1:
        for x in o: x.scale=(f,f,1)
    return o

def _build(kind):
    """Devolve lista de objetos da peça, com a base em z=0."""
    if kind=='p': return [lathe('pawn',prof_pawn())]
    if kind=='b':
        o=lathe('bishop',prof_bishop()); 
        bpy.ops.mesh.primitive_cube_add(size=1); c=bpy.context.object; c.scale=(.032,.6,.26); c.rotation_euler=(0,math.radians(32),0); c.location=(.115,0,1.16); c.hide_render=True
        m=o.modifiers.new('cut','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'; m.solver='EXACT'; return [o]
    if kind=='r': return [lathe('rook',prof_rook(),seg=240,deform=rook_cren)]
    if kind=='q':
        def crown(r,z,a):
            if z>1.37 and r>.215: k=(.5+.5*math.cos(a*8))**.8; f=(r-.215)/.095; return r*(1+.05*k*f), z+.085*k*f
            return r,z
        return [lathe('queen',prof_queen(),seg=216,deform=crown)]
    if kind=='k': return [lathe('king',prof_king()),cross(1.545,1.55)]
    if kind=='n':
        B=.40; b=lathe('kbase',spline(base(B)+[(.29,.262),(.0,.27)])); return [b,knight_head()]
