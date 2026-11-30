import React from 'react';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, HELL, STAHL, clamp, outQuint} from './bausteine';
import {UntertitelWort} from './stil';
import {EckTag} from './technik-bausteine';
import {WeltNachtstrasse} from './welten';
import untertitelJson from '../blindflug-nacht/untertitel.json';

/**
 * Komplett anderer Look & Welt (scroll.engineer-Nacht-Kino):
 * `WeltNachtstrasse` mit echtem 3D-Auto, Scheinwerfern, Nebel, dynamischen
 * Kamera-Sprüngen (Verfolger -> Vogelperspektive -> Seite -> Loop) und Live-Meterzähler.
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
const ENDE = Math.round((WZ[WZ.length - 1].endMs / 1000) * FPS) + 95; // ~14,3 s (428 Frames)

const T = {
  hundert: bei('100'),
  zwei1: bei('2', 1),
  handy: bei('handy'),
  harmlos: bei('harmlos'),
  in: bei('in'),
  zwei2: bei('2', 2),
  rast: bei('rast'),
  fuenfundfuenfzig: bei('55'),
  blind: bei('blind'),
  halbes: bei('halbes'),
  fussballfeld: bei('fußballfeld'),
  ende: ENDE,
};

const ein = (f: number, ab: number, d = 12) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});
const aus = (f: number, ab: number, d = 10) => interpolate(f, [ab, ab + d], [1, 0], clamp);
const glatt = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const TEMPO = 0.45; // z pro Frame

const kameraBei = (f: number) => {
  const z = -f * TEMPO;
  // Einstellung 1: Verfolger schräg hinter dem Auto
  const p1: [number, number, number] = [3.6, 3.2, z + 11.5];
  const z1: [number, number, number] = [1.2, 0.7, z - 8];

  // Einstellung 2: Vogelperspektive von oben auf Auto + den 55-m-Blindflug-Streifen dahinter
  const p2: [number, number, number] = [1.6, 18.5, z + 15];
  const z2: [number, number, number] = [1.6, 0.1, z + 4];

  // Einstellung 3: Tiefe Seiten-/Schrägperspektive für Fußballfeld-Vergleich
  const p3: [number, number, number] = [-6.2, 4.4, z + 7];
  const z3: [number, number, number] = [1.4, 0.4, z - 8];

  if (f < T.in) {
    return {pos: p1, ziel: z1, fov: 40};
  }
  if (f < T.halbes) {
    const t = glatt(ein(f, T.in, 26));
    return {
      pos: [mix(p1[0], p2[0], t), mix(p1[1], p2[1], t), mix(p1[2], p2[2], t)] as [number, number, number],
      ziel: [mix(z1[0], z2[0], t), mix(z1[1], z2[1], t), mix(z1[2], z2[2], t)] as [number, number, number],
      fov: mix(40, 44, t),
    };
  }
  if (f < T.ende - 40) {
    const t = glatt(ein(f, T.halbes, 24));
    return {
      pos: [mix(p2[0], p3[0], t), mix(p2[1], p3[1], t), mix(p2[2], p3[2], t)] as [number, number, number],
      ziel: [mix(z2[0], z3[0], t), mix(z2[1], z3[1], t), mix(z2[2], z3[2], t)] as [number, number, number],
      fov: mix(44, 40, t),
    };
  }
  const t = glatt(ein(f, T.ende - 40, 34));
  return {
    pos: [mix(p3[0], p1[0], t), mix(p3[1], p1[1], t), mix(p3[2], p1[2], t)] as [number, number, number],
    ziel: [mix(z3[0], z1[0], t), mix(z3[1], z1[1], t), mix(z3[2], z1[2], t)] as [number, number, number],
    fov: 40,
  };
};

/* ───────────── 3D-Szene + Blindflug-Spur auf dem Asphalt ───────────── */

export const NachtSzene: React.FC<{f: number}> = ({f}) => {
  const z = -f * TEMPO;
  const spurT = ein(f, T.in, 75) * aus(f, T.ende - 28, 20);
  const laenge = 18 * spurT;

  return (
    <WeltNachtstrasse kamera={kameraBei} tempo={TEMPO} auto>
      {/* Leuchtender korallroter Blindflug-Streifen auf der Spur hinter dem Auto */}
      {spurT > 0.02 ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.6, 0.025, z + 2.4 + laenge / 2]}>
          <planeGeometry args={[1.35, laenge]} />
          <meshStandardMaterial color={AKZENT} emissive={AKZENT} emissiveIntensity={1.6} transparent opacity={0.85} />
        </mesh>
      ) : null}
    </WeltNachtstrasse>
  );
};

