"""Tabuleiros dos mundos, pintados e iluminados em numpy. tabuleiros.py <saída> <nomes|all>
Cada um devolve cor (albedo 0..1) e relevo; relight() dá-lhe luz rasante, brilho e vinheta."""
import sys, os, math, numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as ndi
N=1200; Q=N//8; yy,xx=np.mgrid[0:N,0:N].astype(np.float32); I=(xx//Q).astype(int); J=(yy//Q).astype(int); LIGHT=((I+J)%2==0); fx,fy=(xx%Q)/Q,(yy%Q)/Q
edge=np.minimum(np.minimum(fx,1-fx),np.minimum(fy,1-fy))*Q # distância à borda da casa, em px
def C(*c): return np.array(c,np.float32)/255
def fbm(seed,sc=(6,6),oc=6,gain=.5):
    r=np.random.default_rng(seed); o=np.zeros((N,N),np.float32); a=1;t=0; sx,sy=sc
    for _ in range(oc):
        gx,gy=min(N,int(sx)+4),min(N,int(sy)+4); g=r.random((gy,gx)).astype(np.float32); z=ndi.zoom(g,(N/(gy-3)+.02,N/(gx-3)+.02),order=3)[:N,:N]
        o+=a*z; t+=a; a*=gain; sx*=2; sy*=2
        if sx>N/2 and sy>N/2: break
    o/=t; return np.clip((o-o.mean())/(o.std()*4)+.5,0,1)
def per(seed,f): # por casa: campo que muda de casa para casa
    r=np.random.default_rng(seed); return r.random((8,8))[J,I]*f
def shift(img,seed): # cada casa vem de outro sítio da mesma pedra ou tábua
    r=np.random.default_rng(seed); o=np.empty_like(img)
    for j in range(8):
        for i in range(8):
            a,b=r.integers(0,N-Q,2); p=img[b:b+Q,a:a+Q]; k=r.integers(0,4) if r.random()<.6 else 0
            if k%2: p=p[::-1,::-1]
            o[j*Q:j*Q+Q,i*Q:i*Q+Q]=p
    return o
def mix(a,b,t): t=np.clip(t,0,1)[...,None]; return a*(1-t)+b*t
def ramp(t,st):
    p=[q[0] for q in st]; c=np.array([q[1] for q in st],np.float32); return np.stack([np.interp(t,p,c[:,k]) for k in range(3)],-1).astype(np.float32)
def pick(a,b): return np.where(LIGHT[...,None],a,b)
def bevel(w=5,d=1.0): return np.clip(edge/w,0,1)**.6*d
def relight(col,h,spec=.25,gloss=30,rough=1.0,vig=.16,amb=.62,sheen=.10):
    gy,gx=np.gradient(h.astype(np.float32)); nz=1/np.sqrt(1+(gx*rough)**2+(gy*rough)**2); nx,ny=-gx*rough*nz,-gy*rough*nz
    L=np.array([-.52,-.62,.60]); L/=np.linalg.norm(L); d=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1)/L[2]; H=L+np.array([0,0,1]); H/=np.linalg.norm(H); s=np.clip(nx*H[0]+ny*H[1]+nz*H[2],0,1)**gloss; s0=H[2]**gloss
    o=col*(amb+(1-amb)*d)[...,None]+spec*np.clip(s-s0,0,1)[...,None]; g=np.exp(-(((xx/N-.24)/.62)**2+((yy/N-.18)/.55)**2)); o=o*(1+sheen*g)[...,None]+(sheen*.12*g)[...,None]
    r2=((xx/N-.5)**2+(yy/N-.5)**2)*2; return o*(1-vig*r2**1.4)[...,None]
