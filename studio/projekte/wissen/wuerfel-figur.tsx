import React from 'react';
import {RoundedBox} from '@react-three/drei';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Studiolicht} from '../../kit/Kino3D';
import {clamp} from './bausteine';

/**
 * Kanal-Figur „Würfel“ in Code-3D (Arman 2026-11-29: keine KI-Standbilder).
 * Navy-Würfel mit Display-Gesicht (Cyan-Augen, Korall-Mund), drei Korall-Augen oben, Graphit-Arme und -Beine.
 * Posen: neutral, zeigen, schulter, ueberrascht, daumen, denken, karte. Wechsel mit Feder, leichtes Wippen.
 */

export type WuerfelPose = 'neutral' | 'zeigen' | 'schulter' | 'ueberrascht' | 'daumen' | 'denken' | 'karte';
export type WuerfelPosen = Array<{ab: number; pose: WuerfelPose}>;

type Glieder = {
  lArm: [number, number, number]; // Rotation x,y,z Schulter links
  rArm: [number, number, number];
  augeB: number; // Augenbreite
  augeH: number; // Augenhöhe
  augeBogen: number; // 0 = Rechteck, 1 = fröhlicher Bogen
  mund: number; // -1 traurig/flach … 1 Lächeln, 2 = „o“
  kopf: [number, number]; // Neigung x, Drehung y
  karte: number; // Karte in der Hand 0/1
};

const POSE: Record<WuerfelPose, Glieder> = {
  neutral: {lArm: [0, 0, -0.15], rArm: [0, 0, 0.15], augeB: 0.13, augeH: 0.2, augeBogen: 0, mund: 1, kopf: [0, 0], karte: 0},
  zeigen: {lArm: [0, 0, -0.15], rArm: [0, 0, 2.5], augeB: 0.13, augeH: 0.2, augeBogen: 0, mund: 1, kopf: [0.05, 0.25], karte: 0},
  schulter: {lArm: [0, 0, -1.25], rArm: [0, 0, 1.25], augeB: 0.13, augeH: 0.12, augeBogen: 0, mund: 0, kopf: [0, 0], karte: 0},
  ueberrascht: {lArm: [-0.4, 0, -2.3], rArm: [-0.4, 0, 2.3], augeB: 0.2, augeH: 0.2, augeBogen: 0, mund: 2, kopf: [-0.12, 0], karte: 0},
  daumen: {lArm: [0, 0, -0.15], rArm: [-1.3, 0, 0.5], augeB: 0.14, augeH: 0.1, augeBogen: 1, mund: 1, kopf: [0, -0.15], karte: 0},
  denken: {lArm: [0, 0, -0.15], rArm: [-0.6, 0, 2.2], augeB: 0.13, augeH: 0.08, augeBogen: 1, mund: 0, kopf: [0.1, -0.3], karte: 0},
  karte: {lArm: [0, 0, -0.15], rArm: [-0.9, 0, 0.75], augeB: 0.13, augeH: 0.2, augeBogen: 0, mund: 1, kopf: [0.05, 0.2], karte: 1},
};

const mischen = (a: Glieder, b: Glieder, t: number): Glieder => {
  const m = (x: number, y: number) => x + (y - x) * t;
  const v = (x: [number, number, number], y: [number, number, number]): [number, number, number] => [m(x[0], y[0]), m(x[1], y[1]), m(x[2], y[2])];
  return {lArm: v(a.lArm, b.lArm), rArm: v(a.rArm, b.rArm), augeB: m(a.augeB, b.augeB), augeH: m(a.augeH, b.augeH), augeBogen: m(a.augeBogen, b.augeBogen), mund: m(a.mund, b.mund), kopf: [m(a.kopf[0], b.kopf[0]), m(a.kopf[1], b.kopf[1])], karte: m(a.karte, b.karte)};
};

const NAVY = '#28324E';
const GRAPHIT = '#4A4F5A';
const CYAN = '#5FE1F5';
const KORALLE = '#FF6B4A';

const Arm: React.FC<{seite: 1 | -1; rot: [number, number, number]}> = ({seite, rot}) => (
  <group position={[0.56 * seite, 0.0, 0.0]} rotation={rot}>
    <mesh position={[0, -0.26, 0]}>
      <capsuleGeometry args={[0.1, 0.34, 6, 12]} />
      <meshPhysicalMaterial color={GRAPHIT} roughness={0.55} clearcoat={0.3} />
    </mesh>
    <mesh position={[0, -0.54, 0]}>
      <sphereGeometry args={[0.13, 16, 16]} />
      <meshPhysicalMaterial color={GRAPHIT} roughness={0.55} clearcoat={0.3} />
    </mesh>
  </group>
);

