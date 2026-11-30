import React, {useMemo} from 'react';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {CatmullRomCurve3, Vector3} from 'three';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, HELL, clamp, outQuint} from './bausteine';
import {TitelStart, UntertitelWort} from './stil';
import {WeltLandschaft} from './welten';
import untertitelJson from '../waldkreis/untertitel.json';

/**
 * Waldkreis-Short (Max-Planck-Experiment 2009) – überarbeitete, durchgehend flüssige Motion:
 * - Keine harte Tag/Nacht-Kante in WeltLandschaft (durchgehend warmes Gegenlicht + weicher Wolken-Schleier)
 * - Kontinuierliche C1-Laufkurve (CatmullRomCurve3 + TubeGeometry) ab Frame 0 bis ENDE
 * - Durchgehende, weiche Kran-Kamera ohne Stillstand
 * - Kein Leerlauf am Schluss (ENDE = letztes Wort + 15 Frames)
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
const ENDE = Math.round((WZ[WZ.length - 1].endMs / 1000) * FPS) + 15; // 21,5 s (646 Frames)

const T = {
  nicht: bei('nicht'),
  kreis: bei('kreis'),
  zweitausendneun: bei('2009'),
  sonne: bei('sonne'),
  kurs: bei('kurs'),
  wolken: bei('wolken'),
  ab: bei('ab'),
  zwanzig: bei('20', 2),
  gehirn: bei('gehirn'),
  ende: ENDE,
};

const ein = (f: number, ab: number, d = 16) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});
const glatt = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Kontinuierliche Laufkurve: startet bei Frame 0 im Wald, geht nahtlos in den 20-m-Kreis auf der freien Lichtung über. */
const pfadPunkt = (p: number): [number, number, number] => {
  const r = 2.1;
  const cz = -0.6;
  const cx = r;
  if (p <= 0.48) {
    const k = p / 0.48;
    return [0, 0.06, mix(5.2, cz, k)];
  }
  const a = ((p - 0.48) / 0.52) * Math.PI * 2;
  // Start bei (0, cz) mit Tangente Richtung -z, dann glatt im Kreis nach rechts über die Lichtung
  return [cx - Math.cos(a) * r, 0.06, cz - Math.sin(a) * r];
};

const kameraBei = (f: number) => {
  const gesamt = f / ENDE;
  // Durchgehende, weiche Kranfahrt ab Frame 0 bis zum Schluss
  const tAufstieg = glatt(Math.max(0, Math.min(1, (f - T.zweitausendneun) / (ENDE - T.zweitausendneun - 30))));
  const winkel = mix(0.22, -0.25, glatt(gesamt));
  const dist = mix(8.6, 11.8, tAufstieg);
  const posY = mix(2.7, 12.6, tAufstieg);
  const zielZ = mix(-0.4, -0.6, tAufstieg);
  const zielX = mix(0.2, 1.5, tAufstieg);

  return {
    pos: [zielX + Math.sin(winkel) * dist, posY, zielZ + Math.cos(winkel) * dist] as [number, number, number],
    ziel: [zielX, mix(0.9, 0.2, tAufstieg), zielZ] as [number, number, number],
    fov: mix(40, 45, tAufstieg),
  };
};

/* ───────────── 3D-Wald-Szene + durchgehende glatte Laufspur ───────────── */

export const WaldSzene: React.FC<{f: number}> = ({f}) => {
  const fortschritt = Math.max(0.015, Math.min(1, f / ENDE));
  const pos = pfadPunkt(fortschritt);
  const naechst = pfadPunkt(Math.min(1, fortschritt + 0.01));
  const yaw = Math.atan2(naechst[0] - pos[0], naechst[2] - pos[2]);

  // Weiches Geh-Bobbing des Wanderers
  const schritt = Math.abs(Math.sin(f * 0.32)) * 0.09;
  const neigung = Math.sin(f * 0.32) * 0.05;

  // Glatte 3D-Röhre für die bisher gelaufene Spur
  const roehreGeo = useMemo(() => {
    const segs = Math.max(4, Math.round(fortschritt * 140));
    const pts = Array.from({length: segs}, (_, i) => {
      const [x, y, z] = pfadPunkt((i / (segs - 1)) * fortschritt);
      return new Vector3(x, y, z);
    });
    const kurve = new CatmullRomCurve3(pts);
    return kurve;
  }, [fortschritt]);

  const wolkenT = ein(f, T.wolken, 50);

  return (
    <WeltLandschaft kamera={kameraBei} tageszeit={0} feuer>
      {/* Durchgehende glatte Spur als 3D-Rohr */}
      <mesh>
        <tubeGeometry args={[roehreGeo, 96, 0.09, 8, false]} />
        <meshStandardMaterial
          color={f >= T.wolken ? AKZENT : '#FFFFFF'}
          emissive={f >= T.wolken ? AKZENT : '#FFFFFF'}
          emissiveIntensity={0.6 + wolkenT * 0.7}
        />
      </mesh>

      {/* Wanderer-Figur mit weichem Schritt-Bobbing */}
      <group position={[pos[0], 0.44 + schritt, pos[2]]} rotation={[neigung, yaw, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.2, 0.42, 8, 12]} />
          <meshStandardMaterial
            color={f >= T.wolken ? AKZENT : '#FFFFFF'}
            emissive={f >= T.wolken ? AKZENT : '#FFFFFF'}
            emissiveIntensity={0.45}
          />
        </mesh>
      </group>
    </WeltLandschaft>
  );
};

