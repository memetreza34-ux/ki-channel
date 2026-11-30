import React from 'react';
import type {Caption} from '@remotion/captions';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Music} from '../../kit/Music';
import {SzeneBereit, useSzeneLaden} from '../../kit/Modell3D';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, HELL, STAHL, clamp, outQuint} from './bausteine';
import {Karte} from './erklaer-werkzeuge';
import {M, Schild, Ton, projiziereIso} from './mittel';
import type {IsoKamera} from './mittel';
import {TitelStart, UntertitelWort, ZahlPaar} from './stil';
import {WeltAll} from './welten';
import untertitelJson from '../flugroute-mix/untertitel.json';

/**
 * Mischung aus beiden Vorbildern (schraffuren + scroll.engineer):
 * - Teil 1 (0..390): schraffuren-Art -> Flache Weltkarte (Natural Earth), Großkreis-Route über Grönland, ZahlPaar.
 * - Teil 2 (390..ENDE): scroll.engineer-Art -> Harter Schnitt in die 3D-Erdkugel mit Perspektivwechseln,
 *   Äquator- vs. Nordkreis-Ringen, Callouts und Loop zurück in die Karte.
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
const ENDE = Math.round((WZ[WZ.length - 1].endMs / 1000) * FPS) + 60; // ~27,7 s (830 Frames)

const T = {
  frankfurt: bei('frankfurt'),
  newYork: bei('new'),
  umweg: bei('umweg', 1),
  statt: bei('statt'),
  geradeaus: bei('geradeaus'),
  hoch: bei('hoch'),
  groenland: bei('grönland'),
  kurve: bei('kurve'),
  spart: bei('spart'),
  vierhundert: bei('400'),
  warum: bei('warum'),
  weil: bei('weil'), // Harter Schnitt in 3D-Welt (f390)
  kugel1: bei('kugel', 1),
  aequator: bei('äquator'),
  norden: bei('norden'),
  enger: bei('enger'),
  papier: bei('papier'),
  kugel2: bei('kugel', 2),
  kuerzeste: bei('kürzeste'),
  ende: ENDE,
};

const ein = (f: number, ab: number, d = 12) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});
const aus = (f: number, ab: number, d = 10) => interpolate(f, [ab, ab + d], [1, 0], clamp);
const glatt = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const K_ERDE_SEITE: IsoKamera = {ziel: [0, 0.2, 0], zoom: 165, winkel: 0.45, hoehe: 0.35};
const K_ERDE_NORD: IsoKamera = {ziel: [0, 1.0, 0], zoom: 195, winkel: 0.25, hoehe: 1.45};

const mixKam = (a: IsoKamera, b: IsoKamera, t: number): IsoKamera => {
  const k = glatt(Math.max(0, Math.min(1, t)));
  return {
    ziel: [mix(a.ziel[0], b.ziel[0], k), mix(a.ziel[1], b.ziel[1], k), mix(a.ziel[2], b.ziel[2], k)],
    zoom: mix(a.zoom, b.zoom, k),
    winkel: mix(a.winkel ?? Math.PI / 4, b.winkel ?? Math.PI / 4, k),
    hoehe: mix(a.hoehe ?? 1.1, b.hoehe ?? 1.1, k),
  };
};

const kameraBei = (f: number): IsoKamera => {
  if (f < T.norden) {
    const t = ein(f, T.weil, 40);
    return {...K_ERDE_SEITE, zoom: mix(155, 175, t)};
  }
  return mixKam(K_ERDE_SEITE, K_ERDE_NORD, ein(f, T.norden, 32));
};

const KameraSync: React.FC<{k: IsoKamera}> = ({k}) => {
  const {camera} = useThree();
  const w = k.winkel ?? Math.PI / 4;
  const h = k.hoehe ?? 1.1;
  camera.position.set(k.ziel[0] + Math.sin(w) * 20, k.ziel[1] + h * 20, k.ziel[2] + Math.cos(w) * 20);
  camera.zoom = k.zoom;
  camera.lookAt(...k.ziel);
  camera.updateProjectionMatrix();
  return null;
};

/* ───────────── Teil 2: 3D-Erdkugel (scroll.engineer-Stil) ───────────── */