/** Würfel als three.js-Gruppe (Höhe ≈ 1,9 Einheiten inkl. Beine, Mitte des Körpers bei y = 0). */
export const Wuerfel3D: React.FC<{g: Glieder; f: number}> = ({g, f}) => {
  const bogen = g.augeBogen;
  return (
    <group rotation={[g.kopf[0], g.kopf[1] + Math.sin(f / 40) * 0.08, 0]}>
      {/* Körper */}
      <RoundedBox args={[1.1, 1.1, 1.1]} radius={0.2} smoothness={4}>
        <meshPhysicalMaterial color={NAVY} roughness={0.5} clearcoat={0.6} clearcoatRoughness={0.3} />
      </RoundedBox>
      {/* Display */}
      <RoundedBox args={[0.82, 0.7, 0.04]} radius={0.08} smoothness={3} position={[0, -0.02, 0.56]}>
        <meshPhysicalMaterial color="#05070D" roughness={0.12} clearcoat={1} />
      </RoundedBox>
      {/* Augen */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.17 * s, 0.07, 0.585]}>
          {bogen < 0.5 ? (
            <RoundedBox args={[g.augeB, g.augeH, 0.01]} radius={Math.min(g.augeB, g.augeH) * 0.45} smoothness={3}>
              <meshBasicMaterial color={CYAN} toneMapped={false} />
            </RoundedBox>
          ) : (
            <mesh rotation={[0, 0, 0]} position={[0, -0.02, 0]}>
              <torusGeometry args={[0.07, 0.018, 8, 24, Math.PI]} />
              <meshBasicMaterial color={CYAN} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      {/* Mund */}
      <group position={[0, -0.16, 0.585]}>
        {g.mund > 1.5 ? (
          <mesh>
            <torusGeometry args={[0.045, 0.016, 8, 24]} />
            <meshBasicMaterial color={KORALLE} toneMapped={false} />
          </mesh>
        ) : g.mund > 0.5 ? (
          <mesh rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.07, 0.015, 8, 24, Math.PI]} />
            <meshBasicMaterial color={KORALLE} toneMapped={false} />
          </mesh>
        ) : (
          <mesh>
            <boxGeometry args={[0.1, 0.022, 0.01]} />
            <meshBasicMaterial color={KORALLE} toneMapped={false} />
          </mesh>
        )}
      </group>
      {/* Augen oben (Würfelpunkte) */}
      {[-0.25, 0, 0.25].map((d, i) => (
        <mesh key={i} position={[d, 0.556, -d]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.07, 24]} />
          <meshStandardMaterial color={KORALLE} emissive={KORALLE} emissiveIntensity={0.4} />
        </mesh>
      ))}
      <Arm seite={-1} rot={g.lArm} />
      <Arm seite={1} rot={g.rArm} />
      {/* Beine */}
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, -0.72, 0.02]}>
          <capsuleGeometry args={[0.12, 0.2, 6, 12]} />
          <meshPhysicalMaterial color={GRAPHIT} roughness={0.55} clearcoat={0.3} />
        </mesh>
      ))}
      {/* Karte in der Hand */}
      {g.karte > 0.05 ? (
        <group position={[0.95, -0.05, 0.55]} rotation={[0.15, -0.55, -0.25]} scale={g.karte}>
          <mesh>
            <boxGeometry args={[0.9, 0.57, 0.025]} />
            <meshPhysicalMaterial color="#2A3346" roughness={0.35} clearcoat={1} emissive="#5FE1F5" emissiveIntensity={0.06} />
          </mesh>
          <mesh position={[0, 0, -0.001]}>
            <boxGeometry args={[0.93, 0.6, 0.02]} />
            <meshBasicMaterial color="#8FA6C9" />
          </mesh>
          <mesh position={[-0.24, 0.06, 0.014]}>
            <boxGeometry args={[0.2, 0.15, 0.006]} />
            <meshStandardMaterial color="#E2B65C" metalness={1} roughness={0.2} emissive="#F2C26B" emissiveIntensity={0.25} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

const Kamera: React.FC = () => {
  const {camera} = useThree();
  camera.position.set(0.4, 0.5, 5.2);
  camera.lookAt(0, -0.15, 0);
  camera.updateProjectionMatrix();
  return null;
};

/** Würfel als eigene kleine Bühne (transparent) unten im Bild – wie ein Moderator. */
export const WuerfelFigur: React.FC<{posen: WuerfelPosen; breite?: number; hoehe?: number; unten?: number; rechts?: number; aus?: Array<[number, number]>}> = ({posen, breite = 360, hoehe = 400, unten = 440, rechts = 70, aus = []}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  let i = 0;
  for (let k = 0; k < posen.length; k++) if (f >= posen[k].ab) i = k;
  const vorher = POSE[i > 0 ? posen[i - 1].pose : posen[0].pose];
  const jetzt = POSE[posen[i].pose];
  const t = spring({frame: f - posen[i].ab, fps, config: {damping: 12, stiffness: 170, mass: 0.7}});
  const g = mischen(vorher, jetzt, Math.min(1.08, t));
  const weg = aus.find(([a, b]) => f >= a - 8 && f <= b + 8);
  const sicht = weg ? Math.min(interpolate(f, [weg[0] - 8, weg[0]], [1, 0], clamp), interpolate(f, [weg[1], weg[1] + 8], [0, 1], clamp)) : 1;
  const sprung = f - posen[i].ab < 10 ? Math.sin(((f - posen[i].ab) / 10) * Math.PI) * 0.08 : 0;
  return (
    <div style={{position: 'absolute', right: rechts, bottom: unten, width: breite, height: hoehe, opacity: sicht, transform: `translateY(${(1 - sicht) * 80}px)`}}>
      <div style={{position: 'absolute', left: '18%', right: '18%', bottom: 18, height: 34, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,0,0,0.75), rgba(0,0,0,0))'}} />
      <ThreeCanvas width={breite} height={hoehe} gl={{alpha: true}} camera={{position: [0.4, 0.5, 5.2], fov: 30}} style={{background: 'transparent'}}>
        <Kamera />
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} />
        <directionalLight position={[-4, 1, -2]} intensity={1.4} color={CYAN} />
        <Studiolicht staerke={0.7} />
        <group position={[0, -0.1 + Math.sin(f / 9) * 0.03 + sprung, 0]}>
          <Wuerfel3D g={g} f={f} />
        </group>
      </ThreeCanvas>
    </div>
  );
};