/* ───────────── Video-Komposition ───────────── */

const TON: Array<[SfxName, number, number]> = [
  ['click', T.handy, 0.4],
  ['whoosh', T.in, 0.45],
  ['kAnstieg', T.fuenfundfuenfzig, 0.35],
  ['kLanden', T.fussballfeld, 0.45],
];

const BlindflugNacht: React.FC = () => {
  const f = useCurrentFrame();

  const handySicht = ein(f, T.handy, 10) * aus(f, T.in + 10, 10);
  const meterT = ein(f, T.rast, 60);
  const meter = Math.round(meterT * 55);
  const meterSicht = ein(f, T.rast - 6, 12) * aus(f, T.ende - 24, 16);
  const feldSicht = ein(f, T.halbes, 12) * aus(f, T.ende - 24, 16);

  return (
    <AbsoluteFill style={{background: '#070A12'}}>
      <NachtSzene f={f} />

      <EckTag texte={['NACHGEBAUT', '100 KM/H']} />

      {/* Live-Tacho oben links (ohne Überlappung mit EckTag oben rechts) */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 145,
          padding: '10px 20px',
          borderRadius: 12,
          background: 'rgba(10,14,24,0.82)',
          border: `2px solid ${f >= T.handy && f < T.ende - 25 ? AKZENT : 'rgba(243,239,231,0.2)'}`,
          fontFamily: 'JetBrains Mono, monospace',
          fontWeight: 700,
          fontSize: 28,
          color: HELL,
        }}
      >
        {f >= T.handy && f < T.ende - 25 ? (
          <span style={{color: AKZENT}}>● BLIND · 2,0 s</span>
        ) : (
          <span>100 km/h · 27,8 m/s</span>
        )}
      </div>

      {/* Handy-Popup beim Hook */}
      {handySicht > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 80,
            top: 340,
            opacity: handySicht,
            transform: `translateY(${(1 - handySicht) * 20}px)`,
            padding: '20px 28px',
            borderRadius: 20,
            background: 'rgba(16,22,38,0.92)',
            border: `2px solid ${AKZENT}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{fontFamily: 'JetBrains Mono, monospace', fontSize: 24, color: AKZENT, fontWeight: 700}}>
              NACHRICHT
            </div>
            <div style={{fontFamily: 'Inter, sans-serif', fontSize: 38, color: HELL, fontWeight: 700}}>
              Nur 2 Sekunden schauen …
            </div>
          </div>
          <div style={{fontFamily: 'JetBrains Mono, monospace', fontSize: 42, color: AKZENT, fontWeight: 800}}>
            2,0 s
          </div>
        </div>
      ) : null}

      {/* Große Live-Meterzahl */}
      {meterSicht > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            top: 280,
            opacity: meterSicht,
            transform: `translateY(${(1 - meterSicht) * 16}px)`,
          }}
        >
          <div style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 30, color: STAHL, letterSpacing: '0.08em'}}>
            BLINDFLUG-STRECKE
          </div>
          <div style={{fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: 136, color: AKZENT, lineHeight: 0.95, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums'}}>
            {meter} <span style={{fontSize: 58, color: HELL}}>m</span>
          </div>
          {feldSicht > 0.01 ? (
            <div style={{marginTop: 18, opacity: feldSicht, fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: 38, color: HELL}}>
              &gt; ½ Fußballfeld (52,5 m)
            </div>
          ) : null}
        </div>
      ) : null}

      <UntertitelWort
        captions={WZ}
        gross={['100', '2', '55', 'blind', 'fußballfeld']}
        unterstrichen={['handy', 'meter', 'halbes']}
      />
      <Audio src={staticFile('projekte/blindflug-nacht/voiceover.wav')} />
      <Music src="musik/technik.wav" volume={0.18} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <SfxBei key={i} name={n} at={at} volume={v} /> : null))}
    </AbsoluteFill>
  );
};

const SfxBei: React.FC<{name: SfxName; at: number; volume: number}> = ({name, at, volume}) => (
  <Sfx name={name} at={at} volume={volume} />
);

export const blindflugNacht: Project[] = [
  {id: 'Blindflug-Nacht', component: BlindflugNacht, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