/* ───────────── Video-Komposition ───────────── */

const TON: Array<[SfxName, number, number]> = [
  ['click', T.kreis, 0.35],
  ['kAnstieg', T.sonne, 0.3],
  ['whoosh', T.wolken, 0.4],
  ['kLanden', T.zwanzig, 0.45],
];

const Waldkreis: React.FC = () => {
  const f = useCurrentFrame();
  const zahlSicht = ein(f, T.zwanzig - 4, 16);
  const badgeTagSicht = ein(f, T.sonne, 14);
  const wolkenSchleier = ein(f, T.wolken, 50) * 0.28;

  return (
    <AbsoluteFill>
      <WaldSzene f={f} />

      {/* Weicher Wolken-/Dämmerungs-Schleier ohne harten Lichtsprung */}
      {wolkenSchleier > 0.01 ? (
        <AbsoluteFill
          style={{
            background: `linear-gradient(180deg, rgba(16,24,48,${wolkenSchleier * 1.4}) 0%, rgba(16,24,48,0) 65%)`,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* Status-Badge oben rechts: Sonne vs. Wolken */}
      {f >= T.sonne ? (
        <div
          style={{
            position: 'absolute',
            right: 70,
            top: 150,
            opacity: badgeTagSicht,
            padding: '10px 22px',
            borderRadius: 12,
            background: 'rgba(14,20,36,0.82)',
            border: `2px solid ${f >= T.wolken ? AKZENT : '#F2B07A'}`,
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 700,
            fontSize: 28,
            color: HELL,
          }}
        >
          {f >= T.wolken ? <span style={{color: AKZENT}}>● WOLKEN · KEIN FIXPUNKT</span> : <span>☀ SONNE · KURS STABIL</span>}
        </div>
      ) : null}

      {/* Große Zahl ab „unter 20 Metern“ bis zum letzten Frame aktiv */}
      {f >= T.zwanzig - 4 ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            top: 250,
            opacity: zahlSicht,
            transform: `translateY(${(1 - zahlSicht) * 16}px)`,
            padding: '18px 28px',
            borderRadius: 18,
            background: 'rgba(14,20,36,0.82)',
          }}
        >
          <div style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 26, color: HELL, letterSpacing: '0.08em'}}>
            KREIS-DURCHMESSER
          </div>
          <div style={{fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: 108, color: AKZENT, lineHeight: 0.96, letterSpacing: '-0.04em'}}>
            &lt; 20 <span style={{fontSize: 48, color: HELL}}>Meter</span>
          </div>
        </div>
      ) : null}

      <TitelStart
        text={
          <>
            Warum du im Wald immer im <span style={{color: AKZENT}}>Kreis</span> läufst
          </>
        }
        bis={T.zweitausendneun}
      />

      <UntertitelWort
        captions={WZ}
        gross={['nicht', 'kreis', 'sonne', 'wolken', '20', 'schrittfehler']}
        unterstrichen={['wald', 'kurs', 'gehirn']}
      />

      <Audio src={staticFile('projekte/waldkreis/voiceover.wav')} />
      <Music src="musik/wissen.wav" volume={0.18} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <SfxBei key={i} name={n} at={at} volume={v} /> : null))}
    </AbsoluteFill>
  );
};

const SfxBei: React.FC<{name: SfxName; at: number; volume: number}> = ({name, at, volume}) => (
  <Sfx name={name} at={at} volume={volume} />
);

export const waldkreis: Project[] = [
  {id: 'Waldkreis', component: Waldkreis, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
