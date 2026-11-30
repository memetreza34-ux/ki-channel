"""Kontaktlos-Short: komplette 3D-Welt fotoreal in Blender (EEVEE), gesteuert über die Wortzeiten.

Aufruf (aus dem Repo-Root):
  blender -b -P studio/blender/kontaktlos_welt.py -- --frames 0,300,900 --out /Volumes/T7/denkwuerfel/render/kontaktlos/
  blender -b -P studio/blender/kontaktlos_welt.py -- --alle --out /Volumes/T7/denkwuerfel/render/kontaktlos/

Gleiche Logik wie studio/projekte/wissen/Kontaktlos.tsx (Three.js-Fassung). Koordinaten werden von three.js (y oben)
nach Blender (z oben) umgerechnet: B(x, y, z) = (x, -z, y). Overlays, Untertitel und Ton legt Remotion darüber.
"""
import bpy, json, math, os, sys, time
from mathutils import Vector, Euler

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(n, std=None):
    return ARGV[ARGV.index(n) + 1] if n in ARGV else std
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = arg('--out', '/Volumes/T7/denkwuerfel/render/kontaktlos/')
HDR = '/Volumes/T7/denkwuerfel/assets/studio_small_09_2k.hdr'
FPS = 30

# ───────────── Wortzeiten ─────────────
WZ = json.load(open(os.path.join(REPO, 'studio/projekte/kontaktlos/untertitel.json')))
import re
def norm(s): return re.sub(r'[^a-zäöüß0-9]', '', s.lower())
WOERTER = [(norm(c['text']), round(c['startMs'] / 1000 * FPS)) for c in WZ]
def bei(w, n=1):
    k = 0
    for x, f in WOERTER:
        if x.startswith(w):
            k += 1
            if k == n: return f
    return 0
ENDE = round(WZ[-1]['endMs'] / 1000 * FPS) + 15
T = dict(akku=bei('akku'), trotzdem=bei('trotzdem'), geheim=bei('geheimcode'), woher=bei('woher'), leser=bei('kartenleser'),
         dreizehn=bei('13'), inDeiner=bei('deiner', 1), laeuft=bei('läuft'), haeltst=bei('hältst', 1), fliesst=bei('fließt'),
         genug=bei('genug'), starten=bei('starten'), deshalb=bei('deshalb'), zentimeter=bei('zentimetern'), jetzt=bei('jetzt'),
         betrag=bei('betrag'), zaehler=bei('zähler', 1), zufall=bei('zufallszahl', 1), code=bei('code', 1), dafuer=bei('dafür'),
         bank=bei('bank', 2), trick=bei('trick'), faengt=bei('fängt'), nichts=bei('nichts'), gesehen=bei('gesehen'),
         wuerfelt=bei('würfelt'), darum=bei('darum'), euro=bei('euro'), zaehlt=bei('zählt'), pin2=bei('pin', 2), also=bei('also'),
         computer=bei('computer'), lebt=bei('lebt'), haeltst2=bei('hältst', 2), karte5=bei('karte', 5))

def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / max(1, b - a)))
    return t * t * (3 - 2 * t)
def zufall(i, n):
    x = math.sin(i * 127.1 + n * 311.7) * 43758.5453
    return x - math.floor(x)
def B(p):  # three.js -> Blender
    return Vector((p[0], -p[2], p[1]))
def add(a, b): return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

PAD = [0, 0.56, -0.9]
CHIPWELT = [40, 0, 0]
SERVER = [-40, 0, 0]

# ───────────── Szene ─────────────
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
COL = sc.collection

def hexlin(h):
    h = h.lstrip('#'); return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))

def mat(name, farbe, rauh=0.4, metall=0.0, coat=0.0, emit=None, emit_st=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*hexlin(farbe), 1)
    b.inputs['Roughness'].default_value = rauh
    b.inputs['Metallic'].default_value = metall
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = (*hexlin(emit), 1)
        b.inputs['Emission Strength'].default_value = emit_st
    return m

def attr_glow(m, socket_name='Emission Strength', faktor=1.0, attr='glow'):
    """Emission-Stärke aus der Objekt-Eigenschaft `glow` (eine Materialkopie für viele Objekte)."""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = attr
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = faktor
    nt.links.new(a.outputs['Fac'], mul.inputs[0]); nt.links.new(mul.outputs[0], b.inputs[socket_name])

