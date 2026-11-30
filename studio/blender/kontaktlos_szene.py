"""Kontaktlos-Welt in Blender (fotoreal). Aufruf:
  blender -b -P studio/blender/kontaktlos_szene.py -- --still <frame> --engine EEVEE|CYCLES --out <datei.png>
Baut die Szene komplett aus Code: Kartenleser, Bankkarte (Goldchip, Kupferspule), Studio-HDRI, Tiefenschärfe."""
import bpy, math, sys, time
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, std):
    return argv[argv.index(name) + 1] if name in argv else std
ENGINE = arg('--engine', 'EEVEE')
OUT = arg('--out', '/tmp/kontaktlos_test.png')
FRAME = int(arg('--still', '1'))
HDR = '/Volumes/T7/denkwuerfel/assets/studio_small_09_2k.hdr'

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- Materialien ----------
def mat(name, farbe, rauh=0.4, metall=0.0, coat=0.0, emit=None, emit_st=0.0, alpha=1.0, trans=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*farbe, 1)
    b.inputs['Roughness'].default_value = rauh
    b.inputs['Metallic'].default_value = metall
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = emit_st
    if trans:
        b.inputs['Transmission Weight'].default_value = trans
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    return m

def hex2(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x ** 2.2 for x in c)  # sRGB -> linear

M_GEHAEUSE = mat('Gehaeuse', hex2('#16181D'), rauh=0.32, metall=0.1, coat=1.0)
M_GLAS = mat('Pad', hex2('#0A1820'), rauh=0.05, coat=1.0, emit=hex2('#5FE1F5'), emit_st=0.6)
M_TASTE = mat('Taste', hex2('#222530'), rauh=0.35, coat=0.8)
M_KARTE = mat('Karte', hex2('#101217'), rauh=0.55, coat=0.4)
M_GOLD = mat('Gold', hex2('#D9AE55'), rauh=0.18, metall=1.0)
M_KUPFER = mat('Kupfer', hex2('#C46A2A'), rauh=0.3, metall=1.0, emit=hex2('#F2C26B'), emit_st=0.0)
M_BODEN = mat('Boden', hex2('#030305'), rauh=0.35, metall=0.2, coat=0.6)

def box(name, size, loc, m, bevel=0.0, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bm = o.modifiers.new('Bevel', 'BEVEL'); bm.width = bevel; bm.segments = seg
    bpy.ops.object.shade_smooth()
    o.data.materials.append(m)
    return o

# ---------- Welt ----------
box('Boden', (60, 60, 0.02), (0, 0, -0.01), M_BODEN)
leser = box('Leser', (3.0, 4.4, 0.55), (0, 0, 0.275), M_GEHAEUSE, bevel=0.16, seg=6)
box('Pad', (2.5, 2.0, 0.04), (0, 0.9, 0.56), M_GLAS, bevel=0.05)  # y = hinten (Blender: Y nach hinten)
for i in range(12):
    x = ((i % 3) - 1) * 0.7; y = -0.55 - (i // 3) * 0.42
    box(f'Taste{i}', (0.56, 0.32, 0.08), (x, y, 0.58), M_TASTE, bevel=0.035)

# Karte über dem Pad
karte = box('Karte', (3.4, 2.14, 0.035), (0, 0.9, 0.56 + 0.42), M_KARTE, bevel=0.012, seg=3)
for i in range(6):
    px = -0.95 + (-0.115 if i % 2 == 0 else 0.115); py = 0.9 - 0.1 + (i // 2 - 1) * 0.125
    box(f'Pad{i}', (0.215, 0.11, 0.006), (px, py, 0.56 + 0.42 + 0.02), M_GOLD, bevel=0.008, seg=2)
# Kupferspule als Kurve (3 Windungen am Rand)
for s in range(3):
    ix = 3.4 / 2 - 0.16 - s * 0.07; iy = 2.14 / 2 - 0.16 - s * 0.07
    kurve = bpy.data.curves.new(f'Spule{s}', 'CURVE'); kurve.dimensions = '3D'
    kurve.bevel_depth = 0.008; kurve.bevel_resolution = 3
    sp = kurve.splines.new('POLY'); pts = [(-ix, -iy), (ix, -iy), (ix, iy), (-ix, iy), (-ix, -iy)]
    sp.points.add(len(pts) - 1)
    for k, (x, y) in enumerate(pts):
        sp.points[k].co = (x, 0.9 + y, 0.56 + 0.42 + 0.019, 1)
    o = bpy.data.objects.new(f'Spule{s}', kurve); sc.collection.objects.link(o); o.data.materials.append(M_KUPFER)

# ---------- Licht ----------
w = bpy.data.worlds.new('Welt'); sc.world = w; w.use_nodes = True
nt = w.node_tree; env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(HDR)
bg = nt.nodes['Background']; bg.inputs['Strength'].default_value = 0.35
nt.links.new(env.outputs['Color'], bg.inputs['Color'])
def licht(name, typ, loc, energie, farbe, groesse=1.0, ziel=(0, 0.9, 0.6)):
    d = bpy.data.lights.new(name, typ); d.energy = energie; d.color = farbe
    if typ == 'AREA': d.size = groesse
    o = bpy.data.objects.new(name, d); o.location = loc; sc.collection.objects.link(o)
    r = (Vector(ziel) - Vector(loc)).to_track_quat('-Z', 'Y'); o.rotation_euler = r.to_euler()
licht('Key', 'AREA', (3, -3, 5), 600, (1.0, 0.92, 0.82), 3)
licht('Rim', 'AREA', (-3, 4, 2.5), 500, (0.37, 0.88, 0.96), 2)
licht('Gold', 'POINT', (-3, 2, 2), 150, (0.95, 0.76, 0.42))

# ---------- Kamera ----------
cd = bpy.data.cameras.new('Kam'); cd.lens = 50; cd.dof.use_dof = True; cd.dof.aperture_fstop = 2.8
cam = bpy.data.objects.new('Kam', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (2.6, -3.2, 4.2)
ziel = Vector((0, 0.9, 0.8))
cam.rotation_euler = (ziel - cam.location).to_track_quat('-Z', 'Y').to_euler()
cd.dof.focus_distance = (ziel - cam.location).length

# ---------- Render ----------
sc.render.resolution_x = 1080; sc.render.resolution_y = 1920
sc.render.filepath = OUT; sc.frame_set(FRAME)
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
if ENGINE == 'CYCLES':
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL'
    prefs.get_devices(); [setattr(d, 'use', True) for d in prefs.devices]
else:
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 32
t = time.time(); bpy.ops.render.render(write_still=True); print(f'RENDERZEIT {ENGINE}: {time.time()-t:.1f} s -> {OUT}')