def line(mask_w,w): return np.clip(1-(edge/w),0,1)
def draw(f,S=2): im=Image.new('L',(N*S,N*S),0); f(ImageDraw.Draw(im),S); return np.asarray(im.resize((N,N),Image.LANCZOS),np.float32)/255
B={}
def board(n): return lambda f:B.__setitem__(n,f)
@board('tasca')
def _(): # toalha de tasca: algodão vermelho e branco
    w1=np.sin(xx*math.pi/2.5)*.5+.5; w2=np.sin(yy*math.pi/2.5)*.5+.5; over=((xx//5+yy//5)%2==0); h=np.where(over,w1,w2); n=fbm(1,(5,5)); l=C(240,230,212)*(.94+.10*n[...,None]); d=mix(C(152,30,26),C(176,44,34),n)
    s=fbm(2,(60,60),3); col=pick(l,d); st=np.minimum(np.abs(fx-.5),np.abs(fy-.5)); thin=(np.abs(edge-9)<1.6); col=np.where((thin&LIGHT)[...,None],mix(col,C(176,44,34),np.full((N,N),.55)),col); col=np.where((thin&~LIGHT)[...,None],mix(col,C(240,230,212),np.full((N,N),.30)),col)
    f=fbm(5,(2.2,2.8),2); return relight(col*(.93+.12*s[...,None]),h*.55+f*70,.04,12,.9,.22,.5,.12)
@board('azulejos')
def _(): # azulejos pintados à mão
    def mot(d,S):
        q=Q*S
        for j in range(8):
            for i in range(8):
                x0,y0=i*q,j*q
                for a,b,s0 in ((0,0,0),(1,0,90),(1,1,180),(0,1,270)):
                    cx,cy=x0+a*q,y0+b*q
                    for r,w in ((.30,.020),(.245,.010)): R=r*q; d.arc((cx-R,cy-R,cx+R,cy+R),s0,s0+90,fill=255,width=int(w*q))
                    t=math.radians(s0+45)
                    for off in (-.42,0,.42):
                        u=t+off; px,py=cx+math.cos(u)*q*.37,cy+math.sin(u)*q*.37; r=q*(.034 if off==0 else .022); d.ellipse((px-r,py-r,px+r,py+r),fill=255)
                    r=q*.135; d.pieslice((cx-r,cy-r,cx+r,cy+r),s0,s0+90,fill=255); r=q*.07; d.pieslice((cx-r,cy-r,cx+r,cy+r),s0,s0+90,fill=0)
                m=q*.055; cx,cy=x0+q/2,y0+q/2
                for a in range(4):
                    u=a*math.pi/2; px,py=cx+math.cos(u)*q*.105,cy+math.sin(u)*q*.105; r=q*.040; d.ellipse((px-r,py-r,px+r,py+r),fill=255)
                r=q*.030; d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=255)
    m=draw(mot,3); n=fbm(3,(40,40),4); m=m*(.72+.4*n); g=fbm(4,(7,7),4); l=mix(C(226,228,224),C(210,217,220),g); d=mix(C(196,138,44),C(214,160,66),g+per(4,.4)-.2)
    col=pick(mix(l,C(70,108,170),m*.42),mix(d,C(246,228,176),m*.55)); gr=np.clip(1-edge/2.6,0,1); col=mix(col,C(196,190,176),gr); return relight(col,bevel(9,3.2)+fbm(9,(14,14),3)*2.2,.55,60,1.0,.14,.62,.20)
@board('calcada')
def _(): # calçada portuguesa: calcário e basalto
    r=np.random.default_rng(7); K=6; c=Q/K; P=[];T=[]
    for j in range(8*K):
        for i in range(8*K): P.append(((i+.5)*c+r.normal(0,c*.12),(j+.5)*c+r.normal(0,c*.12))); T.append(((i//K)+(j//K))%2==0)
    P=np.array(P); T=np.array(T); from scipy.spatial import cKDTree; tr=cKDTree(P); pts=np.stack([xx.ravel()+fbm(8,(70,70),2).ravel()*5,yy.ravel()+fbm(9,(70,70),2).ravel()*5],-1); dd,ii=tr.query(pts,k=2,p=3); e=((dd[:,1]-dd[:,0])).reshape(N,N); ii=ii[:,0].reshape(N,N)
    sh=r.normal(0,1,len(P))[ii]; tilt=(r.normal(0,1,(len(P),2))[ii]); lx,ly=xx-P[ii][...,0],yy-P[ii][...,1]; n=fbm(10,(120,120),3); l=C(214,204,184)*(1+.055*sh+.16*(n-.5))[...,None]; d=C(62,64,68)*(1+.13*sh+.34*(n-.5))[...,None]; col=np.where(T[ii][...,None],l,d)
    j_=np.clip(1-e/3.0,0,1); moss=fbm(12,(9,9),4); jc=np.where(T[ii][...,None],mix(C(150,138,114),C(138,134,92),(moss-.5)*6),mix(C(52,50,48),C(70,86,42),(moss-.46)*7)); col=mix(col,jc,j_); h=np.clip(e/6,0,1)**.55*4.2+(tilt[...,0]*lx+tilt[...,1]*ly)*.045+n*2.2; return relight(col,h,.16,22,1.0,.18,.50,.10)
@board('pista')
def _(): # fibra de carbono e betão polido, com riscas de pista
    k=6; a=((xx//k)%4); b=((yy//k)%4); tw=((a+b)%4<2); g=np.where(tw,(xx%k)/k,(yy%k)/k); wv=.5+.5*np.sin(g*math.pi); d=ramp(np.where(tw,.35+.5*wv,.05+.35*wv),[(0,C(22,22,26)),(1,C(66,67,76))]); n=fbm(13,(150,150),3); s=fbm(14,(5,5),5); l=mix(C(196,194,188),C(222,220,214),s)*(.94+.12*n[...,None]); col=pick(l,d)
    y=C(250,178,10); q=(np.abs(edge-7)<1.5)&~LIGHT; cor=(np.minimum(fx,1-fx)<.24)&(np.minimum(fy,1-fy)<.24); col=np.where((q&cor)[...,None],y,col); ch=((fx+fy)*Q%26<13)&(edge<6)&LIGHT&((fy<.05)); return relight(col,bevel(5,2.4)+np.where(LIGHT,n*.35,0),.42,46,1.0,.18,.62,.24)
@board('lajes')
def _(): # lajes de castelo com musgo nas juntas
    n=fbm(15,(9,9),7,.6); m=fbm(16,(28,28),5,.6); l=mix(C(142,127,100),C(178,163,132),shift(n,1)+per(1,.3)-.15); d=mix(C(104,117,120),C(136,148,148),shift(m,2)+per(2,.3)-.15); wob=(fbm(17,(46,46),3)-.5)*9; e=edge+wob; col=pick(l,d); gap=np.clip(1-(e-2)/5,0,1); mo=fbm(18,(13,13),4); g=mix(C(38,36,30),C(82,104,42),(mo-.42)*5); col=mix(col,g,gap); splash=np.clip((mo-.62)*6,0,1)*np.clip(1-e/26,0,1); col=mix(col,C(92,112,50),splash*.8); cr=np.abs(fbm(19,(7,7),5)-.5); ck=np.clip(1-cr/.0045,0,1)*(fbm(20,(4,4),2)>.60); col*=(1-.45*ck)[...,None]
    h=np.clip((e-1)/8,0,1)**.6*6+shift(m,3)*4.5-ck*3; return relight(col,h,.10,14,1.0,.22,.46,.06)
@board('pergaminho')
def _(): # pergaminho e couro gravado a ouro
    n=fbm(21,(6,6),7,.6); f=fbm(22,(3,90),4)
    def ink(d,S):
        q=Q*S
        for j in range(8):
            for i in range(8):
                if (i+j)%2: continue
                cx,cy=(i+.5)*q,(j+.5)*q; k=(i*3+j*5)%4; R=q*.36
                if k==0: [d.ellipse((cx-R*t,cy-R*t,cx+R*t,cy+R*t),outline=255,width=3) for t in (1,.7,.4)]; [d.line((cx,cy,cx+math.cos(a*math.pi/6)*R,cy+math.sin(a*math.pi/6)*R),fill=255,width=2) for a in range(12)]
                if k==1: [d.ellipse((cx-R,cy-R*t,cx+R,cy+R*t),outline=255,width=3) for t in (1,.55,.2)]; [d.ellipse((cx-R*t,cy-R,cx+R*t,cy+R),outline=255,width=3) for t in (.55,.2)]
                if k==2: [d.regular_polygon((cx,cy,R),n_,a_,outline=255,width=3) for n_,a_ in ((3,0),(3,180),(6,0))]; d.ellipse((cx-R,cy-R,cx+R,cy+R),outline=255,width=3)
                if k==3: d.line([(cx+R*.045*t*math.cos(t*.75),cy+R*.045*t*math.sin(t*.75)) for t in np.linspace(0,22,220)],fill=255,width=3); d.rectangle((cx-R,cy-R*.62,cx+R,cy+R*.62),outline=255,width=2)
    def gold(d,S):
        q=Q*S
        for j in range(8):
            for i in range(8):
                if (i+j)%2==0: continue
                x,y=i*q,j*q; a=q*.07; d.rectangle((x+a,y+a,x+q-a,y+q-a),outline=255,width=4); b=q*.11; d.rectangle((x+b,y+b,x+q-b,y+q-b),outline=255,width=2)
                for sx in (0,1):
                    for sy in (0,1):
                        cx,cy=x+(q-b*1.9 if sx else b*1.9),y+(q-b*1.9 if sy else b*1.9); r=q*.040; d.regular_polygon((cx,cy,r*1.3),4,0,fill=255)
    l=mix(C(214,190,142),C(236,217,176),n+per(5,.25)-.12)*(.95+.1*f[...,None]); st=np.clip(1-edge/30,0,1)**2; l=mix(l,C(150,108,58),st*.40); l=mix(l,C(92,58,28),draw(ink,3)*.34); g=fbm(23,(110,110),3); d=mix(C(82,42,24),C(112,60,34),n+per(6,.3)-.15)*(.86+.28*g[...,None]); au=draw(gold,3); d=mix(d,C(214,166,84),au*.80)
    return relight(pick(l,d),bevel(5,2.2)+np.where(LIGHT,f*1.6,g*4.5)-np.where(LIGHT,0,au*1.6),.26,26,1.0,.20,.58,.12)
@board('cabare')
def _(): # art déco: laca preta com leques de ouro e champanhe
    def fan(d,S):
        q=Q*S
        for j in range(8):
            for i in range(8):
                if (i+j)%2==0: continue
                x,y=i*q,j*q; cx,cy=x+q/2,y+q*.97
                for r in (.86,.66,.46,.26): R=q*r*.56; d.arc((cx-R,cy-R*1.62,cx+R,cy+R*1.62),180,360,fill=255,width=3)
                for a in range(9): t=math.pi*(1+a/8); d.line((cx+math.cos(t)*q*.146,cy+math.sin(t)*q*.236,cx+math.cos(t)*q*.48,cy+math.sin(t)*q*.78),fill=255,width=2)
    m=draw(fan,3); n=fbm(24,(3,3),4); w=np.sin((xx+yy)*.9)*.5+.5; l=mix(C(206,176,148),C(226,202,176),n+w*.12-.06); d=mix(C(24,15,18),C(38,22,27),n); d=mix(d,C(206,150,74),m*.52); col=pick(l,d); au=np.clip(1-np.abs(edge-1.2)/1.8,0,1); col=mix(col,C(222,170,92),au*.9); return relight(col,bevel(4,1.6)+m*np.where(LIGHT,0,.9),.55,70,1.0,.20,.64,.30)
def veios(seed,a,b,sc=3.0,w=.05,k=2.0):
    n=fbm(seed,(sc,sc),6,.55); m=fbm(seed+50,(sc*2.2,sc*2.2),6,.55); v=np.clip(1-np.abs(n-.5)/w,0,1)**k; v2=np.clip(1-np.abs(m-.52)/(w*.45),0,1)**k; return n,np.clip(v*.8+v2*.6,0,1)
@board('noite')
def _(): # mármore cinza e carmesim, noite de lua
    n,v=veios(26,0,0,2.6,.05); n2,v2=veios(27,0,0,3.4,.035); l=mix(C(136,132,138),C(176,172,176),shift(n,4)); l=mix(l,C(222,216,218),shift(v,4)*.55); d=mix(C(54,8,14),C(92,16,24),shift(n2,5)); d=mix(d,C(170,60,58),shift(v2,5)*.42)
    col=pick(l,d); gap=np.clip(1-edge/2.2,0,1); col=mix(col,C(12,8,10),gap); moon=np.exp(-(((xx/N-.30)/.5)**2+((yy/N-.2)/.42)**2)); o=relight(col,bevel(5,2.4),.5,60,1.0,.42,.62,.26); return o*(np.array([.94,.96,1.08])*(.86+.22*moon[...,None]))
@board('malaquite')
def _(): # malaquite e marfim, fio de ouro
    n=fbm(28,(4,4),4,.45); n=shift(n,6); b=np.sin(n*74+fbm(29,(20,20),3)*2.4)*.5+.5; b2=np.sin(n*31)*.5+.5; d=ramp(b*.62+b2*.38,[(0,C(2,20,15)),(.45,C(4,34,24)),(.8,C(9,52,36)),(1,C(28,80,57))]); m,v=veios(30,0,0,3,.03); l=mix(C(206,194,166),C(228,218,194),shift(m,7)); l=mix(l,C(190,170,132),shift(v,7)*.32); col=pick(l,d); au=np.clip(1-np.abs(edge-.8)/2.0,0,1); col=mix(col,C(214,168,84),au*.95); return relight(col,bevel(4,1.8),.55,70,1.0,.18,.64,.28)
@board('forja')
def _(): # chapas de ferro com brasas nas juntas
    n=fbm(31,(10,10),7,.62); br=fbm(32,(4,220),4); br2=fbm(33,(220,4),4); l=mix(C(118,112,106),C(146,139,131),np.where(I%2==0,br,br2)*.6+n*.3)*(.92+.16*n[...,None]); ru=np.clip((n-.58)*5,0,1); l=mix(l,C(132,84,52),ru*.45); d=mix(C(34,30,30),C(62,55,52),n); d=mix(d,C(92,46,24),np.clip((fbm(34,(16,16),5)-.60)*5,0,1)*.55); col=pick(l,d); h=bevel(7,5.0)+n*4+np.where(LIGHT,np.where(I%2==0,br,br2)*.9,0)
    cx,cy=np.minimum(fx,1-fx)*Q-17,np.minimum(fy,1-fy)*Q-17; rr=np.sqrt(cx**2+cy**2); h+=np.clip(1-(rr/7.0)**2,0,1)**.5*5; col*=(1-.4*np.clip(1-np.abs(rr-8)/2.2,0,1))[...,None]; o=relight(col,h,.34,24,1.0,.24,.46,.08)
    e=fbm(35,(7,7),4); hot=np.clip(1-edge/3.4,0,1)*np.clip((e-.30)*2.6,.12,1.0); glow=np.clip(1-edge/22,0,1)**2*np.clip((e-.38)*2.4,0,1); return o*(1-hot[...,None]*.9)+ramp(hot,[(0,C(0,0,0)),(.4,C(190,42,4)),(.8,C(255,128,20)),(1,C(255,206,96))])+glow[...,None]*C(190,56,8)*.55
@board('gelo')
def _(): # gelo: neve soprada e gelo fundo com fendas
    n=fbm(36,(5,5),6,.55); w=fbm(37,(3,16),5); l=mix(C(140,172,196),C(192,214,228),n*.4+w*.6); d=mix(C(16,44,78),C(38,82,120),shift(n,8)); r=np.random.default_rng(5)
    def crack(dr,S):
        for _ in range(34):
            x,y=r.random(2)*N*S; a=r.random()*6.28
            for _ in range(r.integers(8,22)):
                nx,ny=x+math.cos(a)*20*S,y+math.sin(a)*20*S; dr.line((x,y,nx,ny),fill=int(r.integers(110,255)),width=int(r.integers(1,4))); x,y=nx,ny; a+=r.normal(0,.5)
    c=draw(crack,2); cb=ndi.gaussian_filter(c,5); d=mix(d,C(150,196,224),c*.6+cb*.35); b=fbm(38,(60,60),2); bub=np.clip((fbm(58,(150,150),2)-.86)*12,0,1); d=mix(d,C(206,236,250),bub*.35); l=mix(l,C(150,192,216),c*.22); col=pick(l,d); fr=np.clip(1-edge/15,0,1)**1.6*(.55+.7*fbm(39,(90,90),3)); col=mix(col,C(244,251,255),fr*.72); return relight(col,bevel(6,2.4)+np.where(LIGHT,w*5,0)+c*1.4,.60,70,1.0,.16,.62,.30)
@board('salao')
def _(): # sala do trono: mármore creme e preto com embutidos de ouro
    n,v=veios(40,0,0,2.4,.045); n2,v2=veios(41,0,0,2.8,.022,1.4); l=mix(C(204,188,158),C(232,220,196),shift(n,9)); l=mix(l,C(172,144,100),shift(v,9)*.40); d=mix(C(44,35,32),C(70,57,51),shift(n2,10)); d=mix(d,C(206,164,92),shift(v2,10)*.62); col=pick(l,d)
    a=np.minimum(fx,1-fx)*Q; b=np.minimum(fy,1-fy)*Q; fr=(np.abs(edge-12)<1.5)&((a>26)|(b>26)); cor=np.clip(1.5-np.abs(np.abs(a-22)+np.abs(b-22)-9),0,1); au=np.maximum(np.clip(1-np.abs(edge-.6)/2.4,0,1),np.maximum(np.where(fr,.85,0),cor*.9)); col=mix(col,C(224,176,88),au*np.where(LIGHT,.72,.92)); return relight(col,bevel(4,2)+au*.8,.62,80,1.0,.18,.62,.32)
@board('espelhos')
def _(): # sala dos espelhos: vidro prateado e vidro fumado
    g=(xx+yy)/(2*N); s=fbm(42,(1.6,1.6),3); st=np.exp(-((((fx+fy)-.62)/.10)**2))+.6*np.exp(-((((fx+fy)-.90)/.045)**2)); l=ramp(np.clip(g*.35+s*.65,0,1),[(0,C(142,150,162)),(.5,C(184,191,200)),(1,C(222,227,232))]); d=ramp(np.clip(g*.35+s*.65,0,1),[(0,C(44,49,60)),(.5,C(66,73,87)),(1,C(94,102,118))]); col=pick(l,d); col=col+(st*np.where(LIGHT,.085,.055))[...,None]; bz=np.clip(1-edge/9,0,1); up=((fx+fy)<1); col=col*(1+np.where(bz>0,np.where(up,.20,-.22),0)*np.clip(edge/1.5,0,1))[...,None]; gap=np.clip(1-edge/1.6,0,1); col=mix(col,C(8,9,12),gap*.8); return relight(col,np.zeros((N,N)),0,20,1,.20,.62,.26)
@board('grelha')
def _(): # placa de circuito: pistas e grelha de luz
    r=np.random.default_rng(11)
    def tr(d,S):
        q=Q*S
        for j in range(8):
            for i in range(8):
                x,y=i*q,j*q
                for k in range(5):
                    a=.16+.17*k; L=.16+r.random()*.32; b=.06+r.random()*.12; p=[(x+a*q,y),(x+a*q,y+L*q),(x+(a+b)*q,y+(L+b)*q)]
                    if r.random()<.5: p=[(u,2*y+q-v) for u,v in p]
                    d.line(p,fill=255,width=5,joint='curve'); u,v=p[-1]; R=q*.018; d.ellipse((u-R,v-R,u+R,v+R),fill=255)
    t=draw(tr,3); n=fbm(43,(4,4),4); l=mix(C(26,66,80),C(34,84,98),n); d=mix(C(5,11,16),C(9,18,25),n); col=pick(mix(l,C(66,150,166),t*.55),mix(d,C(18,68,84),t*.75)); o=relight(col,bevel(3,1.2)+t*1.2,.35,50,1.0,.24,.62,.16); g=np.clip(1-np.abs(edge)/1.8,0,1); gl=np.exp(-edge/7.0); f=.62+.55*fbm(44,(3,3),2); return o+(g*f)[...,None]*C(70,226,255)*.85+(gl*f)[...,None]*C(0,150,190)*.30
@board('atelier')
def _(): # Bauhaus: papel de cartaz com acentos primários
    n=fbm(45,(170,170),3); g=fbm(46,(4,4),4); l=C(232,222,200)*(.95+.10*n[...,None]); d=C(120,116,108)*(.92+.16*n[...,None]); col=pick(l,d); pr=[C(200,52,34),C(28,78,150),C(228,168,32)]
    def geo(k):
        def f(dr,S):
            q=Q*S
            for j in range(8):
                for i in range(8):
                    if (i*5+j*3)%7!=k*2+1 or (i+j)%2==0: continue
                    x,y=i*q,j*q; m=(i+j*2)%4; s={0:0,1:90,2:180,3:270}[m]; cx,cy=x+(q if m in(1,2) else 0),y+(q if m in(2,3) else 0); R=q*.30; dr.pieslice((cx-R,cy-R,cx+R,cy+R),s,s+90,fill=255)
        return f
    for k in range(3): m=draw(geo(k),2); col=mix(col,pr[k]*(.92+.12*n[...,None]),m*.9)
    return relight(col*(.96+.08*g[...,None]),n*.45,.03,10,1.0,.12,.66,.06)
@board('placa')
def _(): # placa de impressão: PEI dourado texturado e plástico impresso
    r=np.random.default_rng(3); g=ndi.gaussian_filter(r.random((N,N)),1.5); g=(g-g.min())/(g.max()-g.min()); s=fbm(47,(3,3),4); l=mix(C(196,150,66),C(224,180,92),s+(g-.5)*.8); y=np.where(I%2==0,xx+yy,xx-yy); lh=np.abs(np.sin(y*math.pi/7.2)); d=mix(C(40,38,46),C(60,57,70),lh*.7+s*.3); col=pick(l,d); wall=(edge<9)&~LIGHT; col=np.where(wall[...,None],C(52,49,60)*(.9+.2*np.abs(np.sin(edge*math.pi/3))[...,None]),col); return relight(col,np.where(LIGHT,g*4.2,lh*2.0+np.clip(edge/3,0,1)*2.4),.42,18,1.0,.18,.54,.20)
@board('aurora')
def _(): # ardósia polida com aurora boreal por baixo
    a=fbm(48,(2.2,5),5,.5); b=fbm(49,(2.6,3),4); c=ramp(a,[(0,C(18,16,52)),(.35,C(22,74,104)),(.55,C(30,152,128)),(.72,C(112,96,186)),(1,C(196,92,150))]); r=np.random.default_rng(2); st=(r.random((N,N))>.9993).astype(np.float32); st=np.clip(ndi.gaussian_filter(st,.9)*9,0,1); d=c*(.34+.42*b[...,None]); l=mix(C(140,158,182),C(182,192,208),b); l=mix(l,c*1.3,np.full((N,N),.28)); col=pick(l,mix(d,C(230,240,255),st*.8)); return relight(col,bevel(4,1.8),.55,70,1.0,.20,.64,.26)
@board('bolacha')
def _(): # bolacha de baunilha e tablete de chocolate
    n=fbm(50,(40,40),4); s=fbm(51,(5,5),4); k=Q/5; gx,gy=np.abs(((xx%Q)%k)/k-.5)*2,np.abs(((yy%Q)%k)/k-.5)*2; wf=np.clip((np.maximum(gx,gy)-.66)/.26,0,1); l=mix(C(214,166,98),C(238,202,142),wf*.7+n*.35); l=mix(l,C(186,126,62),np.clip((s-.62)*4,0,1)*.4); e2=np.clip((edge-4)/16,0,1); inn=np.clip((edge-24)/6,0,1); d=mix(C(132,80,46),C(164,104,64),s*.6+.2); col=pick(l,d); gap=np.clip(1-edge/2.5,0,1); col=mix(col,np.where(LIGHT[...,None],C(150,96,46),C(34,16,9)),gap); h=np.where(LIGHT,wf*7+n*2.0+np.clip(edge/6,0,1)*3,e2**.6*9-inn*3.2); return relight(col,h,.42,26,1.0,.14,.52,.14)
@board('consola')
def _(): # pixéis de consola antiga, com tremido ordenado
    M=75; k=N//M*1; b=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16; P=16; u=(xx//Q*P+(xx%Q)//(Q/P)).astype(int); v=(yy//Q*P+(yy%Q)//(Q/P)).astype(int); th=b[v%4,u%4]; r=np.random.default_rng(4); g=ndi.gaussian_filter(r.random((128,128)),3); g=(g-g.min())/(g.max()-g.min()); t=g[v,u]; L4=[C(214,218,150),C(196,204,132)]; D4=[C(92,124,72),C(74,104,64)]; l=np.where((t>th)[...,None],L4[0],L4[1]); d=np.where((t>th)[...,None],D4[0],D4[1]); col=pick(l,d); pu,pv=u%P,v%P; ed=((pu==0)|(pv==0)); ed2=((pu==P-1)|(pv==P-1)); col=np.where(ed[...,None],col*1.07,col); col=np.where(ed2[...,None],col*.86,col); return np.clip(col,0,1)
@board('quadro')
def _(): # quadro da escola: giz e ardósia verde
    n=fbm(52,(5,5),6,.6); sm=fbm(53,(2.4,14),5); base=mix(C(34,62,52),C(48,80,68),n*.6+sm*.5); r=np.random.default_rng(9)
    def hat(d,S):
        q=Q*S
        for j in range(8):
            for i in range(8):
                if (i+j)%2: continue
                x,y=i*q,j*q; m=q*.045
                for t in np.arange(-.94,1.0,.040):
                    a=(max(0,t),max(0,-t)); b_=(min(1,1+t),min(1,1-t)); w=lambda:r.normal(0,q*.006); d.line((x+m+a[0]*(q-2*m)+w(),y+q-m-a[1]*(q-2*m)+w(),x+m+b_[0]*(q-2*m)+w(),y+m+(1-b_[1])*(q-2*m)+w()),fill=int(r.integers(120,215)),width=int(r.integers(6,12)))
    h=draw(hat,3); gr=fbm(54,(260,260),2); h=np.clip(h*1.5*(gr-.24)*1.7,0,1); fill=np.where(LIGHT,.27+.10*gr,0)*np.clip((edge-5)/4,0,1); wob=(fbm(55,(20,20),2)-.5)*5; bd=np.clip(1-np.abs(edge+wob-3)/1.8,0,1)*np.clip((gr-.22)*2.6,0,1); a=np.clip(fill+h*.17+bd*.55,0,1); col=mix(base,C(226,232,222),a); return relight(col,n*1.5,.02,10,1.0,.24,.66,.06)
@board('recortes')
def _(): # papel recortado em camadas, com sombra de estúdio
    n=fbm(56,(200,200),3); f=fbm(57,(5,5),4)
    l=C(238,230,214)*(.965+.07*n[...,None]); d=C(118,142,150)*(.95+.10*n[...,None]); col=pick(l,d); lay=[(9,C(230,219,199),C(104,129,138)),(19,C(243,236,222),C(126,150,157))]
    for r,cl,cd in lay: inner=np.roll(np.roll((edge>r).astype(np.float32),4,0),4,1); shd=ndi.gaussian_filter(1-inner,3.4)*(edge>r); c=pick(cl*(.965+.07*n[...,None]),cd*(.95+.10*n[...,None])); col=np.where((edge>r)[...,None],c*(1-.34*shd[...,None]),col)
    return relight(col*(.98+.05*f[...,None]),n*.40,.0,10,1.0,.12,.66,.08)
if __name__=='__main__':
    out=sys.argv[1]; ns=list(B) if sys.argv[2]=='all' else sys.argv[2].split(',')
    def tom(o): return np.where(o>.58,.58+(1-np.exp(-(o-.58)/.30))*.30,o) # ombro suave: as casas claras nunca queimam
    for n in ns: o=np.clip(tom(np.maximum(B[n](),0)),0,1); Image.fromarray((o*255+.5).astype('uint8')).save(f'{out}/board_{n}.png'); print('OK',n,flush=True)
