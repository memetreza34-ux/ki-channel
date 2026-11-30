import React, {useMemo} from 'react';
import {useLoader, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {AnimationMixer, CanvasTexture, Color, Mesh as MeshT, MeshBasicMaterial, MeshPhysicalMaterial, PointLight, SphereGeometry, SRGBColorSpace} from 'three';
import type {AnimationAction, Bone, Mesh, Object3D, SkinnedMesh} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone as skelettKlon} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {Studiolicht} from '../../kit/Kino3D';
import {SzeneBereit, useSzeneLaden} from '../../kit/Modell3D';

/**
 * Kanal-Figur „Glas-Mensch“ (Arman 2026-11-30): eine Person aus dunklem Rauchglas, in der leuchtende Systembahnen laufen –
 * die Nische „unsichtbare Systeme“ als Figur. Körper: Quaternius Universal Base Characters (CC0), Bewegungen:
 * Universal Animation Library (CC0). Faceless: kein Gesicht, nur weiche Cyan-Augen. Korallen-Kern in der Brust.
 */

export type GlasClip = 'Idle_Loop' | 'Idle_Talking_Loop' | 'Spell_Simple_Idle_Loop' | 'Spell_Simple_Enter' | 'Interact' | 'PickUp_Table' | 'Walk_Formal_Loop' | 'Dance_Loop' | 'Sitting_Talking_Loop';
export type GlasPose = 'keine' | 'zeigen' | 'denken';
export type GlasSchritt = {ab: number; clip?: GlasClip; pose?: GlasPose};

const KOERPER = {mann: 'modelle/quaternius/Superhero_Male_FullBody.gltf', frau: 'modelle/quaternius/Superhero_Female_FullBody.gltf'};
const ANIM = 'modelle/quaternius/UAL1_Standard.glb';

const CYAN = '#5FE1F5';
const KORALLE = '#FF6B4A';
const GOLD = '#F2C26B';

/** Leiterbahn-Muster als Leuchtkarte (deterministisch). */
const useBahnen = (farbe: string) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext('2d')!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, 1024, 1024);
    let s = 7;
    const r = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    g.strokeStyle = farbe;
    g.fillStyle = farbe;
    g.lineCap = 'round';
    for (let i = 0; i < 140; i++) {
      let x = Math.floor(r() * 64) * 16;
      let y = Math.floor(r() * 64) * 16;
      g.lineWidth = r() < 0.2 ? 3 : 1.6;
      g.globalAlpha = 0.45 + r() * 0.55;
      g.beginPath();
      g.moveTo(x, y);
      const n = 2 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++) {
        const len = 16 * (2 + Math.floor(r() * 8));
        const dir = Math.floor(r() * 4);
        if (dir === 0) x += len;
        else if (dir === 1) x -= len;
        else if (dir === 2) y += len;
        else y -= len;
        g.lineTo(x, y);
      }
      g.stroke();
      g.beginPath();
      g.arc(x, y, 3.2, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.flipY = false;
    return t;
  }, [farbe]);

/** Zusätzliche Knochen-Drehungen über der Animation (Werte in Radiant, lokale Achsen der Quaternius-Knochen). */
const POSEN: Record<Exclude<GlasPose, 'keine'>, Record<string, [number, number, number]>> = {
  zeigen: {upperarm_r: [0, -0.2, -1.15], lowerarm_r: [0, 0, -0.15], hand_r: [0, 0, 0.1], head: [0, -0.25, 0]},
  denken: {head: [0.12, 0.2, -0.12], neck_01: [0.05, 0.1, 0]},
};

type GlasProps = {
  f: number;
  schritte: GlasSchritt[];
  koerper?: keyof typeof KOERPER;
  glut?: number; // Stärke der Bahnen 0..2
  bahnFarbe?: string;
};

