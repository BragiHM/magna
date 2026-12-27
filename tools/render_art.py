import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math; from scene import *; from pieces import build
def floor(col,rough=.35,wall=None,wy=3.2):
    m=mat('floor',col,rough=rough,coat=.2); bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(m)
    if wall:
        bpy.ops.mesh.primitive_plane_add(size=40,location=(0,wy,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(mat('wall',wall,rough=.8))
def azulejo():
    m=mat('az',(.86,.87,.88),rough=.12,coat=1); nt=m.node_tree; N=nt.nodes; L=nt.links; p=N['Principled BSDF']
    tc=N.new('ShaderNodeTexCoord'); v=N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=9; w=N.new('ShaderNodeMath'); w.operation='SINE'; mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=22
    L.new(tc.outputs['Object'],v.inputs['Vector']); L.new(v.outputs['Distance'],mu.inputs[0]); L.new(mu.outputs[0],w.inputs[0]); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.55; r.color_ramp.elements[1].position=.62; r.color_ramp.elements[0].color=(.86,.87,.88,1); r.color_ramp.elements[1].color=(.02,.07,.32,1); L.new(w.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Base Color']); return m
def granite(): return mat('gr',(.30,.29,.28),noise=(.12,.115,.11),rough=.75,bump=.9,scale=6)
# id: (peça, material, parede, luz principal, luz de recorte, inclinação, rotação do cavalo)
P={
 'to':       ('p',lambda:mat('m',(.62,.17,.055),noise=(.42,.10,.03),rough=.62,bump=.35,scale=3),(.36,.15,.05),(1,.80,.58),(1,.55,.25),-12,0),
 'amelia':   ('n',azulejo,(.10,.17,.33),(1,.95,.88),(.55,.75,1),0,0),
 'abilio':   ('r',lambda:mat('m',(.33,.19,.095),wood=(.13,.065,.03),rough=.6,bump=.5,scale=.8),(.11,.15,.07),(1,.93,.75),(.85,1,.6),0,0),
 'rui':      ('b',lambda:mat('m',(.80,.47,.01),rough=.16,coat=1),(.42,.10,.04),(1,.95,.85),(1,.35,.12),-9,0),
 'beatriz':  ('r',granite,(.085,.115,.14),(.92,.96,1),(.6,.8,1),0,0),
 'valerio':  ('b',lambda:mat('m',(.52,.33,.12),noise=(.30,.17,.05),rough=.30,metal=1,scale=2),(.13,.055,.035),(1,.86,.65),(1,.7,.4),0,0),
 'irina':    ('q',lambda:mat('m',(.52,.008,.025),rough=.10,coat=1),(.17,.012,.03),(1,.90,.88),(1,.3,.4),6,0),
 'duque':    ('n',lambda:mat('m',(.012,.011,.013),rough=.34,coat=.6),(.10,.016,.014),(1,.72,.62),(1,.12,.07),0,0),
 'condessa': ('q',lambda:mat('m',(.03,.22,.13),noise=(.012,.09,.05),rough=.10,coat=1,scale=1.5),(.025,.075,.055),(.92,1,.92),(.4,1,.7),0,0),
 'carrasco': ('r',lambda:mat('m',(.10,.095,.09),noise=(.26,.085,.028),rough=.55,metal=.85,bump=.7,scale=2.4),(.028,.026,.026),(1,.80,.60),(1,.30,.08),0,0),
 'cristal':  ('q',lambda:mat('m',(.93,.97,1),rough=.02,trans=1,ior=1.5),(.13,.16,.24),(1,1,1),(.7,.85,1),0,0),
 'rei':      ('k',lambda:mat('m',(.86,.56,.20),rough=.17,metal=1),(.055,.038,.020),(1,.90,.72),(1,.75,.4),0,0),
 'espelho':  ('p',lambda:mat('m',(.95,.95,.96),rough=.03,metal=1),(.16,.16,.17),(1,1,1),(.8,.9,1),0,0),
 'maquina':  ('k',lambda:mat('m',(.035,.04,.045),rough=.28,metal=1),(.012,.028,.034),(.65,.9,1),(.2,.9,1),0,0),
}
def portrait(k,out,w,h,spp):
    kind,mk,wall,key,rim,tilt,rot=P[k]; reset(w,h,spp,False); world(wall,.35); floor(tuple(c*.55 for c in wall),.28,wall)
    o=build(kind); setmat(o,mk()); H=dict(p=.96,n=1.27,b=1.40,r=1.0,q=1.62,k=1.82)[kind]
    e=bpy.data.objects.new('root',None); bpy.context.collection.objects.link(e)
    for x in o: x.parent=e
    e.rotation_euler=(0,math.radians(tilt),math.radians(rot)); 
    if tilt: e.location=(-.0,0,.36*math.sin(abs(math.radians(tilt))))
    f=1.55/H; e.scale=(f,f,f)
    if k=='maquina':
        for z,r in ((.50,.262),(1.10,.415),(.23,.49)):
            bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.009,location=(0,0,z*f),major_segments=128); t=bpy.context.object; t.scale=(f,f,f); t.data.materials.append(mat('em',(.15,.85,1),emit=9))
    if k in('duque','carrasco'): area((-1.9,-1.5,3.4),(0,0,.9),.7,95,key)
    else: area((-2.4,-2.6,3.0),(0,0,.8),1.5,190,key)
    area((2.3,.9,1.6),(0,0,.9),.5,170,rim,sy=2.4); area((-1.9,1.5,1.0),(0,0,.8),.4,60,rim,sy=2.0); area((0,1.6,.3),(0,3.2,1.5),1.2,55,rim)
    if k=='cristal': area((0,2.2,1.4),(0,0,.8),2.2,130,(.8,.9,1))
    camera((.0,-6.2,1.30),(0,0,.80),lens=88 if h>w else 100,dof=6.1,fstop=1.0); shot(f'{out}/p_{k}.png'); print('OK',k,flush=True)
def hero(out,w,h,spp,name='hero'):
    from mathutils import Vector
    reset(w,h,spp,False); world((.35,.25,.18),.04)
    bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(mat('floor',(.020,.018,.017),rough=.30,coat=.3))
    bpy.ops.mesh.primitive_plane_add(size=40,location=(0,1.7,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(mat('wall',(.37,.215,.115),rough=.85))
    p=build('p'); setmat(p,mat('i',(.93,.77,.52),wood=(.82,.62,.37),rough=.3,coat=.5,scale=.7))
    q=build('q'); setmat(q,mat('q',(0,0,0)))
    for o in q: o.visible_camera=o.visible_diffuse=o.visible_glossy=o.visible_transmission=False; o.visible_shadow=True
    for o in p: o.visible_shadow=False
    l=bpy.data.lights.new('s','SPOT'); l.energy=430; l.spot_size=math.radians(84); l.spot_blend=.8; l.shadow_soft_size=.022; l.color=(1,.78,.52); o=bpy.data.objects.new('s',l); o.location=(-.92,-2.35,.42); o.rotation_euler=(Vector((.30,1.5,1.35))-o.location).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o)
    A1=area((1.7,.5,1.2),(0,0,.5),.4,16,(1,.85,.65),sy=1.6,gloss=False); A2=area((-2.2,-1.0,1.4),(0,0,.6),.5,22,(1,.9,.75),gloss=False)
    camera((.12,-8.2,.92),(.36,0,1.18),lens=68,dof=8.2,fstop=1.6); shot(f'{out}/{name}_A.png')
    for x in q: x.hide_render=True
    shot(f'{out}/{name}_B.png')
    for x in list(bpy.context.scene.objects):
        if x.type=='MESH' and x not in p: x.hide_render=True
    bpy.context.scene.render.film_transparent=True; bpy.context.scene.cycles.samples=16; shot(f'{out}/{name}_M.png')
    from PIL import Image; A,B,M=[Image.open(f'{out}/{name}_{k}.png') for k in 'ABM']; A.paste(B,(0,0),M.getchannel('A')); A.convert('RGB').save(f'{out}/{name}.png'); print('OK hero',flush=True)
if __name__=='__main__':
    a=sys.argv[1:]; 
    for k in (list(P)+['hero'] if a[1]=='all' else a[1].split(',')):
        if k=='hero': hero(a[0],int(a[5]) if len(a)>5 else int(a[2]),int(a[6]) if len(a)>6 else int(a[3]),int(a[4]))
        else: portrait(k,a[0],int(a[2]),int(a[3]),int(a[4]))
