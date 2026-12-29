"""Packs the quadcopter mesh for the hero: python export_drone.py quad.json ../src/lib/drone.bin
Layout: uint32 header length, JSON header, then per part int16 xyz + pad, int8 normal + pad, uint16 index."""
import bpy, bmesh, json, struct, sys
import numpy as np
from mathutils import Matrix, Vector
q = json.load(open(sys.argv[1])); parts, blob, info = [], b'', {}
RATIO = {'motor': .55, 'pan': .3, 'hex': .3}
def put(a):
    global blob
    at = len(blob); blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4); return at
names = {i[2]: i[1] for i in q['inst']}
for k, (V, F) in q['geo'].items():
    if k not in names: continue
    me = bpy.data.meshes.new(k); me.from_pydata(V, [], F); me.validate()
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    r = next((v for n, v in RATIO.items() if names[k].startswith(n)), 1)
    o = bpy.data.objects.new(k, me); bpy.context.scene.collection.objects.link(o)
    if r < 1:
        o.modifiers.new('d', 'DECIMATE').ratio = r
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.6); me.calc_loop_triangles()
    P = np.array([v.co for v in me.vertices]); N = np.array([c.vector for c in me.corner_normals])
    c = (P.max(0) + P.min(0)) / 2; s = float(np.abs(P - c).max())
    L = np.array([t.loops for t in me.loop_triangles]).ravel(); vi = np.array([l.vertex_index for l in me.loops])
    row = np.concatenate([np.round((P[vi[L]] - c) / s * 32767), np.round(N[L] * 127)], 1).astype(np.int16)
    u, idx = np.unique(row, axis=0, return_inverse=True); n = len(u); assert n < 65536
    pos = np.zeros((n, 4), '<i2'); pos[:, :3] = u[:, :3]; nor = np.zeros((n, 4), 'i1'); nor[:, :3] = u[:, 3:]
    info[k] = dict(name=names[k], n=n, i=len(idx), s=s, c=[float(x) for x in c], p=put(pos), nm=put(nor), ix=put(idx.ravel().astype('<u2')), at=[]); info[k]['mean'] = Vector(P.mean(0))
Z = {'spider top 2': .055, 'battery': .11, 'circuit': .03, 'Part2': -.045, 'part6': .0, '8rods': .045, 'electrical connector2': .045}
for nm, n, k, t in q['inst']:
    T = Matrix([list(r) for r in t]).transposed(); c = T @ info[k]['mean']; r = Vector((c.x, c.y, 0)); d = Vector((0, 0, 0)); screw = 'pan' in n or 'hex' in n
    if n in Z and r.length < .05: d.z = Z[n]
    elif r.length > .035 and n not in ('Part2', 'spider top 2'):
        d = r.normalized() * .045; d.z = {'propeller': .085, 'part5': .055, 'motor': .028, 'part8': -.03, 'electrical connector': -.02}.get(n, 0)
        if screw: d.z = .03 if c.z > .02 else -.03
    elif screw: d.z = .08 if c.z > .02 else -.075
    info[k]['at'].append(dict(m=[round(T[i][j], 6) for j in range(4) for i in range(3)], d=[round(x, 4) for x in d]))
tris = sum(v['i'] // 3 * len(v['at']) for v in info.values())
for v in info.values(): del v['mean']
h = json.dumps(list(info.values()), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<I', len(h)) + h + blob)
print('tris', tris, 'bytes', len(h) + len(blob)); 
for v in info.values(): print(v['name'], v['n'], v['i'] // 3, len(v['at']), [round(x, 4) for x in v['c']], round(v['s'], 4), v['at'][0]['m'][9:])
