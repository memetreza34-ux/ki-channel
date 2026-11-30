import React, {useMemo} from 'react';
import type {Caption} from '@remotion/captions';
import {RoundedBox} from '@react-three/drei';
import {AbsoluteFill, Audio, interpolate, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import {Studiolicht} from '../../kit/Kino3D';
import type {Project} from '../types';
import {AKZENT, HELL, clamp} from './bausteine';
import {CYAN_B, GOLD, MessWert, Stempel, UntertitelOben} from './makro';
import {Buehne3D} from './welten';
import type {Kamera3D} from './welten';
import {wortHelfer} from './takt';
import untertitelJson from '../kontaktlos/untertitel.json';

/**
 * Kontaktlos bezahlen – Rezept B „Makro-Objekt“ komplett in Code-3D (Arman 2026-11-29: keine KI-Standbilder).
 * Eine Studio-Welt: Kartenleser in der Mitte, Karte (Röntgen-Ansicht mit Kupferspule), Chip-Inneres, Serverhalle,
 * Abgreifgerät, Würfel und Tastenfeld. Kamera fährt dauernd. Würfel-Figur als Moderator unten.
 */

const WZ = untertitelJson as Caption[];
const {bei, ende: ENDE} = wortHelfer(WZ, 15);

const T = {
  akku: bei('akku'),
  trotzdem: bei('trotzdem'),
  geheim: bei('geheimcode'),
  woher: bei('woher'),
  leser: bei('kartenleser'),
  dreizehn: bei('13'),
  inDeiner: bei('deiner', 1),
  laeuft: bei('läuft'),
  haeltst: bei('hältst', 1),
  fliesst: bei('fließt'),
  genug: bei('genug'),
  starten: bei('starten'),
  deshalb: bei('deshalb'),
  zentimeter: bei('zentimetern'),
  jetzt: bei('jetzt'),
  betrag: bei('betrag'),
  zaehler: bei('zähler', 1),
  zufall: bei('zufallszahl', 1),
  code: bei('code', 1),
  dafuer: bei('dafür'),
  bank: bei('bank', 2),
  trick: bei('trick'),
  faengt: bei('fängt'),
  nichts: bei('nichts'),
  gesehen: bei('gesehen'),
  wuerfelt: bei('würfelt'),
  darum: bei('darum'),
  euro: bei('euro'),
  zaehlt: bei('zählt'),
  pin2: bei('pin', 2),
  also: bei('also'),
  computer: bei('computer'),
  lebt: bei('lebt'),
  haeltst2: bei('hältst', 2),
  karte4: bei('karte', 5), // 1. Treffer ist „Kartenleser“
  kennen: bei('kennen'),
  neue: bei('neue'),
};

const sm = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / Math.max(1, b - a)));
  return t * t * (3 - 2 * t);
};
const zufall = (i: number, n: number) => {
  const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ───────────── Orte in der Welt ───────────── */

const PAD: [number, number, number] = [0, 0.56, -0.9]; // Kontaktlos-Fläche des Lesers
const CHIPWELT: [number, number, number] = [40, 0, 0];
const SERVER: [number, number, number] = [-40, 0, 0];

/* ───────────── Kamera-Stationen (Perspektive) ───────────── */

type Station = {f: number; k: Kamera3D; d?: number; a?: number};
const glatt = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const fahre = (st: Station[], f: number): Kamera3D => {
  let k = st[0].k;
  let a = st[0].a ?? 2.3;
  for (let i = 1; i < st.length; i++) {
    const s = st[i];
    if (f < s.f) break;
    const u = glatt(Math.min(1, (f - s.f) / (s.d ?? 22)));
    k = {
      pos: k.pos.map((v, j) => v + (s.k.pos[j] - v) * u) as [number, number, number],
      ziel: k.ziel.map((v, j) => v + (s.k.ziel[j] - v) * u) as [number, number, number],
      fov: (k.fov ?? 35) + ((s.k.fov ?? 35) - (k.fov ?? 35)) * u,
    };
    a = a + ((s.a ?? 2.3) - a) * u;
  }
  // Abstand skalieren: Hochformat hat seitlich nur ~18° Bildwinkel
  return {...k, pos: [k.ziel[0] + (k.pos[0] - k.ziel[0]) * a, k.ziel[1] + (k.pos[1] - k.ziel[1]) * a, k.ziel[2] + (k.pos[2] - k.ziel[2]) * a]};
};
const add = (a: [number, number, number], b: [number, number, number]): [number, number, number] => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ───────────── Zustände der Karte ───────────── */

const karteZustand = (f: number) => {
  // Höhe über dem Leser-Pad, Röntgen 0..1, Drehung
  let y = 1.7;
  if (f >= T.trotzdem - 6) y = 1.7 + (0.42 - 1.7) * sm(T.trotzdem - 6, T.trotzdem + 24, f);
  if (f >= T.woher) y = 0.42 + (1.9 - 0.42) * sm(T.woher, T.woher + 20, f);
  if (f >= T.haeltst - 4) y = 1.9 + (0.42 - 1.9) * sm(T.haeltst - 4, T.haeltst + 22, f);
  if (f >= T.deshalb) y = 0.42 + (2.4 - 0.42) * sm(T.deshalb, T.zentimeter + 10, f);
  if (f >= T.jetzt) y = 0.42;
  if (f >= T.also - 12) y = 1.5;
  if (f >= T.lebt - 6) y = 1.5 + 1.4 * sm(T.lebt - 6, ENDE, f);
  const roentgen = f < T.trotzdem ? 0.75 : f < T.inDeiner - 6 ? 1 - sm(T.trotzdem, T.trotzdem + 16, f) : f < T.jetzt ? sm(T.inDeiner - 6, T.inDeiner + 6, f) : f >= T.also - 12 ? 0.75 : 0.0;
  const dreh = f < T.trotzdem ? f * 0.01 : f >= T.also - 12 ? (f - T.also) * 0.012 : 0;
  // Strom in der Spule: an, solange die Karte nah am Feld ist
  const feldAn = (f >= T.leser - 6 && f < T.jetzt + 6) || (f >= T.trick - 6 && f < T.gesehen) || (f >= T.also - 12 && f < T.lebt + 10);
  const strom = feldAn ? Math.max(0, 1 - (y - 0.42) / 0.9) : 0;
  return {y, roentgen, dreh, strom, feldAn};
};

/* ───────────── 3D-Bausteine ───────────── */

const Leser: React.FC<{f: number; tasteAn?: number}> = ({f, tasteAn = -1}) => (
  <group>
    <RoundedBox args={[3.0, 0.55, 4.4]} radius={0.18} smoothness={4} position={[0, 0.27, 0]}>
      <meshPhysicalMaterial color="#15171C" roughness={0.38} metalness={0.25} clearcoat={1} clearcoatRoughness={0.25} />
    </RoundedBox>
    {/* Glasfläche hinten (Kontaktlos) */}
    <RoundedBox args={[2.5, 0.04, 2.0]} radius={0.06} smoothness={3} position={[PAD[0], 0.56, PAD[2]]}>
      <meshPhysicalMaterial color="#0A1820" roughness={0.08} clearcoat={1} emissive={CYAN_B} emissiveIntensity={0.12 + 0.06 * Math.sin(f / 8)} />
    </RoundedBox>
    {/* Tastenfeld vorn, Tasten ohne Beschriftung */}
    {Array.from({length: 12}, (_, i) => {
      const x = ((i % 3) - 1) * 0.7;
      const z = 0.55 + Math.floor(i / 3) * 0.42;
      const an = i === tasteAn;
      return (
        <RoundedBox key={i} args={[0.56, 0.08, 0.32]} radius={0.04} smoothness={2} position={[x, 0.58, z]}>
          <meshPhysicalMaterial color={an ? AKZENT : '#22252C'} roughness={0.4} clearcoat={0.8} emissive={an ? AKZENT : '#000000'} emissiveIntensity={an ? 1.4 : 0} />
        </RoundedBox>
      );
    })}
  </group>
);

/** Magnetfeld: Ringe, die vom Pad nach oben wandern und schwächer werden. */
const Feld: React.FC<{f: number; staerke: number}> = ({f, staerke}) => {
  if (staerke <= 0.01) return null;
  return (
    <group position={PAD}>
      {Array.from({length: 7}, (_, k) => {
        const phase = ((f / 26 + k / 7) % 1 + 1) % 1;
        const h = 0.06 + phase * 1.6;
        const r = 1.25 * (1 - phase * 0.55);
        return (
          <mesh key={k} position={[0, h, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r, 0.018, 8, 96]} />
            <meshBasicMaterial color={CYAN_B} transparent opacity={(1 - phase) * 0.85 * staerke} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Bankkarte (85,6 × 54 mm im Maßstab), optional durchsichtig mit Kupferspule; Strom läuft als Lichtpuls durch die Spule. */
const Karte: React.FC<{f: number; roentgen: number; strom: number; puls?: number; chipGlut?: number}> = ({f, roentgen, strom, puls = -1, chipGlut = 0}) => {
  const W = 3.4;
  const D = 2.14;
  const schleifen = 3;
  const segs = 56;
  return (
    <group>
      <RoundedBox args={[W, 0.035, D]} radius={0.012} smoothness={2}>
        <meshPhysicalMaterial color="#101217" roughness={0.6} clearcoat={0.35} clearcoatRoughness={0.4} transparent opacity={1 - roentgen * 0.55} depthWrite={roentgen < 0.5} envMapIntensity={0.5} />
      </RoundedBox>
      {/* Chip: Kontaktfeld aus 6 Gold-Pads */}
      <group position={[-0.95, 0.019, -0.1]}>
        <mesh>
          <boxGeometry args={[0.5, 0.006, 0.4]} />
          <meshStandardMaterial color="#3A2E18" metalness={0.6} roughness={0.5} />
        </mesh>
        {Array.from({length: 6}, (_, i) => {
          const px = (i % 2 === 0 ? -1 : 1) * 0.115;
          const pz = (Math.floor(i / 2) - 1) * 0.125;
          return (
            <mesh key={i} position={[px, 0.005, pz]}>
              <boxGeometry args={[0.215, 0.006, 0.11]} />
              <meshPhysicalMaterial color="#D9AE55" metalness={1} roughness={0.18} clearcoat={0.4} emissive={GOLD} emissiveIntensity={chipGlut * 0.55} />
            </mesh>
          );
        })}
      </group>
      {/* Kupferspule (sichtbar in der Röntgen-Ansicht) */}
      {roentgen > 0.02
        ? Array.from({length: schleifen}, (_, s) => {
            const ix = W / 2 - 0.16 - s * 0.07;
            const iz = D / 2 - 0.16 - s * 0.07;
            const umfang = 4 * (ix + iz);
            return Array.from({length: segs}, (_, j) => {
              const u = (j / segs) * umfang;
              let x = 0;
              let z = 0;
              let rot = 0;
              if (u < 2 * ix) {
                x = -ix + u;
                z = -iz;
              } else if (u < 2 * ix + 2 * iz) {
                x = ix;
                z = -iz + (u - 2 * ix);
                rot = Math.PI / 2;
              } else if (u < 4 * ix + 2 * iz) {
                x = ix - (u - 2 * ix - 2 * iz);
                z = iz;
              } else {
                x = -ix;
                z = iz - (u - 4 * ix - 2 * iz);
                rot = Math.PI / 2;
              }
              const len = umfang / segs;
              const p = j / segs;
              const pulsNah = puls >= 0 ? Math.max(0, 1 - Math.abs(((p - puls + 1.5) % 1) - 0.5) * 7) : 0;
              const glut = Math.min(4, strom * (0.6 + 0.4 * Math.sin(f / 3 + j * 0.5)) + pulsNah * 4);
              return (
                <mesh key={`${s}-${j}`} position={[x, 0.0, z]} rotation={[0, rot, 0]}>
                  <boxGeometry args={[len * 1.02, 0.018, 0.022]} />
                  <meshStandardMaterial color="#C46A2A" metalness={0.9} roughness={0.3} emissive={GOLD} emissiveIntensity={glut} transparent opacity={roentgen} toneMapped={glut < 0.3} />
                </mesh>
              );
            });
          })
        : null}
    </group>
  );
};

/** Chip-Inneres: Raster aus Schaltzellen, das von außen nach innen aufleuchtet; Lichtbahnen laufen zur Mitte. */
const ChipInneres: React.FC<{f: number; ab: number}> = ({f, ab}) => {
  const n = 18;
  const zellen = useMemo(() => Array.from({length: n * n}, (_, i) => ({x: (i % n) - n / 2 + 0.5, z: Math.floor(i / n) - n / 2 + 0.5, h: 0.08 + zufall(i, 3) * 0.3})), []);
  const t = Math.max(0, f - ab);
  return (
    <group position={CHIPWELT}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[n + 4, n + 4]} />
        <meshPhysicalMaterial color="#0B0F18" roughness={0.3} metalness={0.6} />
      </mesh>
      {zellen.map((c, i) => {
        const r = Math.hypot(c.x, c.z);
        const an = Math.max(0, Math.min(1, (t * 0.22 - (n / 2 - r)) / 2));
        return (
          <mesh key={i} position={[c.x * 0.5, c.h / 2, c.z * 0.5]}>
            <boxGeometry args={[0.38, c.h, 0.38]} />
            <meshStandardMaterial color="#141925" metalness={0.8} roughness={0.3} emissive={i % 7 === 0 ? CYAN_B : GOLD} emissiveIntensity={an * (0.08 + 0.25 * zufall(i, 9))} />
          </mesh>
        );
      })}
      {/* Lichtbahnen zur Mitte */}
      {Array.from({length: 16}, (_, k) => {
        const w = (k / 16) * Math.PI * 2;
        const p = (((t / 18 + zufall(k, 4)) % 1) + 1) % 1;
        const r = 5 * (1 - p);
        return (
          <mesh key={k} position={[Math.cos(w) * r, 0.5, Math.sin(w) * r]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshBasicMaterial color={k % 2 ? GOLD : CYAN_B} toneMapped={false} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.25 + 0.08 * Math.sin(t / 3), 20, 20]} />
        <meshBasicMaterial color="#FFF4D6" toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Serverhalle der Bank: zwei Reihen Schränke, ein Lichtstrahl kommt an; `alarm` färbt den Zielschrank Koralle. */
const Serverhalle: React.FC<{f: number; strahlAb: number; alarm: number}> = ({f, strahlAb, alarm}) => {
  const ziel = 3;
  const s = Math.max(0, Math.min(1, (f - strahlAb) / 26));
  return (
    <group position={SERVER}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshPhysicalMaterial color="#0A0D14" roughness={0.25} metalness={0.5} clearcoat={1} />
      </mesh>
      {[-1.6, 1.6].map((x) =>
        Array.from({length: 7}, (_, i) => {
          const istZiel = x > 0 && i === ziel;
          const farbe = istZiel && alarm > 0 ? AKZENT : GOLD;
          return (
            <group key={`${x}-${i}`} position={[x, 1.4, -i * 1.3]}>
              <RoundedBox args={[1.0, 2.8, 1.1]} radius={0.05} smoothness={2}>
                <meshPhysicalMaterial color="#12151C" roughness={0.35} metalness={0.4} clearcoat={0.6} />
              </RoundedBox>
              {Array.from({length: 7}, (_, j) => (
                <mesh key={j} position={[x > 0 ? -0.51 : 0.51, -1.1 + j * 0.36, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <planeGeometry args={[0.8, 0.05]} />
                  <meshBasicMaterial color={farbe} toneMapped={false} transparent opacity={istZiel ? 0.6 + 0.4 * Math.max(s, alarm) : 0.35 + 0.25 * Math.sin(f / 7 + i + j)} />
                </mesh>
              ))}
            </group>
          );
        }),
      )}
      {/* Lichtstrahl vom Vordergrund zum Zielschrank */}
      {f >= strahlAb ? (
        <mesh position={[0.55, 1.4, 4 - s * (4 + ziel * 1.3) / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, s * (4 + ziel * 1.3), 8]} />
          <meshBasicMaterial color={CYAN_B} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
};

/** Abgreifgerät neben der Karte; Code-Funken fliegen hin und zerfallen grau. */
const Abgreifer: React.FC<{f: number; ab: number; tot: number}> = ({f, ab, tot}) => {
  const t = Math.max(0, f - ab);
  const geraet: [number, number, number] = [2.6, 1.0, -0.9];
  return (
    <group>
      <group position={geraet} rotation={[0, -0.4, 0.15]}>
        <RoundedBox args={[0.9, 0.22, 0.6]} radius={0.06} smoothness={2}>
          <meshPhysicalMaterial color="#0C0D10" roughness={0.5} clearcoat={0.5} />
        </RoundedBox>
        <mesh position={[0.3, 0.12, 0.15]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshBasicMaterial color={AKZENT} toneMapped={false} />
        </mesh>
      </group>
      {Array.from({length: 24}, (_, k) => {
        const p = (((t / 30 + zufall(k, 5)) % 1) + 1) % 1;
        const start: [number, number, number] = [0.6, 0.5 + zufall(k, 6) * 0.2, PAD[2] + (zufall(k, 7) - 0.5) * 1.2];
        const x = start[0] + (geraet[0] - start[0]) * p;
        const y = start[1] + (geraet[1] - start[1]) * p - (tot > 0 ? p * p * 0.9 * tot : 0);
        const z = start[2] + (geraet[2] - start[2]) * p;
        const farbe = tot > 0 && p > 0.45 ? '#6E7480' : GOLD;
        return (
          <mesh key={k} position={[x, y, z]}>
            <boxGeometry args={[0.06, 0.06, 0.06]} />
            <meshBasicMaterial color={farbe} toneMapped={farbe !== GOLD} transparent opacity={1 - p * 0.6} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Würfel der Kasse: wirbelt über dem Leser (Zufallszahl). */
const KassenWuerfel: React.FC<{f: number; ab: number}> = ({f, ab}) => {
  const t = Math.max(0, f - ab);
  const hoch = 1.6 + Math.sin(Math.min(1, t / 40) * Math.PI) * 0.8;
  const pips: Array<[number, number, number]> = [
    [0, 0.51, 0],
    [0.51, 0.2, 0.2],
    [0.51, -0.2, -0.2],
    [0.2, 0.2, 0.51],
    [-0.2, -0.2, 0.51],
    [0, 0, 0.51],
  ];
  return (
    <group position={[PAD[0], PAD[1] + hoch, PAD[2]]} rotation={[t * 0.21, t * 0.17, t * 0.12]}>
      <RoundedBox args={[1, 1, 1]} radius={0.16} smoothness={4}>
        <meshPhysicalMaterial color="#1E2A44" roughness={0.25} clearcoat={1} emissive={CYAN_B} emissiveIntensity={0.08} />
      </RoundedBox>
      {pips.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.08, 14, 14]} />
          <meshBasicMaterial color={AKZENT} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** Goldener Schlüssel; ab `teilen` zwei Hälften: eine zur Karte (links), eine zur Bank (rechts). */
const Schluessel: React.FC<{f: number; ab: number; teilen: number}> = ({f, ab, teilen}) => {
  if (f < ab) return null;
  const rein = sm(ab, ab + 12, f);
  const t = sm(teilen, teilen + 16, f);
  const teil = (seite: number) => (
    <group position={[seite * t * 0.55, seite * t * 0.1, 0]} rotation={[0, Math.sin(f / 18) * 0.35 + seite * t * 0.25, seite * t * 0.15]}>
      <mesh position={[-0.45, 0, 0]}>
        <torusGeometry args={[0.22, 0.06, 16, 40]} />
        <meshStandardMaterial color="#E2B65C" metalness={1} roughness={0.2} emissive={GOLD} emissiveIntensity={0.35 + 0.5 * t} />
      </mesh>
      <mesh position={[0.12, 0, 0]}>
        <boxGeometry args={[0.9, 0.08, 0.08]} />
        <meshStandardMaterial color="#E2B65C" metalness={1} roughness={0.2} emissive={GOLD} emissiveIntensity={0.35 + 0.5 * t} />
      </mesh>
      {[0.32, 0.46].map((x) => (
        <mesh key={x} position={[x, -0.1, 0]}>
          <boxGeometry args={[0.08, 0.14, 0.08]} />
          <meshStandardMaterial color="#E2B65C" metalness={1} roughness={0.2} emissive={GOLD} emissiveIntensity={0.35 + 0.5 * t} />
        </mesh>
      ))}
    </group>
  );
  return (
    <group position={add(SERVER, [0.45, 1.5, 0.6])} scale={rein * 0.75}>
      {teil(-1)}
      {t > 0.05 ? teil(1) : null}
    </group>
  );
};

/* ───────────── Overlays (2D) ───────────── */

const CODE = '7F·3A·C9·E1';
const CodeZeile: React.FC<{ab: number; bis: number; wertlos?: number; y?: number; label: string}> = ({ab, bis, wertlos, y = 1000, label}) => {
  const f = useCurrentFrame();
  if (f < ab || f > bis + 8) return null;
  const rein = interpolate(f, [ab, ab + 6], [0, 1], clamp) * interpolate(f, [bis, bis + 8], [1, 0], clamp);
  const fest = Math.floor((f - ab) / 2);
  const zeichen = CODE.split('')
    .map((c, i) => (c === '·' || i < fest ? c : '0123456789ABCDEF'[(f * 7 + i * 13) % 16]))
    .join('');
  const tot = wertlos !== undefined && f >= wertlos;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', opacity: rein}}>
      <div style={{display: 'inline-block', padding: '16px 34px', borderRadius: 16, background: 'rgba(5,7,13,0.72)', border: `3px solid ${tot ? AKZENT : GOLD}`, fontFamily: 'JetBrains Mono, monospace', fontWeight: 800, fontSize: 84, letterSpacing: '0.06em', color: tot ? '#8A93A8' : GOLD, textDecoration: tot ? `line-through ${AKZENT} 8px` : 'none', boxShadow: `0 0 40px ${tot ? AKZENT : GOLD}44`}}>{zeichen}</div>
      <div style={{marginTop: 14, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 30, letterSpacing: '0.14em', color: tot ? AKZENT : HELL}}>{tot ? 'WERTLOS' : label}</div>
    </div>
  );
};

const Zutaten: React.FC = () => {
  const f = useCurrentFrame();
  if (f < T.betrag - 4 || f > T.code + 2) return null;
  const zeilen: Array<[number, string, string]> = [
    [T.betrag, 'BETRAG', '4,50 €'],
    [T.zaehler, 'ZÄHLER', '#127'],
    [T.zufall, 'ZUFALLSZAHL', '83 51 06 92'],
  ];
  const raus = interpolate(f, [T.code - 4, T.code + 3], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 110, right: 110, top: 470, opacity: raus}}>
      {zeilen.map(([ab, l, w]) => {
        const s = interpolate(f, [ab - 4, ab + 6], [0, 1], clamp);
        return (
          <div key={l} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '14px 26px', marginBottom: 12, borderRadius: 12, background: 'rgba(5,7,13,0.8)', borderLeft: `6px solid ${GOLD}`, opacity: s, transform: `translateX(${(1 - s) * -40}px)`}}>
            <span style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 30, letterSpacing: '0.12em', color: '#AEB6C8'}}>{l}</span>
            <span style={{fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: 52, color: HELL}}>{w}</span>
          </div>
        );
      })}
      <div style={{display: 'inline-block', float: 'right', padding: '6px 14px', borderRadius: 8, background: 'rgba(5,7,13,0.85)', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 30, letterSpacing: '0.12em', color: '#C9D0DE'}}>BEISPIELWERTE</div>
    </div>
  );
};

/** Alte Zufallszahl durchgestrichen, neue rollt ein. */
const ZufallNeu: React.FC<{ab: number; bis: number}> = ({ab, bis}) => {
  const f = useCurrentFrame();
  if (f < ab || f > bis + 8) return null;
  const rein = interpolate(f, [ab, ab + 6], [0, 1], clamp) * interpolate(f, [bis, bis + 8], [1, 0], clamp);
  const neu = '19 74 38 05';
  const fest = Math.floor((f - ab - 4) / 2);
  const z = neu.split('').map((c, i) => (c === ' ' || i < fest ? c : '0123456789'[(f * 7 + i * 3) % 10])).join('');
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 500, textAlign: 'center', opacity: rein, fontFamily: 'JetBrains Mono, monospace'}}>
      <div style={{fontSize: 44, fontWeight: 700, color: '#8A93A8', textDecoration: `line-through ${AKZENT} 5px`}}>83 51 06 92</div>
      <div style={{marginTop: 10, display: 'inline-block', padding: '12px 30px', borderRadius: 14, background: 'rgba(5,7,13,0.78)', border: `3px solid ${CYAN_B}`, fontSize: 80, fontWeight: 800, color: CYAN_B, boxShadow: `0 0 36px ${CYAN_B}44`}}>{z}</div>
      <div style={{marginTop: 12, fontSize: 30, fontWeight: 700, letterSpacing: '0.14em', color: HELL}}>NEUE ZUFALLSZAHL</div>
    </div>
  );
};

const Zaehlwerk: React.FC = () => {
  const f = useCurrentFrame();
  if (f < T.zaehlt - 2 || f > T.also - 8) return null;
  const raus = interpolate(f, [T.also - 16, T.also - 8], [1, 0], clamp);
  const schritt = Math.max(1, Math.round((T.pin2 - T.zaehlt) / 5));
  const n = Math.min(5, Math.floor((f - T.zaehlt) / schritt) + 1);
  const pin = f >= T.pin2 - 4;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 520, textAlign: 'center', opacity: raus}}>
      <div style={{display: 'inline-flex', gap: 22}}>
        {Array.from({length: 5}, (_, i) => (
          <div key={i} style={{width: 92, height: 92, borderRadius: 20, border: `4px solid ${i < n ? GOLD : '#3A4A70'}`, background: i < n ? `${GOLD}33` : 'rgba(5,7,13,0.6)', boxShadow: i < n ? `0 0 24px ${GOLD}66` : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: 44, color: i < n ? GOLD : '#3A4A70'}}>{i + 1}</div>
        ))}
      </div>
      <div style={{marginTop: 22, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 32, letterSpacing: '0.14em', color: pin ? AKZENT : HELL}}>{pin ? '→ PIN BITTE' : 'ZAHLUNGEN OHNE PIN'}</div>
    </div>
  );
};

/* ───────────── Video ───────────── */


const TON: Array<[SfxName, number, number]> = [
  ['punch', T.akku, 0.32],
  ['whooshFast', T.trotzdem - 4, 0.22],
  ['computing', T.geheim, 0.25],
  ['whoosh', T.woher - 2, 0.22],
  ['energy', T.leser, 0.25],
  ['kTick', T.dreizehn, 0.3],
  ['whooshFast', T.inDeiner - 4, 0.22],
  ['kSwish', T.laeuft, 0.25],
  ['energy', T.fliesst, 0.3],
  ['kDing', T.starten, 0.32],
  ['riseShort', T.deshalb, 0.22],
  ['kDing', T.zentimeter, 0.3],
  ['whoosh', T.jetzt - 6, 0.25],
  ['kTick', T.betrag, 0.28],
  ['kTick', T.zaehler, 0.28],
  ['kTick', T.zufall, 0.28],
  ['kDing', T.code + 4, 0.32],
  ['kDing', T.starten - 4, 0.3],
  ['kSwish', T.karte4 - 2, 0.28],
  ['kDing', T.neue, 0.3],
  ['whoosh', T.dafuer - 6, 0.25],
  ['whooshFast', T.trick - 4, 0.25],
  ['glitch', T.nichts - 2, 0.3],
  ['punch', T.nichts, 0.3],
  ['kAnstieg', T.gesehen - 10, 0.22],
  ['kSwish', T.wuerfelt, 0.3],
  ['kTick', T.euro, 0.3],
  ['kPop', T.pin2, 0.32],
  ['whoosh', T.also - 10, 0.22],
  ['kErfolg', T.haeltst2, 0.35],
];

export const Kontaktlos: React.FC<{cover?: boolean; standbild?: number; blender?: boolean}> = ({cover = false, standbild, blender = false}) => {
  const jetzt = useCurrentFrame();
  const f = standbild ?? jetzt;
  const k = karteZustand(f);
  const kartePos: [number, number, number] = [PAD[0], PAD[1] + k.y, PAD[2]];
  const ort = f >= T.jetzt - 6 && f < T.dafuer - 6 ? 'chip' : (f >= T.dafuer - 6 && f < T.trick - 4) || (f >= T.gesehen - 14 && f < T.wuerfelt - 8) ? 'server' : 'leser';

  const nahChip = f >= T.genug - 4 && f < T.deshalb + 6 ? 0 : 1;
  const feldStaerke = nahChip * (k.feldAn ? 1 - 0.75 * sm(T.deshalb, T.zentimeter + 10, f) * (f < T.jetzt ? 1 : 0) : f >= T.wuerfelt - 8 && f < T.also - 12 ? 0.6 : 0);
  const puls = f >= T.laeuft && f < T.haeltst ? ((f - T.laeuft) / (T.haeltst - T.laeuft)) % 1 : -1;
  const blitz = f >= T.starten - 4 ? Math.max(0, 1 - (f - T.starten + 4) / 18) : 0;
  const chipGlut = Math.max(sm(T.geheim - 4, T.geheim + 4, f) * (1 - sm(T.woher - 8, T.woher, f)) * 0.6, f >= T.starten - 6 && f < T.deshalb + 10 ? 0.55 + blitz : 0);

  const drift = (a: number): [number, number, number] => [Math.sin(f / 70 + a) * 0.25, Math.sin(f / 90 + a) * 0.12, 0];
  const st: Station[] = [
    {f: 0, k: {pos: add([1.6, 4.4, 2.6], drift(0)), ziel: add(kartePos, [0, -0.2, 0]), fov: 32}, a: 1.75},
    {f: T.trotzdem - 4, k: {pos: [4.8, 2.0, 4.2], ziel: [0, 0.9, -0.6], fov: 34}, d: 30},
    {f: T.geheim - 4, k: {pos: [-0.6, 1.9, 0.9], ziel: [-0.95, 0.98, -1.0], fov: 30}, d: 18, a: 1.15},
    {f: T.woher - 2, k: {pos: [5.5, 3.6, 5.5], ziel: [0, 1.0, -0.6], fov: 36}, d: 26},
    {f: T.leser - 2, k: {pos: [3.6, 1.1, 3.4], ziel: [0, 1.0, -0.9], fov: 34}, d: 24},
    {f: T.inDeiner - 4, k: {pos: [0.4, 6.2, 0.4], ziel: add(kartePos, [0, 0, -0.1]), fov: 34}, d: 26},
    {f: T.haeltst - 4, k: {pos: [3.8, 2.4, 3.0], ziel: [0, 0.8, -0.9], fov: 32}, d: 26},
    {f: T.genug - 2, k: {pos: [-1.2, 2.0, 0.6], ziel: [-0.95, 1.0, -1.0], fov: 26}, d: 20, a: 1.2},
    {f: T.deshalb - 2, k: {pos: [6.4, 2.0, -0.9], ziel: [0, 1.6, -0.9], fov: 34}, d: 24},
    {f: T.jetzt - 6, k: {pos: add(CHIPWELT, [5.5, 6.5, 6.5]), ziel: add(CHIPWELT, [0, 0, 0]), fov: 36}, d: 14, a: 1.3},
    {f: T.betrag, k: {pos: add(CHIPWELT, [2.4, 3.0, 3.2]), ziel: add(CHIPWELT, [0, 0.4, 0]), fov: 34}, d: 60, a: 2.0},
    {f: T.dafuer - 6, k: {pos: add(SERVER, [0.4, 1.6, 6.5]), ziel: add(SERVER, [0.4, 1.4, -4]), fov: 40}, d: 12, a: 1.0},
    {f: T.bank, k: {pos: add(SERVER, [0.1, 1.6, 3.6]), ziel: add(SERVER, [0.5, 1.4, -1.5]), fov: 38}, d: 40, a: 1.0},
    {f: T.trick - 4, k: {pos: [4.6, 2.6, 3.6], ziel: [1.2, 0.9, -0.9], fov: 34}, d: 12},
    {f: T.gesehen - 14, k: {pos: add(SERVER, [-0.4, 1.8, 1.5]), ziel: add(SERVER, [1.6, 1.4, -3.9]), fov: 34}, d: 12, a: 1.0},
    {f: T.wuerfelt - 8, k: {pos: [3.2, 2.6, 3.4], ziel: [0, 2.3, -0.9], fov: 34}, d: 12},
    {f: T.darum - 2, k: {pos: [1.6, 2.6, 3.6], ziel: [0, 0.6, 1.0], fov: 32}, d: 22, a: 1.9},
    {f: T.zaehlt, k: {pos: [0.8, 3.2, 3.0], ziel: [0, 0.6, 1.1], fov: 30}, d: 40, a: 1.6},
    {f: T.also - 12, k: {pos: [1.6, 4.4, 2.6], ziel: [0, 1.9, -0.9], fov: 32}, d: 20, a: 1.75},
    {f: T.lebt - 6, k: {pos: [1.6, 4.4, 2.6], ziel: [0, 2.06, -0.9], fov: 32}, d: 40, a: 1.75},
  ];
  const kam = fahre(st, f);
  const kamera: Kamera3D = {...kam, pos: add(kam.pos, ort === 'leser' ? drift(1) : [0, 0, 0])};

  return (
    <AbsoluteFill style={{background: '#05070D'}}>
      {blender ? (
        <OffthreadVideo src={staticFile('projekte/kontaktlos/welt.mp4')} muted style={{width: 1080, height: 1920}} />
      ) : (
      <Buehne3D hintergrund="radial-gradient(80% 60% at 50% 45%, #141A28 0%, #05070D 80%)" kamera={kamera} kino={{bloom: 0.85, schwelle: 0.55, vignette: 0.65}}>
        <color attach="background" args={['#06080E']} />
        <Studiolicht staerke={0.3} />
        <ambientLight intensity={0.08} />
        <directionalLight position={[4, 8, 5]} intensity={0.9} />
        <spotLight position={[0, 9, 1]} angle={0.32} penumbra={0.9} intensity={35} distance={16} />
        <pointLight position={[-3, 2, -3]} intensity={18} color={GOLD} distance={12} />
        <pointLight position={[0, 1.2, -0.9]} intensity={k.feldAn ? 10 : 2} color={CYAN_B} distance={5} />
        <pointLight position={[kartePos[0] - 0.95, kartePos[1] + 0.3, kartePos[2] - 0.1]} intensity={chipGlut * 1.0} color={GOLD} distance={1.6} />

        {/* Studioboden */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#020203" roughness={0.55} metalness={0.15} envMapIntensity={0.15} />
        </mesh>

        <Leser f={f} tasteAn={f >= T.pin2 - 4 && f < T.also - 8 ? 4 : -1} />
        <Feld f={f} staerke={feldStaerke} />
        <group position={kartePos} rotation={[0.04, k.dreh, 0.02]}>
          <Karte f={f} roentgen={k.roentgen} strom={k.strom} puls={puls} chipGlut={chipGlut} />
        </group>
        {f >= T.trick - 6 && f < T.gesehen ? <Abgreifer f={f} ab={T.faengt} tot={sm(T.nichts - 4, T.nichts + 8, f)} /> : null}
        {f >= T.wuerfelt - 8 && f < T.darum ? <KassenWuerfel f={f} ab={T.wuerfelt - 8} /> : null}
        {ort === 'chip' ? <ChipInneres f={f} ab={T.jetzt - 6} /> : null}
        {ort === 'server' && f < T.trick ? <Schluessel f={f} ab={T.dafuer} teilen={T.karte4 - 2} /> : null}
        {ort === 'server' ? <Serverhalle f={f} strahlAb={T.dafuer} alarm={f >= T.gesehen - 14 ? sm(T.gesehen - 8, T.gesehen, f) : 0} /> : null}
      </Buehne3D>
      )}

      {cover ? null : (
        <>
      {/* Live-Werte */}
      <MessWert x={540} y={560} label="MAL PRO SEKUNDE" von={0} nach={13.56} stellen={2} einheit="Mio." ab={T.dreizehn - 4} bis={T.inDeiner - 6} dauer={24} farbe={CYAN_B} />
      <MessWert x={540} y={640} label="STROM IN DER SPULE" text="AN" ab={T.fliesst} bis={T.genug - 4} farbe={GOLD} />
      <MessWert x={540} y={520} label="REICHWEITE" von={10} nach={4} einheit="cm" ab={T.zentimeter - 6} bis={T.jetzt - 8} dauer={18} farbe={CYAN_B} />
      <MessWert x={540} y={520} label="KONTAKTLOS OHNE PIN" text="bis 50" einheit="€" ab={T.euro - 6} bis={T.zaehlt - 4} farbe={GOLD} />

      <CodeZeile ab={T.geheim} bis={T.woher - 4} label="EINMAL-CODE" y={560} />
      <Zutaten />
      <CodeZeile ab={T.code + 4} bis={T.dafuer + 4} label="EINMAL-CODE" y={560} />
      <CodeZeile ab={T.faengt} bis={T.gesehen - 16} wertlos={T.nichts} label="ABGEFANGEN" y={560} />
      <Zaehlwerk />
      <MessWert x={540} y={480} label="CHIP" text="AN" ab={T.starten - 4} bis={T.deshalb - 4} farbe={CYAN_B} />
      {/* Schlüssel: Karte | Bank */}
      {f >= T.karte4 - 4 && f < T.trick - 6 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 860, display: 'flex', justifyContent: 'center', gap: 120, opacity: interpolate(f, [T.karte4 - 4, T.karte4 + 6], [0, 1], clamp) * interpolate(f, [T.trick - 14, T.trick - 6], [1, 0], clamp)}}>
          {['NUR KARTE', 'NUR BANK'].map((l) => (
            <div key={l} style={{padding: '10px 22px', borderRadius: 10, background: 'rgba(5,7,13,0.85)', border: `2px solid ${GOLD}`, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 32, letterSpacing: '0.1em', color: GOLD}}>{l}</div>
          ))}
        </div>
      ) : null}
      <MessWert x={540} y={560} label="ZÄHLER SCHON GESEHEN ✕" text="#127" ab={T.gesehen - 14} bis={T.wuerfelt - 10} farbe={AKZENT} />
      <ZufallNeu ab={T.neue - 4} bis={T.darum - 4} />
      <Stempel text="KEIN AKKU" ab={-14} bis={T.geheim - 6} top={560} />


      <UntertitelOben captions={WZ} top={1380} farbig={['akku', 'geheimcode', 'strom', 'spule', 'zentimetern', 'code', 'schlüssel', 'trick', 'nichts', 'zufallszahl', 'pin', 'computer']} />

      <Audio src={staticFile('projekte/kontaktlos/voiceover.wav')} />
      <Music src="musik/technik.wav" volume={0.16} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <Sfx key={i} name={n} at={at} volume={v} /> : null))}
        </>
      )}
    </AbsoluteFill>
  );
};

const KontaktlosBlender: React.FC = () => <Kontaktlos blender />;

export const kontaktlos: Project[] = [
  {id: 'Kontaktlos', component: Kontaktlos, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
  {id: 'Kontaktlos-Blender', component: KontaktlosBlender, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
