import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from render_boards import *

for n,a in (('plank-l',((.66,.43,.21),(.50,.29,.125),.5,.2,(.42,5))),('plank-d',((.115,.052,.025),(.055,.023,.011),.45,.25,(.42,5)))):
    reset(1092,360,32,False); m=wood(n,*a); world((1,.97,.92),.9); area((-6,5,7),(0,0,0),6,560,(1,.95,.87)); bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.scale=(7,2.4,1); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m); camera((0,0,12),(0,0,0),ortho=6.6); bpy.context.scene.camera.rotation_euler=(0,0,0); shot(f'{sys.argv[1]}/{n}.png'); print('OK',n,flush=True)
