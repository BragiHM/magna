import bpy, math
def reset(w,h,samples=64,transparent=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
    s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=True; s.cycles.max_bounces=8; s.render.film_transparent=transparent
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; return s
def world(col,st):
    n=bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value=(*col,1); n.inputs[1].default_value=st
def area(loc,target,size,power,col=(1,1,1),sy=None,gloss=True):
    from mathutils import Vector
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=col
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); o.visible_glossy=gloss; o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); return o
def camera(loc,target,ortho=None,lens=50,dof=None,fstop=2.8):
    from mathutils import Vector
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); bpy.context.scene.camera=o
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    else: c.lens=lens
    if dof: c.dof.use_dof=True; c.dof.focus_distance=dof; c.dof.aperture_fstop=fstop
    return o
def mat(name,color,rough=.35,metal=0,coat=0,wood=None,trans=0,ior=1.45,sss=0,bump=0,emit=0,noise=None,scale=1,coat_rough=.08):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; b=N['Principled BSDF']
    def setv(k,v):
        if k in b.inputs: b.inputs[k].default_value=v
    setv('Base Color',(*color,1)); setv('Roughness',rough); setv('Metallic',metal); setv('Coat Weight',coat); setv('Coat Roughness',coat_rough); setv('Transmission Weight',trans); setv('IOR',ior); setv('Subsurface Weight',sss)
    if emit: setv('Emission Color',(*color,1)); setv('Emission Strength',emit)
    if wood or noise:
        tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'],mp.inputs[0])
        nz=N.new('ShaderNodeTexNoise'); nz.inputs['Detail'].default_value=8; L.new(mp.outputs[0],nz.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); 
        if wood: # veios: ruído esticado na vertical
            mp.inputs['Scale'].default_value=(9*scale,9*scale,.9*scale); nz.inputs['Scale'].default_value=2.2; nz.inputs['Distortion'].default_value=.6
            r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.70
            r.color_ramp.elements[0].color=(*wood,1); r.color_ramp.elements[1].color=(*color,1)
        else:
            mp.inputs['Scale'].default_value=(scale,)*3; nz.inputs['Scale'].default_value=3; nz.inputs['Distortion'].default_value=1.2
            r.color_ramp.elements[0].position=.40; r.color_ramp.elements[1].position=.62; r.color_ramp.elements[0].color=(*noise,1); r.color_ramp.elements[1].color=(*color,1)
        L.new(nz.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color'])
        if bump:
            bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02; L.new(nz.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    return m
def setmat(objs,m):
    for o in objs: o.data.materials.clear(); o.data.materials.append(m)
def shot(path): bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