/** Der Glas-Mensch als three.js-Knoten (Höhe ≈ 1,8 Einheiten, Füße bei y = 0). */
export const GlasMensch: React.FC<GlasProps> = ({f, schritte, koerper = 'mann', glut = 1, bahnFarbe = CYAN}) => {
  const {fps} = useVideoConfig();
  const body = useLoader(GLTFLoader, staticFile(KOERPER[koerper]));
  const anim = useLoader(GLTFLoader, staticFile(ANIM));
  const bahnen = useBahnen(bahnFarbe);

  const {szene, mixer, aktionen, knochen, haut, kernLicht} = useMemo(() => {
    const sz = skelettKlon(body.scene) as Object3D;
    const glas = new MeshPhysicalMaterial({
      color: new Color('#0C1422'),
      roughness: 0.18,
      metalness: 0.15,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      sheen: 0.6,
      sheenColor: new Color('#2A6F8A'),
      emissive: new Color(bahnFarbe),
      emissiveMap: bahnen,
      emissiveIntensity: 1,
    });
    const augen = new MeshBasicMaterial({color: new Color(CYAN), toneMapped: false});
    let h: Mesh | undefined;
    sz.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      m.frustumCulled = false;
      if (m.name.startsWith('Face.001')) m.material = augen; // Augen
      else if (m.name === 'Face') m.visible = false; // Augenbrauen weg
      else {
        m.material = glas;
        h = m;
      }
    });
    const mx = new AnimationMixer(sz);
    const akt: Record<string, AnimationAction> = {};
    for (const c of anim.animations) {
      const a = mx.clipAction(c);
      a.play();
      a.setEffectiveWeight(0);
      akt[c.name] = a;
    }
    const kn: Record<string, Bone> = {};
    sz.traverse((o) => {
      if ((o as Bone).isBone) kn[o.name] = o as Bone;
    });
    // Korallen-Kern in der Brust (am Knochen befestigt)
    const kern = new MeshT(new SphereGeometry(0.045, 18, 18), new MeshBasicMaterial({color: new Color(KORALLE), toneMapped: false}));
    kern.position.set(0, 0.02, 0.09);
    const licht = new PointLight(new Color(KORALLE), 0.8, 0.8);
    licht.position.set(0, 0.02, 0.2);
    kn.spine_03?.add(kern);
    kn.spine_03?.add(licht);
    return {szene: sz, mixer: mx, aktionen: akt, knochen: kn, haut: h as SkinnedMesh | undefined, kernLicht: licht};
  }, [body, anim, bahnen, bahnFarbe]);

  // Aktuellen und vorigen Schritt finden (Überblendung 10 Frames)
  let i = 0;
  for (let k = 0; k < schritte.length; k++) if (f >= schritte[k].ab) i = k;
  const jetzt = schritte[i];
  const vorher = schritte[Math.max(0, i - 1)];
  const u = Math.min(1, (f - jetzt.ab) / 10);
  const clipJ = jetzt.clip ?? 'Idle_Talking_Loop';
  const clipV = vorher.clip ?? 'Idle_Talking_Loop';
  for (const [name, a] of Object.entries(aktionen)) {
    let w = 0;
    if (name === clipJ) w += clipJ === clipV ? 1 : u;
    if (name === clipV && clipJ !== clipV) w += 1 - u;
    a.setEffectiveWeight(w);
    a.time = (f / fps) % a.getClip().duration;
  }
  mixer.update(0);

  // Posen obendrauf
  const misch = (p?: GlasPose) => (p && p !== 'keine' ? POSEN[p] : {});
  const pJ = misch(jetzt.pose);
  const pV = misch(vorher.pose);
  const ein = u * u * (3 - 2 * u);
  const namen = new Set([...Object.keys(pJ), ...Object.keys(pV)]);
  namen.forEach((n) => {
    const b = knochen[n];
    if (!b) return;
    const a = pV[n] ?? [0, 0, 0];
    const z = pJ[n] ?? [0, 0, 0];
    b.rotation.x += a[0] + (z[0] - a[0]) * ein;
    b.rotation.y += a[1] + (z[1] - a[1]) * ein;
    b.rotation.z += a[2] + (z[2] - a[2]) * ein;
  });

  if (haut) {
    const mat = haut.material as MeshPhysicalMaterial;
    mat.emissiveIntensity = glut * (0.8 + 0.35 * Math.sin(f / 9));
  }
  kernLicht.intensity = 0.6 + 0.3 * Math.sin(f / 6);

  return <primitive object={szene} />;
};

const Kamera: React.FC<{y: number; z: number; ziel: number}> = ({y, z, ziel}) => {
  const {camera} = useThree();
  camera.position.set(0.35, y, z);
  camera.lookAt(0, ziel, 0);
  camera.updateProjectionMatrix();
  return null;
};

/** Glas-Mensch als Moderator unten im Bild (eigene transparente Bühne). Brustbild: oberer Körper. */
export const GlasModerator: React.FC<{schritte: GlasSchritt[]; koerper?: keyof typeof KOERPER; breite?: number; hoehe?: number; unten?: number; rechts?: number; glut?: number; ganz?: boolean}> = ({schritte, koerper = 'mann', breite = 520, hoehe = 640, unten = 420, rechts = 10, glut = 1, ganz = false}) => {
  const f = useCurrentFrame();
  const handle = useSzeneLaden();
  return (
    <div style={{position: 'absolute', right: rechts, bottom: unten, width: breite, height: hoehe, WebkitMaskImage: 'linear-gradient(180deg, #000 72%, transparent 98%)', maskImage: 'linear-gradient(180deg, #000 72%, transparent 98%)'}}>
      <ThreeCanvas width={breite} height={hoehe} gl={{alpha: true}} camera={{position: [0.35, 1.4, 3], fov: 26}} style={{background: 'transparent'}}>
        <Kamera y={ganz ? 1.1 : 1.45} z={ganz ? 5.2 : 2.6} ziel={ganz ? 0.95 : 1.3} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[2, 3, 3]} intensity={1.6} />
        <directionalLight position={[-3, 2, -2]} intensity={2.5} color={CYAN} />
        <directionalLight position={[3, 1, -3]} intensity={1.5} color={GOLD} />
        <Studiolicht staerke={0.6} />
        <group rotation={[0, -0.35, 0]}>
          <GlasMensch f={f} schritte={schritte} koerper={koerper} glut={glut} />
        </group>
        <SzeneBereit handle={handle} />
      </ThreeCanvas>
    </div>
  );
};
