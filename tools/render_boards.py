import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math; from scene import *
def wood(name,a,b,rough,coat,sx=(1.1,9),dark=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; p=N['Principled BSDF']
    p.inputs['Roughness'].default_value=rough; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.12
    tc=N.new('ShaderNodeTexCoord'); oi=N.new('ShaderNodeObjectInfo'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sx[0],sx[1],1)
    ad=N.new('ShaderNodeVectorMath'); ad.operation='ADD'; mul=N.new('ShaderNodeVectorMath'); mul.operation='SCALE'; mul.inputs['Scale'].default_value=1
    cx=N.new('ShaderNodeCombineXYZ'); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=57; L.new(oi.outputs['Random'],mu.inputs[0]); L.new(mu.outputs[0],cx.inputs[0]); L.new(mu.outputs[0],cx.inputs[1])
    L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],ad.inputs[0]); L.new(cx.outputs[0],ad.inputs[1])
    n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.6; n1.inputs['Detail'].default_value=6; n1.inputs['Distortion'].default_value=1.1; L.new(ad.outputs[0],n1.inputs['Vector'])
    n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=9; n2.inputs['Detail'].default_value=4; L.new(ad.outputs[0],n2.inputs['Vector'])
    mx=N.new('ShaderNodeMath'); mx.operation='MULTIPLY_ADD'; mx.inputs[1].default_value=.35; L.new(n2.outputs[0],mx.inputs[0]); s=N.new('ShaderNodeMath'); s.operation='MULTIPLY'; s.inputs[1].default_value=.65; L.new(n1.outputs[0],s.inputs[0]); L.new(s.outputs[0],mx.inputs[2])
    r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.64; r.color_ramp.elements[0].color=(*b,1); r.color_ramp.elements[1].color=(*a,1); L.new(mx.outputs[0],r.inputs[0])
    hs=N.new('ShaderNodeHueSaturation'); mr=N.new('ShaderNodeMapRange'); mr.inputs[3].default_value=.86; mr.inputs[4].default_value=1.12; L.new(oi.outputs['Random'],mr.inputs[0]); L.new(mr.outputs[0],hs.inputs['Value']); L.new(r.outputs[0],hs.inputs['Color']); L.new(hs.outputs[0],p.inputs['Base Color'])
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.10; bp.inputs['Distance'].default_value=.01; L.new(n2.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal']); return m
def marble(name,a,b,rough,coat,scale=1.0,pos=(.47,.53)):
    m=wood(name,a,b,rough,coat,(scale,scale)); r=[n for n in m.node_tree.nodes if n.type=='VALTORGB'][0]
    r.color_ramp.elements[0].position=pos[0]; r.color_ramp.elements[1].position=pos[1]; [n for n in m.node_tree.nodes if n.type=='TEX_NOISE'][0].inputs['Distortion'].default_value=2.4; return m
def brass():
    m=wood('l',(.62,.44,.21),(.50,.34,.15),.42,0,(1.0,34)); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.85; return m
def flat(name,c,rough=.7,metal=0): return mat(name,c,rough=rough,metal=metal)
B={
 'nogueira': (lambda:(wood('l',(.62,.40,.20),(.48,.28,.125),.42,.35), wood('d',(.155,.066,.028),(.070,.027,.012),.38,.4)),(.02,.01,.006)),
 'preto':    (lambda:(wood('l',(.36,.205,.095),(.235,.12,.05),.45,.25), wood('d',(.040,.037,.035),(.026,.024,.023),.62,0,(1.1,14))),(.008,.007,.007)),
 'marmore':  (lambda:(marble('l',(.74,.72,.67),(.42,.41,.39),.18,.6,.9,(.36,.47)), marble('d',(.030,.075,.058),(.16,.24,.20),.16,.6,1.0,(.34,.45))),(.10,.08,.05)),
 'ardosia':  (lambda:(marble('l',(.34,.36,.38),(.27,.29,.31),.6,0,2.2,(.35,.65)), marble('d',(.085,.095,.108),(.060,.068,.078),.6,0,2.2,(.35,.65))),(.02,.022,.026)),
 'torneio':  (lambda:(flat('l',(.80,.76,.62)), flat('d',(.075,.21,.115))),(.80,.76,.62)),
 'obsidiana':(lambda:(brass(), marble('d',(.010,.016,.030),(.035,.055,.095),.10,1,1.0,(.30,.42))),(.30,.19,.08)),
}
def go(name,out,size,spp):
    s=reset(size,size,spp,False); mk,gap=B[name]; ml,md=mk(); world((1,.97,.92),.8)
    area((-7,8,7),(0,0,0),6,620,(1,.95,.87)); area((7,-7,9),(0,0,0),8,300,(.9,.95,1))
    bpy.ops.mesh.primitive_plane_add(size=9,location=(0,0,-.02)); bpy.context.object.data.materials.append(flat('g',gap,.5))
    g=.0 if name=='torneio' else .008
    for i in range(8):
        for j in range(8):
            bpy.ops.mesh.primitive_cube_add(size=1,location=(i-3.5,j-3.5,-.05)); o=bpy.context.object; o.scale=(1-g,1-g,.1); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
            if name!='torneio': b=o.modifiers.new('b','BEVEL'); b.width=.012; b.segments=2
            o.data.materials.append(ml if (i+j)%2 else md)
    camera((0,0,12),(0,0,0),ortho=8); bpy.context.scene.camera.rotation_euler=(0,0,0); shot(f'{out}/board_{name}.png'); print('OK',name,flush=True)
if __name__=='__main__':
  a=sys.argv[1:]
  for n in (B if a[1]=='all' else a[1].split(',')): go(n,a[0],int(a[2]),int(a[3]))
