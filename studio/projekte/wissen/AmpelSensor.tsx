import React from 'react';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, HELL, STAHL, clamp, outQuint, pulsBei} from './bausteine';
import {UntertitelWort} from './stil';
import {kamera2D, wortHelfer} from './takt';
import type {Station2D} from './takt';
import {Callout, EckTag, StatusChip} from './technik-bausteine';
import untertitelJson from '../ampel-sensor/untertitel.json';

/**
 * 60-Sekunden-Short auf Vorbild-Niveau („Wie die Ampel weiß, dass du da bist“):
 * - 6 stilistisch einheitliche Google-Flow-Szenenbilder
 * - 14 Kamera-Stationen + bildfeste Callouts im Kamera-Layer
 * - Sicherheitszonen strikt eingehalten (y 205..1460, x <= 950)
 * - Echter Ampel-Grün-Umschalter im Hook + Schaltkasten-Scan + 22 Mikro-Sounds
 */

const WZ = untertitelJson as Caption[];
const {bei, ende: ENDE} = wortHelfer(WZ, 15);

const T = {
  roten: bei('roten'),
  kein: bei('kein'),
  gruen1: bei('grün'),
  kamera: bei('kamera'),
  nicht: bei('nicht'),
  sensor: bei('sensor'),
  asphalt: bei('asphalt'),
  linien: bei('linien'),
  kupfer: bei('kupferspule'),
  schleife: bei('induktionsschleife'),
  strom: bei('strom'),
  magnetfeld1: bei('magnetfeld', 1),
  frequenz1: bei('frequenz'),
  stabil: bei('stabil'),
  schweres: bei('schweres'),
  metall: bei('metall'),
  wirbel: bei('wirbelströme'),
  induktivitaet: bei('induktivität'),
  messfrequenz: bei('messfrequenz'),
  steigt: bei('steigt'),
  erkennt: bei('erkennt'),
  um: bei('um.'),
  fahrraeder: bei('fahrräder'),
  carbon: bei('carbon'),
  mitten: bei('mitten'),
  nichts: bei('nichts'),
  ecke: bei('ecke'),
  staerksten: bei('stärksten'),
  ende: ENDE,
};

const ein = (f: number, ab: number, d = 12) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});
const aus = (f: number, ab: number, d = 10) => interpolate(f, [ab, ab + d], [1, 0], clamp);

const SZENEN = [
  {img: 'projekte/ampel-sensor/scene-01.jpeg', ab: 0},
  {img: 'projekte/ampel-sensor/scene-02.jpeg', ab: T.linien - 12},
  {img: 'projekte/ampel-sensor/scene-03.jpeg', ab: T.schweres - 8},
  {img: 'projekte/ampel-sensor/scene-04.jpeg', ab: T.messfrequenz - 8},
  {img: 'projekte/ampel-sensor/scene-05.jpeg', ab: T.fahrraeder - 8},
  {img: 'projekte/ampel-sensor/scene-06.jpeg', ab: T.ecke - 24},
];

const STATIONEN: Station2D[] = [
  {f: 0, b: {scale: 1.04, x: 0, y: 0}},
  {f: T.kamera - 10, b: {scale: 1.24, x: -20, y: 110}},
  {f: T.sensor - 6, b: {scale: 1.32, x: -20, y: -150}},
  {f: T.linien - 12, b: {scale: 1.04, x: 0, y: -30}},
  {f: T.kupfer, b: {scale: 1.26, x: -20, y: -210}},
  {f: T.magnetfeld1, b: {scale: 1.1, x: 10, y: -30}},
  // In scene-03 stark auf das X-Ray-Auto links zoomen, damit das zweite Auto rechts komplett rausgecroppt wird
  {f: T.schweres - 8, b: {scale: 1.82, x: 255, y: -120}},
  {f: T.wirbel, b: {scale: 1.92, x: 270, y: -150}},
  {f: T.messfrequenz - 8, b: {scale: 1.06, x: 30, y: 0}},
  {f: T.erkennt, b: {scale: 1.2, x: -50, y: 30}},
  {f: T.fahrraeder - 8, b: {scale: 1.04, x: 0, y: -30}},
  {f: T.mitten, b: {scale: 1.22, x: 15, y: -110}},
  {f: T.ecke - 24, b: {scale: 1.04, x: 0, y: -30}},
  {f: T.staerksten - 12, b: {scale: 1.16, x: 15, y: 20}},
];

const aktuelleSzene = (f: number) => {
  let idx = 0;
  for (let i = 1; i < SZENEN.length; i++) {
    if (f >= SZENEN[i].ab) idx = i;
  }
  return SZENEN[idx];
};

