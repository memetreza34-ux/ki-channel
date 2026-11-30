import React from 'react';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, HELL, STAHL, clamp, outQuint} from './bausteine';
import {M, MittelBuehne, Schild, Ton, projiziereIso} from './mittel';
import type {IsoKamera} from './mittel';
import {TitelStart, UntertitelWort} from './stil';
import {WeltNachtstrasse} from './welten';
import untertitelJson from '../phantomstau/untertitel.json';

/**
 * 60-Sekunden-Denkwürfel-Short („Phantomstau“):
 * Mischung aus WeltNachtstrasse (Autobahn-Alltag) und isometrischer 3D-Kreisbahn
 * mit 22 Autos und einer echten, rückwärts wandernden Stau-Welle (Sugiyama 2008).
 * Kein Leerlauf am Ende: volle Energie bis Frame ENDE.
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
const ENDE = Math.round((WZ[WZ.length - 1].endMs / 1000) * FPS) + 40; // ~60,1 s (1802 Frames)

const T = {
  rollt: bei('rollt'),
  unfall: bei('unfall'),
  baustelle: bei('baustelle'),
  warum: bei('warum'),
  experiment: bei('2008'), // Schnitt in 3D-Kreisbahn (f273)
  kreisbahn: bei('kreisbahn'),
  dreissig: bei('30'),
  trotzdem: bei('trotzdem'),
  reaktionszeit: bei('reaktionszeit'),
  bremst1: bei('bremst', 1),
  sekunde: bei('sekunde', 2),
  steht: bei('steht'),
  verrueckt: bei('verrückt'),
  stauwelle: bei('stauwelle'),
  zwanzigKmh: bei('20', 1),
  rueckwaerts: bei('rückwärts'),
  wenn: bei('wenn'),
  zwanzigMin: bei('20', 2),
  wie: bei('wie'),
  einzelnes: bei('einzelnes'),
  abstand: bei('abstand'),
  schluckt: bei('schluckt'),
  ende: ENDE,
};

const ein = (f: number, ab: number, d = 14) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});
const aus = (f: number, ab: number, d = 10) => interpolate(f, [ab, ab + d], [1, 0], clamp);
const glatt = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const K_TOTALE: IsoKamera = {ziel: [0, 0.2, 0], zoom: 112, winkel: Math.PI / 4, hoehe: 1.05};
const K_DETAIL: IsoKamera = {ziel: [2.4, 0.3, -1.6], zoom: 165, winkel: Math.PI / 4 + 0.25, hoehe: 0.72};
const K_OBEN: IsoKamera = {ziel: [0, 0.2, 0], zoom: 118, winkel: Math.PI / 4, hoehe: 2.1};

const mixKam = (a: IsoKamera, b: IsoKamera, t: number): IsoKamera => {
  const k = glatt(Math.max(0, Math.min(1, t)));
  return {
    ziel: [mix(a.ziel[0], b.ziel[0], k), mix(a.ziel[1], b.ziel[1], k), mix(a.ziel[2], b.ziel[2], k)],
    zoom: mix(a.zoom, b.zoom, k),
    winkel: mix(a.winkel ?? Math.PI / 4, b.winkel ?? Math.PI / 4, k),
    hoehe: mix(a.hoehe ?? 1.1, b.hoehe ?? 1.1, k),
  };
};

const kameraKreisBei = (f: number): IsoKamera => {
  if (f < T.reaktionszeit) {
    return {...K_TOTALE, zoom: mix(108, 118, ein(f, T.experiment, 120))};
  }
  if (f < T.verrueckt) {
    return mixKam(K_TOTALE, K_DETAIL, ein(f, T.reaktionszeit, 36));
  }
  if (f < T.wie) {
    return mixKam(K_DETAIL, K_OBEN, ein(f, T.verrueckt, 36));
  }
  return mixKam(K_OBEN, K_TOTALE, ein(f, T.wie, 45));
};

/* ───────────── 22 Autos auf 3D-Kreisbahn (Sugiyama-Experiment) ───────────── */

const ANZAHL = 22;
const R = 3.25;