def leucht_mat(name, farbe, faktor=8.0):
    """Reines Leuchten mit Transparenz: Objekt-Eigenschaft `glow` 0..1 = Sichtbarkeit und Helligkeit."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    mix = nt.nodes.new('ShaderNodeMixShader'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*hexlin(farbe), 1)
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = 'glow'
    cl = nt.nodes.new('ShaderNodeClamp'); mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = faktor
    nt.links.new(a.outputs['Fac'], cl.inputs['Value']); nt.links.new(cl.outputs[0], mix.inputs['Fac'])
    nt.links.new(a.outputs['Fac'], mul.inputs[0]); nt.links.new(mul.outputs[0], em.inputs['Strength'])
    nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs['Surface'])
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    return m

def box(name, size, loc, m, bevel=0.0, seg=4, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bm = o.modifiers.new('Bevel', 'BEVEL'); bm.width = bevel; bm.segments = seg; bm.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth()
    o.data.materials.append(m)
    if parent: o.parent = parent
    o.location = loc
    return o

def kugel(name, r, loc, m, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(0, 0, 0), segments=24, ring_count=12)
    o = bpy.context.object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    if parent: o.parent = parent
    o.location = loc
    return o

def ring(name, R, r, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=10)
    o = bpy.context.object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    return o

def leer(name, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); COL.objects.link(o); o.location = loc; return o

M = dict(
    gehaeuse=mat('Gehaeuse', '#16181D', 0.32, 0.1, 1.0),
    pad=mat('PadGlas', '#0A1820', 0.05, 0.0, 1.0, '#5FE1F5', 0.5),
    taste=mat('Taste', '#22252C', 0.38, 0.0, 0.8),
    karte=mat('Karte', '#101217', 0.55, 0.0, 0.4),
    gold=mat('Gold', '#D9AE55', 0.18, 1.0, 0.0, '#F2C26B', 0.0),
    kupfer=mat('Kupfer', '#C46A2A', 0.3, 1.0, 0.0, '#F2C26B', 0.0),
    boden=mat('Boden', '#020203', 0.62, 0.0, 0.0),
    rack=mat('Rack', '#12151C', 0.35, 0.4, 0.6),
    zelle=mat('Zelle', '#0E121B', 0.28, 0.9, 0.0, '#F2C26B', 0.0),
    zelleC=mat('ZelleCyan', '#0E121B', 0.28, 0.9, 0.0, '#5FE1F5', 0.0),
    abgreifer=mat('Abgreifer', '#0C0D10', 0.5, 0.0, 0.5),
    wuerfel=mat('Wuerfel', '#1E2A44', 0.25, 0.0, 1.0, '#5FE1F5', 0.15),
    schluessel=mat('Schluessel', '#E2B65C', 0.2, 1.0, 0.0, '#F2C26B', 0.0),
)
for k in ('gold', 'kupfer', 'zelle', 'zelleC', 'schluessel'):
    attr_glow(M[k], faktor={'gold': 3.0, 'kupfer': 6.0, 'zelle': 0.22, 'zelleC': 0.45, 'schluessel': 1.5}[k])
TASTE_AN = mat('TasteAn', '#FF6B4A', 0.38, 0.0, 0.8, '#FF6B4A', 4.0)
KARTE_TR = M['karte']
b = KARTE_TR.node_tree.nodes['Principled BSDF']
a = KARTE_TR.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = 'deck'
KARTE_TR.node_tree.links.new(a.outputs['Fac'], b.inputs['Alpha'])
try: KARTE_TR.surface_render_method = 'DITHERED'
except Exception: pass

L_CYAN = leucht_mat('FeldRing', '#5FE1F5', 10.0)
L_GOLD = leucht_mat('GoldLicht', '#F2C26B', 14.0)
L_KORALLE = leucht_mat('KoralleLicht', '#FF6B4A', 10.0)
L_GRAU = leucht_mat('Grau', '#6E7480', 1.5)
L_WEISS = leucht_mat('Weiss', '#FFF4D6', 20.0)

# Boden
M['boden'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.25
box('Boden', (200, 200, 0.02), (0, 0, -0.01), M['boden'])

# Leser
leser = box('Leser', (3.0, 4.4, 0.55), B([0, 0.275, 0]), M['gehaeuse'], 0.17, 6)
box('Pad', (2.5, 2.0, 0.04), B([PAD[0], 0.56, PAD[2]]), M['pad'], 0.05)
TASTEN = []
for i in range(12):
    x = ((i % 3) - 1) * 0.7; z = 0.55 + (i // 3) * 0.42
    TASTEN.append(box(f'Taste{i}', (0.56, 0.32, 0.08), B([x, 0.58, z]), M['taste'], 0.035))

# Feldringe
RINGE = []
for k in range(7):
    o = ring(f'Feld{k}', 1.0, 0.016, L_CYAN); o['glow'] = 0.0; RINGE.append(o)

# Karte (Elternobjekt = Drehpunkt)
KARTE = leer('KarteMitte')
k_body = box('KarteKoerper', (3.4, 2.14, 0.035), (0, 0, 0), M['karte'], 0.012, 3, KARTE); k_body['deck'] = 1.0
for i in range(6):
    px = -0.95 + (-0.115 if i % 2 == 0 else 0.115); py = 0.1 - (i // 2 - 1) * 0.125
    p = box(f'ChipPad{i}', (0.215, 0.11, 0.006), (px, py, 0.02), M['gold'], 0.006, 2, KARTE); p['glow'] = 0.0
box('ChipTraeger', (0.5, 0.4, 0.005), (-0.95, 0.1, 0.016), mat('ChipTraeger', '#3A2E18', 0.5, 0.6), 0, 1, KARTE)
SPULE = []
SPUL_PFAD = []
for s in range(3):
    ix = 3.4 / 2 - 0.16 - s * 0.07; iy = 2.14 / 2 - 0.16 - s * 0.07
    cu = bpy.data.curves.new(f'Spule{s}', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.009; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); pts = [(-ix, -iy), (ix, -iy), (ix, iy), (-ix, iy), (-ix, -iy)]
    sp.points.add(len(pts) - 1)
    for j, (x, y) in enumerate(pts): sp.points[j].co = (x, y, 0.0, 1)
    o = bpy.data.objects.new(f'Spule{s}', cu); COL.objects.link(o); o.parent = KARTE; o.data.materials.append(M['kupfer']); o['glow'] = 0.0
    SPULE.append(o)
    if s == 1: SPUL_PFAD = pts
PULS = kugel('Puls', 0.05, (0, 0, 0.01), L_WEISS, KARTE); PULS['glow'] = 0.0

# Chip-Inneres
N = 18
ZELLEN = []
for i in range(N * N):
    cx = (i % N) - N / 2 + 0.5; cz = (i // N) - N / 2 + 0.5; h = 0.08 + zufall(i, 3) * 0.3
    o = box(f'Zelle{i}', (0.38, 0.38, h), B(add(CHIPWELT, [cx * 0.5, h / 2, cz * 0.5])), M['zelleC'] if i % 7 == 0 else M['zelle'])
    o['glow'] = 0.0; ZELLEN.append((o, math.hypot(cx, cz), zufall(i, 9)))
BAHNEN = [kugel(f'Bahn{k}', 0.09, (0, 0, 0), L_GOLD if k % 2 else L_CYAN) for k in range(16)]
KERN = kugel('ChipKern', 0.3, B(add(CHIPWELT, [0, 0.55, 0])), L_WEISS)
for o in BAHNEN + [KERN]: o['glow'] = 0.0

# Serverhalle
STREIFEN = []
for x in (-1.6, 1.6):
    for i in range(7):
        box(f'Rack{x}_{i}', (1.0, 1.1, 2.8), B(add(SERVER, [x, 1.4, -i * 1.3])), M['rack'], 0.04)
        ziel = x > 0 and i == 3
        for j in range(7):
            bpy.ops.mesh.primitive_plane_add(size=1)
            o = bpy.context.object; o.scale = (0.05, 0.8, 1); o.rotation_euler = (0, math.pi / 2, 0)
            o.location = B(add(SERVER, [x + (-0.51 if x > 0 else 0.51), 1.4 - 1.1 + j * 0.36, -i * 1.3]))
            o.data.materials.append(L_KORALLE if ziel else L_GOLD)
            o['glow'] = 0.4; STREIFEN.append((o, ziel, i, j))
STRAHL = box('Strahl', (0.05, 1, 0.05), (0, 0, 0), L_CYAN); STRAHL['glow'] = 0.0

# Schlüssel (zwei Hälften)
SCHLUESSEL = []
for seite in (-1, 1):
    g = leer(f'Schluessel{seite}')
    bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.06); t = bpy.context.object; t.data.materials.append(M['schluessel']); t.parent = g; t.location = (-0.45, 0, 0); t.rotation_euler = (math.pi / 2, 0, 0)
    box(f'Bart{seite}', (0.9, 0.08, 0.08), (0.12, 0, 0), M['schluessel'], 0.01, 2, g)
    for xx in (0.32, 0.46): box(f'Zahn{seite}{xx}', (0.08, 0.08, 0.14), (xx, 0, -0.1), M['schluessel'], 0.01, 2, g)
    for c in g.children: c['glow'] = 0.3
    SCHLUESSEL.append(g)

# Abgreifer + Code-Funken
ABGREIFER = leer('Abgreifer', B([2.6, 1.0, -0.9]))
box('AbgreiferKoerper', (0.9, 0.6, 0.22), (0, 0, 0), M['abgreifer'], 0.06, 3, ABGREIFER)
kugel('AbgreiferLED', 0.04, (0.3, -0.15, 0.12), L_KORALLE, ABGREIFER)['glow'] = 1.0
FUNKEN = [box(f'Funke{k}', (0.06, 0.06, 0.06), (0, 0, 0), L_GOLD) for k in range(24)]
FUNKEN_GRAU = [box(f'FunkeG{k}', (0.06, 0.06, 0.06), (0, 0, 0), L_GRAU) for k in range(24)]

# Würfel
WUERFEL = box('Wuerfel', (1, 1, 1), (0, 0, 0), M['wuerfel'], 0.16, 6)
for p in [(0, 0.51, 0), (0.51, 0.2, 0.2), (0.51, -0.2, -0.2), (0.2, 0.2, 0.51), (-0.2, -0.2, 0.51), (0, 0, 0.51)]:
    kugel('Auge', 0.08, B(p), L_KORALLE, WUERFEL)['glow'] = 1.0

# ───────────── Licht, Welt, Kamera ─────────────
w = bpy.data.worlds.new('Welt'); sc.world = w; w.use_nodes = True; nt = w.node_tree
env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(HDR)
bg = nt.nodes['Background']; bg.inputs['Strength'].default_value = 0.22
lp = nt.nodes.new('ShaderNodeLightPath'); mixw = nt.nodes.new('ShaderNodeMixShader'); dunkel = nt.nodes.new('ShaderNodeBackground')
dunkel.inputs['Color'].default_value = (*hexlin('#06080E'), 1)
nt.links.new(env.outputs['Color'], bg.inputs['Color'])
nt.links.new(lp.outputs['Is Camera Ray'], mixw.inputs['Fac'])
nt.links.new(bg.outputs[0], mixw.inputs[1]); nt.links.new(dunkel.outputs[0], mixw.inputs[2])
nt.links.new(mixw.outputs[0], nt.nodes['World Output'].inputs['Surface'])

def licht(name, typ, loc, energie, farbe, groesse=1.0, ziel=(0, 0.9, 0.6)):
    d = bpy.data.lights.new(name, typ); d.energy = energie; d.color = hexlin(farbe) if isinstance(farbe, str) else farbe
    if typ == 'AREA': d.size = groesse
    o = bpy.data.objects.new(name, d); o.location = loc; COL.objects.link(o)
    o.rotation_euler = (Vector(ziel) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
licht('Key', 'AREA', (3, -3, 6), 700, '#FFEBD2', 4)
licht('Rim', 'AREA', (-3, 4, 2.5), 450, '#5FE1F5', 2)
licht('Gold', 'POINT', (-3, 3, 2), 120, '#F2C26B')
PADLICHT = licht('PadLicht', 'POINT', tuple(B([0, 1.2, -0.9])), 40, '#5FE1F5')
CHIPLICHT = licht('ChipLicht', 'POINT', (0, 0, 0), 0, '#F2C26B')
licht('ServerKey', 'AREA', tuple(B(add(SERVER, [0, 4, 2]))), 300, '#FFEBD2', 6, tuple(B(add(SERVER, [0, 1, -3]))))
licht('ChipKey', 'AREA', tuple(B(add(CHIPWELT, [3, 6, 4]))), 120, '#FFEBD2', 6, tuple(B(CHIPWELT)))

cd = bpy.data.cameras.new('Kam'); cd.sensor_fit = 'VERTICAL'; cd.dof.use_dof = True
CAM = bpy.data.objects.new('Kam', cd); COL.objects.link(CAM); sc.camera = CAM

# ───────────── Kamerastationen (wie Kontaktlos.tsx) ─────────────
def glatt(x): return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2

def karte_zustand(f):
    y = 1.7
    if f >= T['trotzdem'] - 6: y = 1.7 + (0.42 - 1.7) * sm(T['trotzdem'] - 6, T['trotzdem'] + 24, f)
    if f >= T['woher']: y = 0.42 + (1.9 - 0.42) * sm(T['woher'], T['woher'] + 20, f)
    if f >= T['haeltst'] - 4: y = 1.9 + (0.42 - 1.9) * sm(T['haeltst'] - 4, T['haeltst'] + 22, f)
    if f >= T['deshalb']: y = 0.42 + (2.4 - 0.42) * sm(T['deshalb'], T['zentimeter'] + 10, f)
    if f >= T['jetzt']: y = 0.42
    if f >= T['also'] - 12: y = 1.5
    if f >= T['lebt'] - 6: y = 1.5 + 1.4 * sm(T['lebt'] - 6, ENDE, f)
    if f < T['trotzdem']: roe = 0.75
    elif f < T['inDeiner'] - 6: roe = 1 - sm(T['trotzdem'], T['trotzdem'] + 16, f)
    elif f < T['jetzt']: roe = sm(T['inDeiner'] - 6, T['inDeiner'] + 6, f)
    elif f >= T['also'] - 12: roe = 0.75
    else: roe = 0.0
    dreh = f * 0.01 if f < T['trotzdem'] else ((f - T['also']) * 0.012 if f >= T['also'] - 12 else 0)
    feld_an = (T['leser'] - 6 <= f < T['jetzt'] + 6) or (T['trick'] - 6 <= f < T['gesehen']) or (T['also'] - 12 <= f < T['lebt'] + 10)
    strom = max(0.0, 1 - (y - 0.42) / 0.9) if feld_an else 0.0
    return y, roe, dreh, strom, feld_an

def stationen(f, karte_pos):
    drift = lambda a: [math.sin(f / 70 + a) * 0.25, math.sin(f / 90 + a) * 0.12, 0]
    return [
        (0, add([1.6, 4.4, 2.6], drift(0)), add(karte_pos, [0, -0.2, 0]), 32, 22, 1.75),
        (T['trotzdem'] - 4, [4.8, 2.0, 4.2], [0, 0.9, -0.6], 34, 30, 2.3),
        (T['geheim'] - 4, [-0.6, 1.9, 0.9], [-0.95, 0.98, -1.0], 30, 18, 1.15),
        (T['woher'] - 2, [5.5, 3.6, 5.5], [0, 1.0, -0.6], 36, 26, 2.3),
        (T['leser'] - 2, [3.6, 1.1, 3.4], [0, 1.0, -0.9], 34, 24, 2.3),
        (T['inDeiner'] - 4, [0.4, 6.2, 0.4], add(karte_pos, [0, 0, -0.1]), 34, 26, 2.3),
        (T['haeltst'] - 4, [3.8, 2.4, 3.0], [0, 0.8, -0.9], 32, 26, 2.3),
        (T['genug'] - 2, [-1.2, 2.0, 0.6], [-0.95, 1.0, -1.0], 26, 20, 1.2),
        (T['deshalb'] - 2, [6.4, 2.0, -0.9], [0, 1.6, -0.9], 34, 24, 2.3),
        (T['jetzt'] - 6, add(CHIPWELT, [5.5, 6.5, 6.5]), add(CHIPWELT, [0, 0, 0]), 36, 14, 1.3),
        (T['betrag'], add(CHIPWELT, [2.4, 3.0, 3.2]), add(CHIPWELT, [0, 0.4, 0]), 34, 60, 2.0),
        (T['dafuer'] - 6, add(SERVER, [0.4, 1.6, 6.5]), add(SERVER, [0.4, 1.4, -4]), 40, 12, 1.0),
        (T['bank'], add(SERVER, [0.1, 1.6, 3.6]), add(SERVER, [0.5, 1.4, -1.5]), 38, 40, 1.0),
        (T['trick'] - 4, [4.6, 2.6, 3.6], [1.2, 0.9, -0.9], 34, 12, 2.3),
        (T['gesehen'] - 14, add(SERVER, [-0.4, 1.8, 1.5]), add(SERVER, [1.6, 1.4, -3.9]), 34, 12, 1.0),
        (T['wuerfelt'] - 8, [3.2, 2.6, 3.4], [0, 2.3, -0.9], 34, 12, 2.3),
        (T['darum'] - 2, [1.6, 2.6, 3.6], [0, 0.6, 1.0], 32, 22, 1.9),
        (T['zaehlt'], [0.8, 3.2, 3.0], [0, 0.6, 1.1], 30, 40, 1.6),
        (T['also'] - 12, [1.6, 4.4, 2.6], [0, 1.9, -0.9], 32, 20, 1.75),
        (T['lebt'] - 6, [1.6, 4.4, 2.6], [0, 2.06, -0.9], 32, 40, 1.75),
    ]

def kamera(f, karte_pos, ort):
    st = stationen(f, karte_pos)
    _, pos, ziel, fov, _, a = st[0]
    for s in st[1:]:
        if f < s[0]: break
        u = glatt(min(1, (f - s[0]) / s[4]))
        pos = [pos[j] + (s[1][j] - pos[j]) * u for j in range(3)]
        ziel = [ziel[j] + (s[2][j] - ziel[j]) * u for j in range(3)]
        fov = fov + (s[3] - fov) * u
        a = a + (s[5] - a) * u
    pos = [ziel[j] + (pos[j] - ziel[j]) * a for j in range(3)]
    if ort == 'leser':
        pos = add(pos, [math.sin(f / 70 + 1) * 0.25, math.sin(f / 90 + 1) * 0.12, 0])
    return pos, ziel, fov

# ───────────── Bild für Bild ─────────────
def setze(f):
    y, roe, dreh, strom, feld_an = karte_zustand(f)
    karte_pos = [PAD[0], PAD[1] + y, PAD[2]]
    if T['jetzt'] - 6 <= f < T['dafuer'] - 6: ort = 'chip'
    elif (T['dafuer'] - 6 <= f < T['trick'] - 4) or (T['gesehen'] - 14 <= f < T['wuerfelt'] - 8): ort = 'server'
    else: ort = 'leser'

    # Karte
    KARTE.location = B(karte_pos)
    KARTE.rotation_euler = Euler((0.04, -0.02, -dreh), 'XYZ')
    k_body['deck'] = 1 - roe * 0.6
    for o in SPULE: o['glow'] = 0.15 + strom * (0.6 + 0.4 * math.sin(f / 3))
    if T['laeuft'] <= f < T['haeltst']:
        p = ((f - T['laeuft']) / max(1, T['haeltst'] - T['laeuft'])) % 1
        pts = SPUL_PFAD; segs = [(Vector(pts[i] + (0,)), Vector(pts[i + 1] + (0,))) for i in range(4)]
        laengen = [(b_ - a_).length for a_, b_ in segs]; ziel_l = p * sum(laengen)
        for (a_, b_), l in zip(segs, laengen):
            if ziel_l <= l: PULS.location = a_ + (b_ - a_) * (ziel_l / l) + Vector((0, 0, 0.012)); break
            ziel_l -= l
        PULS['glow'] = 1.0
    else:
        PULS['glow'] = 0.0
    blitz = max(0.0, 1 - (f - T['starten'] + 4) / 18) if f >= T['starten'] - 4 else 0.0
    chip_glut = max(sm(T['geheim'] - 4, T['geheim'] + 4, f) * (1 - sm(T['woher'] - 8, T['woher'], f)) * 0.6,
                    0.55 + blitz if T['starten'] - 6 <= f < T['deshalb'] + 10 else 0.0)
    for o in KARTE.children:
        if o.name.startswith('ChipPad'): o['glow'] = chip_glut
    CHIPLICHT.location = KARTE.location + Vector((-0.95, -0.1, 0.4)); CHIPLICHT.data.energy = chip_glut * 30

    # Feld
    nah_chip = 0 if T['genug'] - 4 <= f < T['deshalb'] + 6 else 1
    if feld_an: feld = 1 - 0.75 * sm(T['deshalb'], T['zentimeter'] + 10, f) * (1 if f < T['jetzt'] else 0)
    elif T['wuerfelt'] - 8 <= f < T['also'] - 12: feld = 0.6
    else: feld = 0.0
    feld *= nah_chip
    for k, o in enumerate(RINGE):
        ph = ((f / 26 + k / 7) % 1 + 1) % 1
        o.location = B([PAD[0], PAD[1] + 0.06 + ph * 1.6, PAD[2]])
        r = 1.25 * (1 - ph * 0.55); o.scale = (r, r, 1)
        o['glow'] = (1 - ph) * 0.85 * feld
        o.hide_render = o['glow'] < 0.01
    PADLICHT.data.energy = 60 if feld_an else 10

    # Tasten
    for i, o in enumerate(TASTEN):
        o.data.materials[0] = TASTE_AN if (i == 4 and T['pin2'] - 4 <= f < T['also'] - 8) else M['taste']

    # Chip-Inneres
    t = max(0, f - (T['jetzt'] - 6)); an_chip = ort == 'chip'
    for o, r, z in ZELLEN:
        o['glow'] = max(0.0, min(1.0, (t * 0.22 - (N / 2 - r)) / 2)) * (0.2 + 0.8 * z) if an_chip else 0.0
    for k, o in enumerate(BAHNEN):
        wk = k / 16 * 2 * math.pi; p = ((t / 18 + zufall(k, 4)) % 1 + 1) % 1; rr = 5 * (1 - p)
        o.location = B(add(CHIPWELT, [math.cos(wk) * rr, 0.5, math.sin(wk) * rr])); o['glow'] = 1.0 if an_chip else 0.0
    KERN['glow'] = 1.0 if an_chip else 0.0; s_ = 1 + 0.3 * math.sin(t / 3); KERN.scale = (s_, s_, s_)

    # Server
    an_server = ort == 'server'
    alarm = sm(T['gesehen'] - 8, T['gesehen'], f) if f >= T['gesehen'] - 14 else 0
    ss = max(0.0, min(1.0, (f - T['dafuer']) / 26))
    for o, ziel, i, j in STREIFEN:
        o['glow'] = (0.6 + 0.4 * max(ss, alarm)) if ziel else (0.35 + 0.25 * math.sin(f / 7 + i + j))
        if ziel and alarm <= 0: o.data.materials[0] = L_GOLD
        elif ziel: o.data.materials[0] = L_KORALLE
    laenge = ss * (4 + 3 * 1.3)
    STRAHL.location = B(add(SERVER, [0.55, 1.4, 4 - laenge / 2])); STRAHL.scale = (1, max(0.001, laenge), 1)
    STRAHL['glow'] = 1.0 if (an_server and f >= T['dafuer']) else 0.0

    # Schlüssel
    zeig = an_server and T['dafuer'] <= f < T['trick']
    rein = sm(T['dafuer'], T['dafuer'] + 12, f); tt = sm(T['karte5'] - 2, T['karte5'] + 14, f)
    for n, g in enumerate(SCHLUESSEL):
        seite = -1 if n == 0 else 1
        g.location = B(add(SERVER, [0.45 + seite * tt * 0.55, 1.5 + seite * tt * 0.1, 0.6]))
        g.rotation_euler = (0, seite * tt * 0.15, math.sin(f / 18) * 0.35 + seite * tt * 0.25)
        sc_ = 0.75 * rein if zeig and (n == 0 or tt > 0.05) else 0.0001
        g.scale = (sc_, sc_, sc_)
        for c in g.children: c['glow'] = 0.35 + 0.5 * tt

    # Abgreifer
    zeig_ab = T['trick'] - 6 <= f < T['gesehen']
    ABGREIFER.hide_render = not zeig_ab
    for c in ABGREIFER.children: c.hide_render = not zeig_ab
    tot = sm(T['nichts'] - 4, T['nichts'] + 8, f); ta = max(0, f - T['faengt'])
    ger = [2.6, 1.0, -0.9]
    for k in range(24):
        p = ((ta / 30 + zufall(k, 5)) % 1 + 1) % 1
        st0 = [0.6, 0.5 + zufall(k, 6) * 0.2, PAD[2] + (zufall(k, 7) - 0.5) * 1.2]
        pos = [st0[0] + (ger[0] - st0[0]) * p, st0[1] + (ger[1] - st0[1]) * p - (p * p * 0.9 * tot if tot > 0 else 0), st0[2] + (ger[2] - st0[2]) * p]
        grau = tot > 0 and p > 0.45
        for liste, aktiv in ((FUNKEN, not grau), (FUNKEN_GRAU, grau)):
            o = liste[k]; o.location = B(pos); o['glow'] = (1 - p * 0.6) if (aktiv and zeig_ab and f >= T['faengt']) else 0.0
            o.hide_render = o['glow'] < 0.01

    # Würfel
    zeig_w = T['wuerfelt'] - 8 <= f < T['darum']
    tw = max(0, f - (T['wuerfelt'] - 8)); hoch = 1.6 + math.sin(min(1, tw / 40) * math.pi) * 0.8
    WUERFEL.location = B([PAD[0], PAD[1] + hoch, PAD[2]]); WUERFEL.rotation_euler = (tw * 0.21, tw * 0.17, tw * 0.12)
    WUERFEL.hide_render = not zeig_w
    for c in WUERFEL.children: c.hide_render = not zeig_w

    # Kamera
    pos, ziel, fov = kamera(f, karte_pos, ort)
    CAM.location = B(pos)
    CAM.rotation_euler = (B(ziel) - B(pos)).to_track_quat('-Z', 'Y').to_euler()
    cd.angle_y = math.radians(fov)
    cd.dof.focus_distance = (B(ziel) - B(pos)).length
    cd.dof.aperture_fstop = 2.2 if (B(ziel) - B(pos)).length < 4 else 4.0

# ───────────── Render ─────────────
sc.render.resolution_x = 1080; sc.render.resolution_y = 1920; sc.render.fps = FPS
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.engine = 'BLENDER_EEVEE'
sc.eevee.taa_render_samples = int(arg('--samples', '8'))  # Standard schnell; 24 kaum besser, 3x langsamer
try:
    sc.render.use_motion_blur = '--blur' in ARGV; sc.render.motion_blur_shutter = 0.4
except Exception: pass
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93

# Leuchten (Compositor-Glare), Blender-5-tauglich, sonst ohne
try:
    ng = bpy.data.node_groups.new('Glanz', 'CompositorNodeTree')
    rl = ng.nodes.new('CompositorNodeRLayers'); gl = ng.nodes.new('CompositorNodeGlare')
    out = ng.nodes.new('NodeGroupOutput'); ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    try:
        gl.inputs['Type'].default_value = 'Bloom'
    except Exception as e:
        print('Glare-Typ:', e)
    for n_, v in (('Threshold', 1.0), ('Strength', 0.45), ('Size', 0.7)):
        if n_ in gl.inputs: gl.inputs[n_].default_value = v
    ng.links.new(rl.outputs['Image'], gl.inputs['Image']); ng.links.new(gl.outputs['Image'], out.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
except Exception as e:
    print('Glare aus:', e)

os.makedirs(OUT, exist_ok=True)
if '--alle' in ARGV:
    von = int(arg('--von', '0')); bis = int(arg('--bis', str(ENDE - 1)))
    frames = range(von, bis + 1)
else:
    frames = [int(x) for x in arg('--frames', '0').split(',')]
print('ENDE', ENDE, 'Frames', len(list(frames)))
t0 = time.time()
for f in frames:
    setze(f)
    sc.frame_set(f)
    sc.render.filepath = os.path.join(OUT, f'{f:04d}.jpg')
    if '--weiter' in ARGV and os.path.exists(sc.render.filepath): continue
    bpy.ops.render.render(write_still=True)
    print(f'BILD {f} fertig nach {time.time() - t0:.0f} s', flush=True)
print('FERTIG', time.time() - t0)