const TON: Array<[SfxName, number, number]> = [
  ['click', T.roten, 0.3],
  ['kPop', T.gruen1, 0.35],
  ['kFalsch', T.nicht, 0.4],
  ['kTick', T.asphalt, 0.35],
  ['whoosh', T.linien - 10, 0.45],
  ['vScan', T.kupfer, 0.35],
  ['vZap', T.strom, 0.3],
  ['kTick', T.magnetfeld1, 0.3],
  ['kTick', T.stabil, 0.25],
  ['whoosh', T.schweres - 8, 0.45],
  ['vZahnrad', T.metall, 0.3],
  ['vZap', T.wirbel, 0.35],
  ['kAnstieg', T.induktivitaet, 0.3],
  ['whoosh', T.messfrequenz - 8, 0.4],
  ['kDing', T.steigt, 0.45],
  ['kLanden', T.um, 0.4],
  ['vBlaettern', T.fahrraeder - 8, 0.35],
  ['kTick', T.carbon, 0.25],
  ['kFalsch', T.nichts, 0.35],
  ['whoosh', T.ecke - 24, 0.45],
  ['kAnstieg', T.ecke, 0.3],
  ['kLanden', T.staerksten, 0.45],
];

const AmpelSensor: React.FC = () => {
  const f = useCurrentFrame();
  const sz = aktuelleSzene(f);
  const cam = kamera2D(STATIONEN, f, 26);

  // Live-Messfrequenz in kHz (synchronisiert auf Schaltkasten & grüne Ecke)
  const autoFrequenz = interpolate(f, [T.induktivitaet, T.steigt + 10], [50.0, 51.6], clamp);
  const radEckeFreq = interpolate(f, [T.ecke - 14, T.ecke + 4], [50.1, 51.2], clamp);
  const freq =
    f < T.induktivitaet
      ? 50.0
      : f < T.fahrraeder - 8
        ? autoFrequenz
        : f < T.ecke - 14
          ? 50.1
          : radEckeFreq;

  const pulsSteigt = pulsBei(f, T.steigt);
  const pulsEcke = pulsBei(f, T.ecke + 2);
  const pulsWert = Math.max(pulsSteigt, pulsEcke);

  const titelRaus = aus(f, T.nicht - 4, 10);
  // Kamera?-Badge verschwindet sauber VOR dem Schnitt in scene-02
  const kameraFalsch = ein(f, T.kamera, 10) * aus(f, T.sensor - 12, 8);
  const kreuzT = ein(f, T.nicht, 10);

  // Grünes Umschalten der Ampel in scene-01 bei „Plötzlich springt sie auf Grün“
  const istSzene1 = f < T.linien - 12;
  const gruenGlow = istSzene1 ? ein(f, T.gruen1 - 4, 8) : 0;

  // In scene-05 Schleife etwas ruhiger/entsättigter darstellen („passiert nichts“)
  const istFahrradMitte = f >= T.fahrraeder - 8 && f < T.ecke - 24;
  const bildFilter = istFahrradMitte ? 'saturate(0.55) brightness(0.84)' : 'none';

  // Scan-Linie im Schaltkasten (scene-04)
  const istSchaltkasten = f >= T.messfrequenz - 8 && f < T.fahrraeder - 8;
  const scanX = interpolate(f, [T.messfrequenz - 8, T.fahrraeder - 8], [180, 620], clamp);

  return (
    <AbsoluteFill style={{background: '#070B14'}}>
      {/* Kamera-Layer: enthält Bild, Ampel-Grün-Overlay und bildfeste Callouts */}
      <AbsoluteFill
        style={{
          transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.scale})`,
          transformOrigin: '540px 960px',
        }}
      >
        <Img
          src={staticFile(sz.img)}
          style={{width: '100%', height: '100%', objectFit: 'cover', filter: bildFilter}}
        />

        {/* scene-01: Ampel springt bei T.gruen1 sichtbar von Rot auf Grün */}
        {gruenGlow > 0.01 ? (
          <>
            {/* Obere Ampel (Haupt-Ausleger) */}
            <div
              style={{
                position: 'absolute',
                left: 547,
                top: 676,
                width: 24,
                height: 24,
                borderRadius: 12,
                background: 'rgba(15,18,24,0.88)',
                opacity: gruenGlow,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 544,
                top: 722,
                width: 28,
                height: 28,
                borderRadius: 14,
                background: '#34D399',
                boxShadow: '0 0 28px 10px rgba(52,211,153,0.9)',
                opacity: gruenGlow,
              }}
            />
            {/* Untere Ampel am Mast */}
            <div
              style={{
                position: 'absolute',
                left: 744,
                top: 977,
                width: 22,
                height: 22,
                borderRadius: 11,
                background: 'rgba(15,18,24,0.88)',
                opacity: gruenGlow,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 742,
                top: 1012,
                width: 24,
                height: 24,
                borderRadius: 12,
                background: '#34D399',
                boxShadow: '0 0 22px 8px rgba(52,211,153,0.85)',
                opacity: gruenGlow,
              }}
            />
          </>
        ) : null}

        {/* scene-04: Animierter Scan-Puls über der Oszilloskop-Welle */}
        {istSchaltkasten ? (
          <div
            style={{
              position: 'absolute',
              left: scanX,
              top: 860,
              width: 4,
              height: 280,
              background: AKZENT,
              boxShadow: `0 0 24px 6px ${AKZENT}`,
              opacity: 0.75,
            }}
          />
        ) : null}

        {/* Mythos „Kamera? ✕“ direkt am Ampelmast in scene-01 */}
        {kameraFalsch > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              left: 340,
              top: 635,
              opacity: kameraFalsch,
              padding: '8px 20px',
              borderRadius: 12,
              background: 'rgba(14,20,36,0.92)',
              border: `3px solid ${AKZENT}`,
              fontFamily: 'Space Grotesk, sans-serif',
              fontWeight: 700,
              fontSize: 38,
              color: HELL,
            }}
          >
            Kamera?
            <svg width={170} height={60} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
              <line
                x1={8}
                y1={52}
                x2={8 + 150 * kreuzT}
                y2={52 - 44 * kreuzT}
                stroke={AKZENT}
                strokeWidth={9}
                strokeLinecap="round"
              />
            </svg>
          </div>
        ) : null}

        {/* Bildfeste Callouts direkt auf den echten Bauteilen im jeweiligen Flow-Bild */}
        <Callout punkt={[555, 1390]} text="Kupferspule" ab={T.kupfer} bis={T.schweres - 10} versatz={[45, -145]} akzent />
        <Callout punkt={[525, 960]} text="Magnetfeld" ab={T.magnetfeld1} bis={T.schweres - 10} versatz={[90, -140]} />
        <Callout punkt={[405, 1110]} text="Wirbelströme" ab={T.wirbel} bis={T.messfrequenz - 10} versatz={[35, -110]} akzent />
        <Callout punkt={[490, 1080]} text="Alu / Carbon" ab={T.carbon} bis={T.ecke - 26} versatz={[35, -180]} />
        <Callout punkt={[265, 1345]} text="Ecke = max. Feld" ab={T.ecke} versatz={[110, -135]} akzent />
      </AbsoluteFill>

      {/* Dezenter Verlaufs-Schutz oben & unten */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(7,11,20,0.75) 0%, rgba(7,11,20,0) 27%, rgba(7,11,20,0) 68%, rgba(7,11,20,0.88) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Sicherheitszone oben: y >= 205, x <= 950 */}
      <EckTag texte={['ILLUSTRATION']} top={205} />

      {titelRaus > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 130,
            top: 255,
            fontFamily: 'Space Grotesk, sans-serif',
            fontWeight: 700,
            fontSize: 66,
            lineHeight: 1.06,
            letterSpacing: '-0.025em',
            color: HELL,
            opacity: titelRaus,
            textShadow: '0 4px 24px rgba(0,0,0,0.65)',
          }}
        >
          Wie die Ampel weiß, dass <span style={{color: AKZENT}}>du</span> da bist
        </div>
      ) : null}

      {f >= T.frequenz1 ? (
        <StatusChip
          top={205}
          zustaende={[
            {text: 'LEERLAUF · FELD STABIL', ab: T.frequenz1},
            {text: 'AUTO ERKANNT → GRÜN', ab: T.wirbel, akzent: true},
            {text: 'FAHRRAD MITTE · ZU SCHWACH', ab: T.fahrraeder - 4},
            {text: 'RAND / ECKE → GRÜN!', ab: T.ecke, akzent: true},
          ]}
        />
      ) : null}

      {/* Kompaktes MessPanel mit right: 130 (bleibt sicher <= x 950) */}
      {f >= T.frequenz1 ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 130,
            top: 292,
            padding: '22px 28px 22px 38px',
            borderRadius: 24,
            background: 'rgba(10,15,28,0.88)',
            border: '2px solid #2A3654',
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{position: 'absolute', left: 0, top: 20, bottom: 20, width: 10, borderRadius: 5, background: AKZENT}} />
          <div style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 500, fontSize: 27, letterSpacing: '0.05em', color: STAHL}}>
            SCHWINGKREIS-FREQUENZ
          </div>
          <div
            style={{
              fontFamily: 'Inter, sans-serif',
              fontWeight: 800,
              fontSize: 78,
              letterSpacing: '-0.04em',
              fontVariantNumeric: 'tabular-nums',
              color: freq > 50.4 ? AKZENT : HELL,
              transform: `scale(${1 + pulsWert * 0.08})`,
              transformOrigin: 'right bottom',
            }}
          >
            {freq.toFixed(1).replace('.', ',')} kHz
          </div>
        </div>
      ) : null}

      {/* Untertitel sicher über y = 1480 */}
      <UntertitelWort
        captions={WZ}
        top={1360}
        gross={['nicht', 'asphalt', 'kupferspule', 'stabil', 'wirbelströme', 'steigt', 'nichts', 'ecke', 'stärksten']}
        unterstrichen={['induktionsschleife', 'magnetfeld', 'induktivität', 'schaltkasten']}
      />

      <Audio src={staticFile('projekte/ampel-sensor/voiceover.wav')} />
      <Music src="musik/technik.wav" volume={0.18} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <SfxBei key={i} name={n} at={at} volume={v} /> : null))}
    </AbsoluteFill>
  );
};

const SfxBei: React.FC<{name: SfxName; at: number; volume: number}> = ({name, at, volume}) => (
  <Sfx name={name} at={at} volume={volume} />
);

export const ampelSensor: Project[] = [
  {id: 'Ampel-Sensor', component: AmpelSensor, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