export const KreisbahnSzene: React.FC<{f: number; k: IsoKamera}> = ({f, k}) => {
  // Stärke des Staus: 0 vor T.trotzdem, steigt ab T.trotzdem auf 1, wird ab T.schluckt auf 0 aufgelöst
  const stauAufbau = ein(f, T.trotzdem - 10, 90);
  const stauAbbau = ein(f, T.schluckt - 10, 85);
  const stau = Math.max(0, stauAufbau * (1 - stauAbbau));

  // Stau-Welle wandert RÜCKWÄRTS (negativer Winkel) ab T.bremst1
  const welleWinkel = -0.35 - Math.max(0, f - T.bremst1) * 0.011;

  // Vorwärtsfahrt aller Autos
  const basisWinkel = Math.max(0, f - T.experiment) * 0.016;

  // Grünes Ausgleichs-Auto ab T.einzelnes
  const gruenSicht = ein(f, T.einzelnes, 16);

  return (
    <MittelBuehne kamera={k}>
      {/* Dunkles Podest */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <cylinderGeometry args={[4.4, 4.6, 0.24, 64]} />
        <Ton farbe={M.dunkel} />
      </mesh>
      {/* Asphalt-Ring (Kreisbahn) */}
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[R - 0.55, R + 0.55, 72]} />
        <Ton farbe="#141B2E" />
      </mesh>
      {/* Gestrichelte Mittellinie */}
      {Array.from({length: 36}, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * R, -0.02, Math.sin(a) * R]} rotation={[-Math.PI / 2, 0, -a]}>
            <planeGeometry args={[0.05, 0.24]} />
            <Ton farbe={M.mittel} />
          </mesh>
        );
      })}

      {/* 22 Autos auf der Kreisbahn */}
      {Array.from({length: ANZAHL}, (_, i) => {
        const ideal = basisWinkel + (i / ANZAHL) * Math.PI * 2;
        // Abstand zum Stau-Zentrum (auf dem Kreis)
        const diff = Math.atan2(Math.sin(ideal - welleWinkel), Math.cos(ideal - welleWinkel));
        // Autos im Stau-Zentrum drängen sich zusammen und bremsen ab
        const inWelle = Math.exp(-(diff * diff) / 0.35) * stau;
        const winkel = ideal - Math.sin(diff) * 0.22 * stau;
        const x = Math.cos(winkel) * R;
        const z = Math.sin(winkel) * R;
        const istGruen = i === 0 && gruenSicht > 0.1;
        const bremst = inWelle > 0.32 && !istGruen;
        const farbe = istGruen ? M.gruen : bremst ? AKZENT : M.hell;
        const leucht = istGruen ? 0.55 : bremst ? 0.65 : 0;

        return (
          <group key={i} position={[x, 0.16, z]} rotation={[0, -winkel, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.32, 0.2, 0.52]} />
              <Ton farbe={farbe} leuchten={leucht} />
            </mesh>
            {/* Dach */}
            <mesh position={[0, 0.14, 0.03]} castShadow>
              <boxGeometry args={[0.26, 0.12, 0.28]} />
              <Ton farbe={istGruen ? M.gruen : bremst ? AKZENT : M.weiss} leuchten={leucht * 0.5} />
            </mesh>
            {/* Bremslichter */}
            {bremst ? (
              <mesh position={[0, 0.04, 0.27]}>
                <boxGeometry args={[0.26, 0.06, 0.03]} />
                <meshBasicMaterial color="#FF4B2B" />
              </mesh>
            ) : null}
          </group>
        );
      })}

      {/* Sichtbarer Korall-Wellenbogen bei T.stauwelle */}
      {stau > 0.15 && f >= T.verrueckt ? (
        <mesh position={[Math.cos(welleWinkel) * R, 0.04, Math.sin(welleWinkel) * R]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.7, 0.88, 32]} />
          <Ton farbe={AKZENT} leuchten={0.85} />
        </mesh>
      ) : null}
    </MittelBuehne>
  );
};

/* ───────────── Video-Komposition ───────────── */

const TON: Array<[SfxName, number, number]> = [
  ['click', T.unfall, 0.35],
  ['click', T.baustelle, 0.35],
  ['whoosh', T.experiment, 0.45],
  ['kAnstieg', T.bremst1, 0.35],
  ['vServo', T.verrueckt, 0.35],
  ['kLanden', T.schluckt, 0.45],
];

