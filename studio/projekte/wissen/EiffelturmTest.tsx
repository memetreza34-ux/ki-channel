import React from 'react';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, HELL, clamp, outQuint} from './bausteine';
import {M, MittelBuehne, Schild, Ton, projiziereIso} from './mittel';
import type {IsoKamera} from './mittel';
import {Mass, TitelStart, UntertitelWort} from './stil';
import untertitelJson from '../eiffelturm-test/untertitel.json';

/**
 * 15-Sekunden-Short im Denkwürfel-„Mittelding“-Stil:
 * Der Eiffelturm wächst im Sommer nicht 15 cm nach oben, sondern neigt sich
 * durch einseitige Sonnenerwärmung mit der Spitze im 15-cm-Kreis.
 */

const WZ = untertitelJson as Caption[];
const FPS = 30;
const norm = (s: string) => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');
const WOERTER = WZ.map((c) => ({w: norm(c.text), f: Math.round((c.startMs / 1000) * FPS)}));
const bei = (wort: string, n = 1) => {
  let k = 0;
  for (const x of WOERTER)
    if (x.w.startsWith(wort)) {
      k++;
      if (k === n) return x.f;
    }
  return 0;
};
const ENDE = Math.round((WZ[WZ.length - 1].endMs / 1000) * FPS) + 90; // ~14.9 s (445 Frames)

const T = {
  nicht: bei('nicht'),
  fuenfzehn1: bei('15', 1),
  oben: bei('oben'),
  millimeter: bei('millimeter'),
  sonne: bei('sonne'),
  erhitzt: bei('erhitzt'),
  eine: bei('eine'),
  neigt: bei('neigt'),
  spitze: bei('spitze'),
  kreis: bei('kreis'),
  fuenfzehn2: bei('15', 2),
  ende: ENDE,
};

const ein = (f: number, ab: number, d = 12) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});
const aus = (f: number, ab: number, d = 10) => interpolate(f, [ab, ab + d], [1, 0], clamp);
const glatt = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const K_START: IsoKamera = {ziel: [0, 3.1, 0], zoom: 96, winkel: Math.PI / 4, hoehe: 0.95};
const K_SEITE: IsoKamera = {ziel: [0.2, 3.3, 0], zoom: 112, winkel: Math.PI / 4 + 0.14, hoehe: 0.9};
const K_SPITZE: IsoKamera = {ziel: [0, 5.1, 0], zoom: 148, winkel: Math.PI / 4 + 0.2, hoehe: 1.15};

const mixKam = (a: IsoKamera, b: IsoKamera, t: number): IsoKamera => {
  const k = glatt(clamp.extrapolateLeft === 'clamp' ? Math.max(0, Math.min(1, t)) : t);
  return {
    ziel: [mix(a.ziel[0], b.ziel[0], k), mix(a.ziel[1], b.ziel[1], k), mix(a.ziel[2], b.ziel[2], k)],
    zoom: mix(a.zoom, b.zoom, k),
    winkel: mix(a.winkel ?? Math.PI / 4, b.winkel ?? Math.PI / 4, k),
    hoehe: mix(a.hoehe ?? 1.1, b.hoehe ?? 1.1, k),
  };
};

const kameraBei = (f: number): IsoKamera => {
  if (f < T.sonne) {
    const t = ein(f, 0, Math.max(1, T.sonne));
    return {...K_START, zoom: mix(96, 102, t)};
  }
  if (f < T.neigt) return mixKam(K_START, K_SEITE, ein(f, T.sonne, 24));
  if (f < T.ende - 36) return mixKam(K_SEITE, K_SPITZE, ein(f, T.neigt, 28));
  return mixKam(K_SPITZE, K_START, ein(f, T.ende - 36, 32));
};

/* ───────────── 3D-Eiffelturm (Mittelding-Tonfigur-Stil) ───────────── */