export const Erde3D: React.FC<{f: number; k: IsoKamera}> = ({f, k}) => {
  const handle = useSzeneLaden();
  const aequatorLeucht = ein(f, T.aequator, 14) * aus(f, T.norden + 12, 14);
  const nordLeucht = ein(f, T.norden, 14);
  const flugT = ein(f, T.kugel2 - 12, 48);

  // Breitenkreis-Ringe (y = sin(lat) * R, r = cos(lat) * R)
  const R = 2.1;
  const nordLat = (60 * Math.PI) / 180;
  const nordY = Math.sin(nordLat) * R;
  const nordR = Math.cos(nordLat) * R;

  // Großkreis-Bogen auf der Kugel (vereinfacht über die Nordhalbkugel)
  const punkte = Array.from({length: 24}, (_, i) => {
    const t = i / 23;
    const phi = mix(-0.8, 0.55, t);
    const theta = 1.05 - Math.sin(t * Math.PI) * 0.42;
    return [
      Math.sin(theta) * Math.sin(phi) * (R + 0.06),
      Math.cos(theta) * (R + 0.06),
      Math.sin(theta) * Math.cos(phi) * (R + 0.06),
    ] as [number, number, number];
  });
  const flugIdx = Math.min(punkte.length - 1, Math.floor(flugT * (punkte.length - 1)));
  const flugPos = punkte[flugIdx];

  return (
    <ThreeCanvas width={1080} height={1920} shadows orthographic camera={{zoom: k.zoom, near: -200, far: 400, position: [10, 12, 20]}}>
      <KameraSync k={k} />
      <hemisphereLight args={['#FFFFFF', '#354570', 1.4]} />
      <directionalLight position={[6, 10, 8]} intensity={1.8} castShadow />

      {/* Erdkugel */}
      <mesh receiveShadow castShadow>
        <sphereGeometry args={[R, 48, 48]} />
        <Ton farbe="#1B2E52" />
      </mesh>

      {/* Drahtgitter / Längen- & Breitengrade für Technik-Look */}
      <mesh>
        <sphereGeometry args={[R + 0.015, 18, 12]} />
        <meshBasicMaterial color="#4A6599" wireframe transparent opacity={0.28} />
      </mesh>

      {/* Äquator-Ring (40.075 km) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R + 0.04, 0.035 + aequatorLeucht * 0.025, 16, 96]} />
        <Ton farbe={aequatorLeucht > 0.1 ? AKZENT : M.hell} leuchten={aequatorLeucht * 0.8} />
      </mesh>

      {/* Nordkreis-Ring (viel enger!) */}
      <mesh position={[0, nordY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[nordR + 0.04, 0.03 + nordLeucht * 0.03, 16, 72]} />
        <Ton farbe={nordLeucht > 0.1 ? AKZENT : STAHL} leuchten={nordLeucht * 0.85} />
      </mesh>

      {/* Großkreis-Punkte über die Nordkappe */}
      {punkte.map((p, i) => (
        <mesh key={i} position={p} scale={i / punkte.length <= flugT ? 1 : 0.25}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <Ton farbe={i / punkte.length <= flugT ? AKZENT : M.hell} leuchten={i / punkte.length <= flugT ? 0.7 : 0} />
        </mesh>
      ))}

      {/* Leuchtender Flugpunkt */}
      {flugT > 0.02 ? (
        <mesh position={flugPos}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      ) : null}

      <SzeneBereit handle={handle} />
    </ThreeCanvas>
  );
};

/* ───────────── Hauptkomposition (Hybrid) ───────────── */

const TON: Array<[SfxName, number, number]> = [
  ['click', T.frankfurt, 0.35],
  ['click', T.newYork, 0.35],
  ['kAnstieg', T.hoch, 0.35],
  ['whoosh', T.weil, 0.45],
  ['vServo', T.norden, 0.35],
  ['kLanden', T.kuerzeste, 0.45],
];

const FlugrouteMix: React.FC = () => {
  const f = useCurrentFrame();
  const ist3D = f >= T.weil && f < T.ende - 28;
  const k = kameraBei(f);

  const aequatorPunkt = projiziereIso([1.8, 0, 1.1], k);
  const nordPunkt = projiziereIso([-0.8, 1.82, 0.6], k);
  const spruchGerade = ein(f, T.geradeaus, 10) * aus(f, T.weil - 6, 8);
  const loopBlende = f >= T.ende - 28 ? ein(f, T.ende - 28, 20) : 1;

  return (
    <AbsoluteFill style={{background: M.grund}}>
      {/* TEIL 1 (schraffuren): Flache Weltkarte + Daten */}
      {!ist3D ? (
        <AbsoluteFill style={{opacity: f >= T.ende - 28 ? loopBlende : 1}}>
          <Karte
            breite={1080}
            hoehe={1920}
            von={{lon: -32, lat: 47, zoom: 2.05}}
            nach={{lon: -33, lat: 51, zoom: 2.18}}
            fahrtAb={T.hoch}
            fahrtDauer={45}
            laender={[{name: 'Greenland', ab: T.groenland, farbe: '#2E6F9E'}]}
            punkte={[
              {lon: 8.68, lat: 50.11, label: 'Frankfurt', ab: T.frankfurt, links: false},
              {lon: -74.0, lat: 40.71, label: 'New York', ab: T.newYork, links: true},
            ]}
            route={{
              punkte: [
                [8.68, 50.11],
                [-74.0, 40.71],
              ],
              ab: T.hoch,
              dauer: 48,
            }}
          />

          {/* Durchgestrichene „gerade“ Linie auf der flachen Karte */}
          {spruchGerade > 0.01 ? (
            <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: spruchGerade}}>
              <line
                x1={230}
                y1={985}
                x2={835}
                y2={910}
                stroke={STAHL}
                strokeWidth={7}
                strokeDasharray="16 14"
              />
              {f >= T.kurve ? (
                <line x1={480} y1={905} x2={585} y2={990} stroke={AKZENT} strokeWidth={12} strokeLinecap="round" />
              ) : null}
              {f >= T.kurve ? (
                <line x1={585} y1={905} x2={480} y2={990} stroke={AKZENT} strokeWidth={12} strokeLinecap="round" />
              ) : null}
            </svg>
          ) : null}

          {f >= T.spart && f < T.weil ? (
            <div
              style={{
                position: 'absolute',
                left: 56,
                right: 56,
                top: 225,
                height: 205,
                borderRadius: 20,
                background: 'rgba(14,20,36,0.88)',
                border: '2px solid rgba(243,239,231,0.14)',
              }}
            >
              <ZahlPaar
                links={{wert: '6.600', label: 'AUF DER KARTE'}}
                rechts={{wert: '6.200', label: 'ÜBER GRÖNLAND'}}
                einheit="km"
                ab={T.spart}
                abRechts={T.vierhundert}
                akzent="rechts"
                top={28}
              />
            </div>
          ) : null}

          <TitelStart
            text={
              <>
                Warum Flüge nach New York über <span style={{color: AKZENT}}>Grönland</span> gehen
              </>
            }
            bis={T.statt}
          />
        </AbsoluteFill>
      ) : (
        /* TEIL 2 (scroll.engineer): 3D-Erdkugel mit Perspektivwechsel & Callouts */
        <WeltAll drift={0.2}>
          <Erde3D f={f} k={k} />
          {f >= T.aequator && f < T.norden + 10 ? (
            <Schild punkt={aequatorPunkt} text="Äquator · 40.075 km" akzent richtung="links" laenge={170} />
          ) : null}
          {f >= T.enger - 6 && f < T.ende - 28 ? (
            <Schild punkt={nordPunkt} text="Nordkreis viel enger" akzent richtung="rechts" laenge={160} />
          ) : null}
        </WeltAll>
      )}

      <UntertitelWort
        captions={WZ}
        gross={['riesiger', 'geradeaus', '400', 'kugel', '40.000', 'enger', 'kürzeste']}
        unterstrichen={['grönland', 'äquator', 'strecke']}
      />
      <Audio src={staticFile('projekte/flugroute-mix/voiceover.wav')} />
      <Music src="musik/wissen.wav" volume={0.18} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <SfxBei key={i} name={n} at={at} volume={v} /> : null))}
    </AbsoluteFill>
  );
};

const SfxBei: React.FC<{name: SfxName; at: number; volume: number}> = ({name, at, volume}) => (
  <Sfx name={name} at={at} volume={volume} />
);

export const flugrouteMix: Project[] = [
  {id: 'Flugroute-Mix', component: FlugrouteMix, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