const Phantomstau: React.FC = () => {
  const f = useCurrentFrame();
  const istAutobahn = f < T.experiment;
  const k = kameraKreisBei(f);

  // Autobahn-Tempo in Phase 1: passt exakt zu WeltNachtstrasse tempo=0.22, Auto bleibt im Bild
  const autoZ = -(f * 0.22);

  // Projektions-Punkte für Callout-Schilder auf der 3D-Kreisbahn
  const ringPunkt = projiziereIso([R, 0.35, 0], k);
  const wellePos = -0.35 - Math.max(0, f - T.bremst1) * 0.011;
  const wellePunkt = projiziereIso([Math.cos(wellePos) * R, 0.4, Math.sin(wellePos) * R], k);
  const gruenWinkel = Math.max(0, f - T.experiment) * 0.016;
  const gruenPunkt = projiziereIso([Math.cos(gruenWinkel) * R, 0.45, Math.sin(gruenWinkel) * R], k);

  return (
    <AbsoluteFill style={{background: M.grund}}>
      {istAutobahn ? (
        <WeltNachtstrasse
          tempo={0.22}
          auto
          kamera={() => ({
            pos: [3.4, 3.3, autoZ + 11],
            ziel: [1.2, 0.6, autoZ - 8],
            fov: 40,
          })}
        />
      ) : (
        <KreisbahnSzene f={f} k={k} />
      )}

      {/* Phase 1: Durchgestrichene Gründe auf der Autobahn */}
      {istAutobahn && f >= T.unfall ? (
        <div style={{position: 'absolute', left: 80, top: 430, display: 'flex', gap: 18}}>
          <div style={{padding: '10px 22px', borderRadius: 12, background: 'rgba(14,20,36,0.88)', border: `2px solid ${AKZENT}`, fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: 34, color: HELL}}>
            Unfall <span style={{color: AKZENT}}>✕</span>
          </div>
          {f >= T.baustelle ? (
            <div style={{padding: '10px 22px', borderRadius: 12, background: 'rgba(14,20,36,0.88)', border: `2px solid ${AKZENT}`, fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: 34, color: HELL}}>
              Baustelle <span style={{color: AKZENT}}>✕</span>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Phase 2: 22 Autos · 230 m */}
      {!istAutobahn && f >= T.kreisbahn && f < T.reaktionszeit ? (
        <Schild punkt={ringPunkt} text="22 Autos · 230 m" richtung="links" laenge={150} />
      ) : null}

      {/* Phase 3: Reaktionszeit & Stehen */}
      {!istAutobahn && f >= T.sekunde && f < T.verrueckt ? (
        <Schild
          punkt={wellePunkt}
          text="Reaktionszeit ~1 s"
          akzent
          richtung={wellePunkt[0] < 540 ? 'rechts' : 'links'}
          laenge={150}
        />
      ) : null}

      {/* Große Zahl: 20 km/h rückwärts */}
      {!istAutobahn && f >= T.zwanzigKmh - 6 && f < T.wie ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            top: 230,
            opacity: ein(f, T.zwanzigKmh - 6, 12) * aus(f, T.wie - 10, 10),
          }}
        >
          <div style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 28, color: STAHL, letterSpacing: '0.08em'}}>
            STAU-WELLE WANDERT
          </div>
          <div style={{fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: 120, color: AKZENT, lineHeight: 0.96, letterSpacing: '-0.04em'}}>
            20 <span style={{fontSize: 48, color: HELL}}>km/h rückwärts</span>
          </div>
        </div>
      ) : null}

      {/* Phase 4: Grünes Auto löst die Welle auf */}
      {!istAutobahn && f >= T.einzelnes && f <= ENDE ? (
        <Schild
          punkt={gruenPunkt}
          text="Abstand = Stau weg"
          richtung={gruenPunkt[0] < 540 ? 'rechts' : 'links'}
          laenge={150}
        />
      ) : null}

      <TitelStart
        text={
          <>
            Warum du im Stau stehst, obwohl da <span style={{color: AKZENT}}>nichts</span> ist
          </>
        }
        bis={T.unfall}
      />

      <UntertitelWort
        captions={WZ}
        gross={['nichts', '22', '30', 'reaktionszeit', 'komplett', 'rückwärts', 'abstand']}
        unterstrichen={['stau', 'kreisbahn', 'stauwelle', 'phantomstau', 'bremswelle']}
      />

      <Audio src={staticFile('projekte/phantomstau/voiceover.wav')} />
      <Music src="musik/technik.wav" volume={0.18} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <SfxBei key={i} name={n} at={at} volume={v} /> : null))}
    </AbsoluteFill>
  );
};

const SfxBei: React.FC<{name: SfxName; at: number; volume: number}> = ({name, at, volume}) => (
  <Sfx name={name} at={at} volume={volume} />
);

export const phantomstau: Project[] = [
  {id: 'Phantomstau', component: Phantomstau, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