const Eiffelturm: React.FC<{neigungX: number; neigungZ: number; hitze: number; kreisSicht: number}> = ({
  neigungX,
  neigungZ,
  hitze,
  kreisSicht,
}) => {
  const eisen = M.mittel;
  const sockel = M.dunkel;
  const warmFarbe = hitze > 0.15 ? AKZENT : eisen;
  const warmLeucht = hitze * 0.38;

  // 4 Eckpfeiler unten -> neigen sich NACH INNEN zur 1. Plattform (y=1.6)
  const beine: Array<[number, number, number, number]> = [
    [-0.78, -0.78, -0.18, 0.18],
    [0.78, -0.78, 0.18, 0.18],
    [-0.78, 0.78, -0.18, -0.18],
    [0.78, 0.78, 0.18, -0.18],
  ];

  return (
    <group>
      {/* Stein-Podest (Wiese/Platz) */}
      <mesh position={[0, -0.14, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.3, 2.5, 0.28, 32]} />
        <Ton farbe={sockel} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[1.65, 1.75, 0.06, 32]} />
        <Ton farbe={M.grundHell} />
      </mesh>

      {/* Untere 4 Pfeiler (Sockel bis 1. Plattform y=1.6) */}
      {beine.map(([x, z, rz, rx], i) => {
        const istSonnenseite = x > 0;
        return (
          <mesh
            key={i}
            position={[x * 0.78, 0.82, z * 0.78]}
            rotation={[rx, 0, rz]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.24, 1.72, 0.24]} />
            <Ton farbe={istSonnenseite ? warmFarbe : eisen} leuchten={istSonnenseite ? warmLeucht : 0} />
          </mesh>
        );
      })}

      {/* Bogen-Querbalken 1 */}
      <mesh position={[0, 1.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 0.18, 1.45]} />
        <Ton farbe={M.hell} />
      </mesh>

      {/* Biegender Oberteil-Anker ab 1. Plattform */}
      <group position={[0, 1.65, 0]} rotation={[neigungZ * 0.45, 0, -neigungX * 0.45]}>
        {/* 2. Stufe (y=0 bis 1.75 lokal) */}
        {[
          [-0.45, -0.45],
          [0.45, -0.45],
          [-0.45, 0.45],
          [0.45, 0.45],
        ].map(([x, z], i) => {
          const istSonnenseite = x > 0;
          return (
            <mesh key={i} position={[x * 0.75, 0.85, z * 0.75]} rotation={[z * 0.18, 0, -x * 0.18]} castShadow>
              <boxGeometry args={[0.16, 1.75, 0.16]} />
              <Ton farbe={istSonnenseite ? warmFarbe : eisen} leuchten={istSonnenseite ? warmLeucht : 0} />
            </mesh>
          );
        })}

        {/* 2. Plattform */}
        <mesh position={[0, 1.7, 0]} castShadow>
          <boxGeometry args={[0.92, 0.15, 0.92]} />
          <Ton farbe={M.hell} />
        </mesh>

        {/* Oberer Turmschaft biegt noch stärker */}
        <group position={[0, 1.76, 0]} rotation={[neigungZ * 0.75, 0, -neigungX * 0.75]}>
          <mesh position={[0, 1.25, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.36, 2.5, 4]} />
            <Ton farbe={hitze > 0.2 ? AKZENT : M.hell} leuchten={warmLeucht * 0.65} />
          </mesh>
          {/* Aussichtsplattform oben */}
          <mesh position={[0, 2.48, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.18, 0.16, 16]} />
            <Ton farbe={M.weiss} />
          </mesh>
          {/* Antennenspitze */}
          <mesh position={[0, 2.95, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.08, 0.85, 12]} />
            <Ton farbe={kreisSicht > 0.1 ? AKZENT : M.weiss} leuchten={kreisSicht * 0.6} />
          </mesh>
          {/* Leuchtende Spitze */}
          <mesh position={[0, 3.4, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <Ton farbe={AKZENT} leuchten={0.4 + kreisSicht * 0.8} />
          </mesh>
        </group>
      </group>

      {/* 15-cm-Kreisbahn auf Höhe der Spitze */}
      {kreisSicht > 0.01 ? (
        <group position={[0, 6.42, 0]} rotation={[Math.PI / 2, 0, 0]} scale={kreisSicht}>
          <mesh>
            <torusGeometry args={[0.62, 0.035, 16, 64]} />
            <Ton farbe={AKZENT} leuchten={0.75} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

export const EiffelturmSzene: React.FC<{f: number; k: IsoKamera}> = ({f, k}) => {
  const sonneSicht = ein(f, T.sonne, 14) * aus(f, T.ende - 30, 18);
  const hitze = ein(f, T.erhitzt ?? T.sonne + 8, 16) * aus(f, T.ende - 32, 20);
  const kreisSicht = ein(f, T.kreis - 6, 14) * aus(f, T.ende - 30, 18);

  // Sonne wandert im Bogen; ab T.neigt voller Kreis
  const winkel =
    f < T.neigt
      ? interpolate(f, [T.sonne, T.neigt], [0.2, 0.55], clamp)
      : interpolate(f, [T.neigt, T.ende - 28], [0.55, 0.55 + Math.PI * 2], clamp);

  const staerke = ein(f, T.neigt, 16) * aus(f, T.ende - 34, 24) * 0.24;
  // Turm neigt sich WEG von der Sonne
  const neigungX = -Math.cos(winkel) * staerke;
  const neigungZ = -Math.sin(winkel) * staerke;

  const sonnePos: [number, number, number] = [Math.cos(winkel) * 3.4, 5.2, Math.sin(winkel) * 3.4];

  return (
    <MittelBuehne kamera={k}>
      <Eiffelturm neigungX={neigungX} neigungZ={neigungZ} hitze={hitze} kreisSicht={kreisSicht} />
      {sonneSicht > 0.01 ? (
        <group position={sonnePos} scale={sonneSicht}>
          <mesh>
            <sphereGeometry args={[0.42, 24, 24]} />
            <meshBasicMaterial color="#FFB347" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.62, 24, 24]} />
            <meshBasicMaterial color="#FF6B4A" transparent opacity={0.28} />
          </mesh>
          <pointLight color="#FFB347" intensity={3.5 * sonneSicht} distance={14} />
        </group>
      ) : null}
    </MittelBuehne>
  );
};

/* ───────────── Video-Komposition ───────────── */

const TON: Array<[SfxName, number, number]> = [
  ['click', T.nicht, 0.4],
  ['kAnstieg', T.sonne, 0.35],
  ['vServo', T.neigt, 0.35],
  ['kLanden', T.kreis, 0.45],
];

const EiffelturmTest: React.FC = () => {
  const f = useCurrentFrame();
  const k = kameraBei(f);

  const mythosSicht = ein(f, T.fuenfzehn1 - 4, 8) * aus(f, T.oben - 4, 8);
  const kreuzT = ein(f, T.nicht, 10);
  const mmSicht = f >= T.oben && f < T.sonne;
  const kreisZahlSicht = ein(f, T.kreis, 10) * aus(f, T.ende - 30, 14);

  const turmSpitze = projiziereIso([-0.45, 6.42, 0], k);
  const turmBasis = projiziereIso([0, 0.1, 0], k);
  const mythosPunkt = projiziereIso([2.1, 4.8, 0], k);
  const sonnenSeite = projiziereIso([0.75, 2.7, 0.2], k);

  return (
    <AbsoluteFill style={{background: M.grund}}>
      <EiffelturmSzene f={f} k={k} />

      {/* Hook: „+15 cm ↑“ Mythos wird durchgestrichen */}
      {mythosSicht > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: mythosPunkt[0] - 40,
            top: mythosPunkt[1] - 50,
            opacity: mythosSicht,
            fontFamily: 'Space Grotesk, sans-serif',
            fontWeight: 700,
            fontSize: 64,
            color: HELL,
            padding: '10px 24px',
            borderRadius: 16,
            background: 'rgba(14,20,36,0.82)',
            border: `3px solid ${M.mittel}55`,
          }}
        >
          +15 cm ↑
          <svg width={260} height={110} style={{position: 'absolute', inset: -6, overflow: 'visible', pointerEvents: 'none'}}>
            <line
              x1={10}
              y1={95}
              x2={10 + 240 * kreuzT}
              y2={95 - 80 * kreuzT}
              stroke={AKZENT}
              strokeWidth={14}
              strokeLinecap="round"
            />
          </svg>
        </div>
      ) : null}

      {/* Wenige Millimeter nach oben */}
      {mmSicht ? (
        <Mass
          von={[turmBasis[0] - 210, turmBasis[1]]}
          bis={[turmSpitze[0] - 210, turmSpitze[1]]}
          text="nur +3 mm"
          ab={T.oben}
          versatz={-42}
        />
      ) : null}

      {/* Schild an der erhitzten Seite */}
      {f >= T.eine - 4 && f < T.neigt ? (
        <Schild punkt={sonnenSeite} text="Sonnenseite heiß" akzent richtung="rechts" laenge={140} />
      ) : null}

      {/* Schild am 15-cm-Kreis */}
      {f >= T.kreis && f < T.ende - 28 ? (
        <Schild punkt={turmSpitze} text="15 cm Kreis" akzent richtung="links" laenge={150} />
      ) : null}

      {/* Große Zahl am Schluss */}
      {kreisZahlSicht > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            top: 260,
            opacity: kreisZahlSicht,
            transform: `translateY(${(1 - kreisZahlSicht) * 16}px)`,
            fontFamily: 'Inter, sans-serif',
            fontWeight: 800,
            fontSize: 128,
            letterSpacing: '-0.04em',
            color: AKZENT,
            lineHeight: 0.95,
          }}
        >
          15 <span style={{fontSize: 52, color: HELL}}>cm Ø</span>
        </div>
      ) : null}

      <TitelStart
        text={
          <>
            Der Eiffelturm <span style={{color: AKZENT}}>wächst nicht</span> 15 cm
          </>
        }
        bis={T.oben}
      />
      <UntertitelWort
        captions={WZ}
        gross={['nicht', 'millimeter', 'eine', '15']}
        unterstrichen={['eiffelturm', 'sonne', 'spitze']}
      />
      <Audio src={staticFile('projekte/eiffelturm-test/voiceover.wav')} />
      <Music src="musik/wissen.wav" volume={0.18} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <Sfx key={i} name={n} at={at} volume={v} /> : null))}
    </AbsoluteFill>
  );
};

export const eiffelturmTest: Project[] = [
  {id: 'Eiffelturm-Test', component: EiffelturmTest, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
