import React, {useMemo} from 'react';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, HELL} from './bausteine';
import {projiziereIso} from './mittel';
import type {IsoKamera} from './mittel';
import {TitelStart} from './stil';
import {kameraStationen, wortHelfer} from './takt';
import type {Station3D} from './takt';
import {CYAN, Chip, Glimm, Matt, NACHT, PunchTafel, RasterBuehne, StoryHud, UntertitelLauf} from './leitstand';
import type {HudFeld} from './leitstand';
import untertitelJson from '../phantomstau/untertitel.json';

/**
 * Phantomstau im neuen Vorbild-Stil (Analyse 2026-11-29, app.engineering-Art):
 * EINE dunkle isometrische Welt – Autobahn vorn, Kreisbahn (Sugiyama 2008) dahinter –, Kamera fliegt zwischen beiden.
 * Story-HUD oben (Tempo, stehende Autos, Welle) + 22er-Raster, Etiketten-Chips an den Autos, zwei Punch-Tafeln,
 * Auszahlung am Schluss (Welle weg, Raster ruhig). Ton = bestehende Klon-Spur.
 */

const WZ = untertitelJson as Caption[];
const {bei, ende: ENDE} = wortHelfer(WZ, 15);

const T = {
  rollt: bei('rollt'),
  stelle: bei('stelle'),
  nichts: bei('nichts'),
  unfall: bei('unfall'),
  baustelle: bei('baustelle'),
  warum: bei('warum'),
  j2008: bei('2008'),
  autos22: bei('22'),
  m230: bei('230'),
  kreisbahn: bei('kreisbahn'),
  k30: bei('30'),
  ampel: bei('ampel'),
  spur: bei('spurverengung'),
  hindernis: bei('hindernis'),
  trotzdem: bei('trotzdem'),
  echter: bei('echter'),
  grund: bei('grund'),
  reaktion: bei('reaktionszeit'),
  bremst1: bei('bremst', 1),
  sekunde: bei('sekunde', 2),
  haerter: bei('härter'),
  steht: bei('steht'),
  verrueckt: bei('verrückt'),
  stauwelle: bei('stauwelle'),
  z20: bei('20', 1),
  rueckwaerts: bei('rückwärts'),
  wenn: bei('wenn'),
  nichts2: bei('nichts', 2),
  bremstDu: bei('bremst', 4),
  minuten: bei('minuten'),
  wie: bei('wie', 3), // 1. und 2. Treffer sind „wieder“
  phantom: bei('phantomstau'),
  einzelnes: bei('einzelnes'),
  abstand: bei('abstand'),
  schluckt: bei('schluckt'),
  weg: bei('weg'),
};

/* ───────────── Hilfen ───────────── */

const sm = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / Math.max(1, b - a)));
  return t * t * (3 - 2 * t);
};
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mischFarbe = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('');
};
const zufall = (i: number, n: number) => {
  const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const AUTO_L = 0.44;
const MIN_ABSTAND = 0.54;
const WEISS = '#D7DDEA';
const GRUEN = '#5FD39A';

/** Bremsstärke 0..1 eines Autos im Abstand d zur Wellenmitte. */
const bremsung = (d: number, stau: number, sigma: number) => stau * Math.exp(-(d * d) / (sigma * sigma));

/* ───────────── Verkehrsmodell (deterministisch, je Frame vorberechnet) ───────────── */

type Zustand = {basis: number; welle: number; stau: number};

/** Integriert Fahrzeug- und Wellengeschwindigkeit Frame für Frame. */
const integriere = (n: number, start: Zustand, rate: (f: number) => {v: number; w: number}, stau: (f: number) => number): Zustand[] => {
  const out: Zustand[] = [];
  let b = start.basis;
  let w = start.welle;
  for (let f = 0; f <= n + 2; f++) {
    out.push({basis: b, welle: w, stau: stau(f)});
    const r = rate(f);
    b += r.v;
    w += r.w;
  }
  return out;
};

/** Positionen aller Autos auf einer geschlossenen Bahn der Länge L (Abstand-Regel: nie ineinander). */
const positionen = (z: Zustand, anzahl: number, L: number, sigma: number, k: number, gruen?: {i: number; lag: number}) => {
  const raw = Array.from({length: anzahl}, (_, i) => {
    const ideal = z.basis + (i * L) / anzahl;
    let d = ideal - z.welle;
    d = d - L * Math.round(d / L);
    let p = ideal - k * z.stau * d * Math.exp(-(d * d) / (sigma * sigma));
    if (gruen && gruen.i === i) p -= gruen.lag;
    return {p, d: d, b: gruen && gruen.i === i ? 0 : bremsung(d, z.stau, sigma)};
  });
  // Abstand erzwingen: von vorn nach hinten, zweimal ringsum
  for (let pass = 0; pass < 2; pass++) {
    for (let j = anzahl - 1; j >= 0; j--) {
      const i = j;
      const vor = (i + 1) % anzahl;
      const pVor = raw[vor].p + (vor === 0 ? L : 0);
      if (raw[i].p > pVor - MIN_ABSTAND) raw[i].p = pVor - MIN_ABSTAND;
    }
  }
  return raw;
};

/* Autobahn: entlang x, z = 0,35 (unsere Fahrtrichtung) */
const HW_N = 40;
const HW_L = HW_N * 1.4;
const HW_SIGMA = 1.9;
const HW_K = 0.62;
const DU = 20;
const HW_V = 0.04;

/* Kreisbahn: Mitte (0, −11), Radius 4,5 */
const RING_M: [number, number] = [0, -11];
const RING_R = 4.5;
const RING_N = 22;
const RING_L = 2 * Math.PI * RING_R;
const RING_SIGMA = 1.7;
const RING_K = 0.62;

const autobahnZustaende = () => {
  // Phase 1 (0 … 2008): DU steckt in der Welle, die rückwärts wegläuft
  // Phase 2 (ab „Wenn“): neue Welle vor DU; ab „schluckt“ löst sie sich am grünen Auto auf.
  const v = HW_V;
  const w = -0.667 * v;
  const startBasis = -4 - (DU * HW_L) / HW_N;
  // Phase 1 langsamer, damit DU bis „rollt“ wirklich steht
  const v1 = (f: number) => 0.012 + (HW_V - 0.012) * sm(T.rollt - 12, T.stelle + 20, f);
  const p1 = integriere(T.wenn + 1, {basis: startBasis, welle: -4 + 0.5, stau: 1}, (f) => ({v: v1(f), w: -0.667 * v1(f)}), () => 1);
  const ankunft = 70; // Frames bis DU die neue Welle erreicht
  const p2Start: Zustand = {basis: startBasis, welle: -4 + (v - w) * ankunft, stau: 1};
  const p2 = integriere(ENDE - T.wenn + 2, p2Start, () => ({v, w}), (f) => 1 - sm(T.schluckt - T.wenn, T.weg + 6 - T.wenn, f));
  return (f: number): Zustand => (f < T.wenn ? p1[Math.max(0, f)] : p2[f - T.wenn]);
};

const ringZustaende = () => {
  const rate = (f: number) => {
    // Einführung zügig, im Mechanismus langsam (ein Auto pro ~2,7 s), danach Welle sichtbar rückwärts
    const v = f < T.reaktion ? 0.026 : f < T.verrueckt ? 0.0095 + (0.026 - 0.0095) * (1 - sm(T.reaktion, T.reaktion + 30, f)) : 0.0095 + (0.03 - 0.0095) * sm(T.verrueckt, T.verrueckt + 25, f);
    return {v, w: -0.667 * v};
  };
  const stau = (f: number) => {
    if (f < T.trotzdem) return 0;
    if (f < T.grund) return sm(T.trotzdem, T.echter + 15, f);
    if (f < T.bremst1) return 1 - sm(T.grund, T.reaktion, f); // zurückgespult
    if (f < T.sekunde) return 0.22 * sm(T.bremst1, T.bremst1 + 10, f);
    if (f < T.haerter) return 0.22 + 0.25 * sm(T.sekunde, T.sekunde + 12, f);
    if (f < T.steht) return 0.47 + 0.3 * sm(T.haerter - 10, T.haerter + 8, f);
    return 0.77 + 0.23 * sm(T.steht - 8, T.steht + 6, f);
  };
  const z = integriere(ENDE, {basis: 0, welle: 0.6, stau: 0}, rate, stau);
  return (f: number) => z[Math.max(0, Math.min(z.length - 1, f))];
};

/* Grünes Auto (Phase 2): das Auto, das bei „schluckt“ die Welle erreicht */
const gruenIndex = (() => {
  const v = HW_V;
  const w = -0.667 * v;
  const dt = T.schluckt - (T.wenn + 70);
  const n = Math.round(((v - w) * dt) / (HW_L / HW_N));
  return (((DU - n + 1) % HW_N) + HW_N) % HW_N;
})();

const hwAuto = (p: number) => {
  const x = p - HW_L * Math.round(p / HW_L);
  return x;
};

/* ───────────── Kulisse ───────────── */

const BLOECKE = Array.from({length: 170}, (_, i) => {
  const x = -26 + zufall(i, 1) * 52;
  const z = -26 + zufall(i, 2) * 38;
  const h = 0.25 + zufall(i, 3) ** 2.2 * 2.6;
  return {x, z, h, w: 0.6 + zufall(i, 4) * 1.3, t: 0.6 + zufall(i, 5) * 1.3, licht: zufall(i, 6) > 0.86};
}).filter((b) => Math.abs(b.z) > 2 && Math.hypot(b.x - RING_M[0], b.z - RING_M[1]) > RING_R + 2.2 && !(b.z < -1 && b.z > -5 && Math.abs(b.x) < 2));

const Kulisse: React.FC = () => (
  <>
    {BLOECKE.map((b, i) => (
      <group key={i} position={[b.x, b.h / 2 - 0.3, b.z]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[b.w, b.h, b.t]} />
          <Matt farbe={i % 3 === 0 ? NACHT.blockHell : NACHT.block} />
        </mesh>
        {b.licht ? (
          <mesh position={[0, b.h / 2 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[b.w * 0.7, 0.06]} />
            <Glimm farbe={CYAN} staerke={0.9} />
          </mesh>
        ) : null}
      </group>
    ))}
    {/* Zufahrt Autobahn → Kreisbahn */}
    <mesh position={[0, -0.27, -3.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[0.8, 4.2]} />
      <Matt farbe="#121A30" />
    </mesh>
  </>
);

const Autobahn: React.FC = () => (
  <group>
    <mesh position={[0, -0.27, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[120, 1.7]} />
      <Matt farbe="#111A30" />
    </mesh>
    {[-0.82, 0.82].map((z) => (
      <mesh key={z} position={[0, -0.25, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[120, 0.045]} />
        <Glimm farbe={CYAN} staerke={0.7} />
      </mesh>
    ))}
    {Array.from({length: 60}, (_, i) => (
      <mesh key={i} position={[-60 + i * 2, -0.255, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.7, 0.04]} />
        <Matt farbe="#3A4A70" />
      </mesh>
    ))}
  </group>
);

const Ringbahn: React.FC = () => (
  <group position={[RING_M[0], 0, RING_M[1]]}>
    <mesh position={[0, -0.27, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <ringGeometry args={[RING_R - 0.6, RING_R + 0.6, 96]} />
      <Matt farbe="#111A30" />
    </mesh>
    {[RING_R - 0.62, RING_R + 0.62].map((r) => (
      <mesh key={r} position={[0, -0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[r - 0.025, r + 0.025, 128]} />
        <Glimm farbe={CYAN} staerke={0.7} />
      </mesh>
    ))}
    <mesh position={[0, -0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[RING_R - 0.65, 64]} />
      <Matt farbe="#0C1325" />
    </mesh>
  </group>
);

/** Auto als Block; Farbe nach Bremsstärke, Bremslichter ab b > 0.3. */
const Auto: React.FC<{x: number; z: number; rot: number; b: number; art?: 'du' | 'gruen' | 'normal'}> = ({x, z, rot, b, art = 'normal'}) => {
  const grund = art === 'du' ? CYAN : art === 'gruen' ? GRUEN : WEISS;
  const farbe = art === 'normal' ? mischFarbe(WEISS, AKZENT, Math.min(1, b * 1.35)) : grund;
  const leucht = art === 'normal' ? Math.min(0.75, b * 0.9) : art === 'du' ? 0.55 : 0.6;
  return (
    <group position={[x, -0.1, z]} rotation={[0, rot, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[AUTO_L, 0.2, 0.3]} />
        <Matt farbe={farbe} leuchten={leucht} />
      </mesh>
      <mesh position={[-0.03, 0.15, 0]} castShadow>
        <boxGeometry args={[0.24, 0.12, 0.26]} />
        <Matt farbe={farbe} leuchten={leucht * 0.6} />
      </mesh>
      {b > 0.3 ? (
        <mesh position={[-AUTO_L / 2 - 0.01, 0.02, 0]}>
          <boxGeometry args={[0.03, 0.06, 0.26]} />
          <Glimm farbe="#FF4B2B" staerke={1.2 + b * 1.6} />
        </mesh>
      ) : (
        <mesh position={[AUTO_L / 2 + 0.01, 0.0, 0]}>
          <boxGeometry args={[0.02, 0.05, 0.24]} />
          <Glimm farbe="#FFF4D6" staerke={0.8} />
        </mesh>
      )}
    </group>
  );
};

/* ───────────── Video ───────────── */

const TON: Array<[SfxName, number, number]> = [
  ['kTick', T.rollt, 0.3],
  ['kPop', T.unfall, 0.32],
  ['kPop', T.baustelle, 0.32],
  ['whoosh', T.j2008 - 6, 0.4],
  ['kTick', T.autos22, 0.3],
  ['kTick', T.m230, 0.3],
  ['kTick', T.k30, 0.3],
  ['kPop', T.ampel, 0.28],
  ['kPop', T.spur, 0.28],
  ['kPop', T.hindernis, 0.28],
  ['kAnstieg', T.trotzdem, 0.32],
  ['swipeOut', T.grund, 0.35],
  ['kTick', T.bremst1, 0.3],
  ['kTick', T.sekunde, 0.32],
  ['kTick', T.haerter, 0.34],
  ['kDing', T.steht, 0.4],
  ['vServo', T.verrueckt, 0.32],
  ['impact', T.rueckwaerts, 0.38],
  ['whoosh', T.wenn - 4, 0.38],
  ['kTick', T.bremstDu, 0.3],
  ['impact', T.minuten - 4, 0.36],
  ['kPop', T.einzelnes, 0.3],
  ['kTick', T.abstand, 0.3],
  ['kErfolg', T.weg, 0.4],
];

export const PhantomstauWelt: React.FC<{cover?: boolean; standbild?: number}> = ({cover = false, standbild}) => {
  const jetzt = useCurrentFrame();
  const f = standbild ?? jetzt;
  const hw = useMemo(autobahnZustaende, []);
  const ring = useMemo(ringZustaende, []);

  const aufAutobahn = f < T.j2008 + 20 || f >= T.wenn - 10;
  const gruenAktiv = f >= T.einzelnes - 4;
  const gruenLag = gruenAktiv ? 0.45 * sm(T.einzelnes, T.abstand, f) : 0;

  const hwAutos = (g: number) => positionen(hw(g), HW_N, HW_L, HW_SIGMA, HW_K, g >= T.einzelnes - 4 ? {i: gruenIndex, lag: 0.45 * sm(T.einzelnes, T.abstand, g)} : undefined);
  const ringAutos = (g: number) => positionen(ring(g), RING_N, RING_L, RING_SIGMA, RING_K);

  const hwJetzt = hwAutos(f);
  const hwVorher = hwAutos(Math.max(0, f - 1));
  const ringJetzt = ringAutos(f);
  const ringVorher = ringAutos(Math.max(0, f - 1));

  const duX = hwAuto(hwJetzt[DU].p);
  const gruenX = hwAuto(hwJetzt[gruenIndex].p);
  const hwWelleX = hwAuto(hw(f).welle);

  const ringPunkt = (s: number, y = 0): [number, number, number] => {
    const a = s / RING_R;
    return [RING_M[0] + Math.cos(a) * RING_R, y, RING_M[1] + Math.sin(a) * RING_R];
  };
  const ringWelle = ringPunkt(ring(f).welle);

  /* Kamera-Stationen (Ziele teils live: DU, Welle, grünes Auto) */
  const W0 = Math.PI / 4;
  const zielWelleRing = (g: number): [number, number, number] => ringPunkt(ring(g).welle);
  const kStart: IsoKamera = {ziel: [duX + 0.9, 0, 0.3], zoom: 150, winkel: W0 + 0.35, hoehe: 0.78};
  const stationen: Station3D[] = [
    {f: 0, k: kStart},
    {f: T.stelle - 6, k: {ziel: [duX + 2.6, 0, 0.2], zoom: 128, winkel: W0 + 0.3, hoehe: 0.85}},
    {f: T.warum, k: {ziel: [duX + 1.5, 0, -3], zoom: 72, winkel: W0 + 0.1, hoehe: 1.35}},
    {f: T.j2008, k: {ziel: [RING_M[0], 0, RING_M[1] + 0.5], zoom: 92, winkel: W0, hoehe: 1.25}},
    {f: T.kreisbahn, k: {ziel: [RING_M[0], 0, RING_M[1] + 0.5], zoom: 98, winkel: W0 - 0.25, hoehe: 1.15}},
    {f: T.ampel - 6, k: {ziel: [RING_M[0], 0, RING_M[1] + 0.3], zoom: 104, winkel: W0 - 0.1, hoehe: 0.95}},
    {f: T.trotzdem, k: {ziel: zielWelleRing(T.echter).map((v, i) => (i === 1 ? 0 : RING_M[i === 0 ? 0 : 1] * 0.5 + v * 0.5)) as [number, number, number], zoom: 118, winkel: W0 + 0.05, hoehe: 1.0}},
    {f: T.grund, k: {ziel: zielWelleRing(f), zoom: 175, winkel: W0 + 0.35, hoehe: 0.72}},
    {f: T.haerter, k: {ziel: zielWelleRing(f), zoom: 195, winkel: W0 + 0.45, hoehe: 0.68}},
    {f: T.verrueckt, k: {ziel: [RING_M[0], 0, RING_M[1]], zoom: 96, winkel: W0, hoehe: 2.3}},
    {f: T.rueckwaerts - 8, k: {ziel: [RING_M[0] - 1.2, 0, RING_M[1] - 1.2], zoom: 92, winkel: W0, hoehe: 2.3}},
    {f: T.wenn - 6, k: {ziel: [duX + 1.6, 0, 0.3], zoom: 138, winkel: W0 + 0.35, hoehe: 0.82}},
    {f: T.minuten - 10, k: {ziel: [duX + 0.6, 0, 0.6], zoom: 112, winkel: W0 + 0.3, hoehe: 0.9}},
    {f: T.wie, k: {ziel: [(hwWelleX + gruenX) / 2 - 0.5, 0, -0.6], zoom: 96, winkel: W0 + 0.25, hoehe: 1.0}},
    {f: T.abstand - 10, k: {ziel: [gruenX + 0.8, 0, -0.4], zoom: 150, winkel: W0 + 0.35, hoehe: 0.8}},
    {f: T.weg - 4, k: {ziel: [gruenX + 1.8, 0, -0.2], zoom: 132, winkel: W0 + 0.35, hoehe: 0.8}},
  ];
  const k = kameraStationen(stationen, f, 34);
  const pj = (p: [number, number, number]) => projiziereIso(p, k);

  /* Szenenwerte für HUD */
  const tempo = (jetzt: number, vorher: number, nenn: number, v: number) => Math.min(nenn, Math.max(0, Math.round(((jetzt - vorher) / v) * nenn)));
  const hwNach = f === T.wenn ? hwAutos(f + 1) : null;
  const duRoh = hwNach ? tempo(hwNach[DU].p, hwJetzt[DU].p, 100, HW_V) : tempo(hwJetzt[DU].p, hwVorher[DU].p, 100, HW_V);
  const duKmh = f < T.rollt ? 0 : duRoh;
  const stehenRing = ringJetzt.filter((a) => a.b > 0.8).length;
  const zellenFarbe = (b: number, art?: 'gruen' | 'du') => (art === 'gruen' ? GRUEN : art === 'du' ? CYAN : b > 0.75 ? AKZENT : b > 0.3 ? mischFarbe('#3A4A70', AKZENT, 0.6) : '#3A4A70');

  let hud: {ort: string; felder: HudFeld[]; zellen: string[]; label: string};
  if (f < T.j2008 + 8) {
    hud = {
      ort: 'AUTOBAHN · HEUTE',
      felder: [
        {label: 'DEIN TEMPO', wert: String(duKmh), einheit: 'km/h', punkt: duKmh < 20 ? 'warn' : 'an', farbe: duKmh < 20 ? AKZENT : HELL},
        {label: 'URSACHE', wert: f < T.nichts ? '?' : 'KEINE', punkt: f < T.nichts ? 'aus' : 'warn', farbe: f < T.nichts ? HELL : AKZENT, seit: T.nichts},
      ],
      label: 'AUTOS UM DICH',
      zellen: Array.from({length: 22}, (_, j) => {
        const i = (DU - 11 + j + HW_N) % HW_N;
        return zellenFarbe(hwJetzt[i].b, i === DU ? 'du' : undefined);
      }),
    };
  } else if (f < T.wenn - 10) {
    const welleAn = f >= T.verrueckt;
    hud = {
      ort: 'KREISBAHN · 2008 · 230 M',
      felder: welleAn
        ? [
            {label: 'STEHEN', wert: String(stehenRing), einheit: 'von 22', punkt: 'warn', farbe: AKZENT},
            {label: 'STAU-WELLE', wert: f >= T.z20 ? '← 20' : '←', einheit: 'km/h', punkt: 'warn', farbe: AKZENT, seit: T.z20},
          ]
        : [
            {label: 'SOLL-TEMPO', wert: f >= T.k30 ? '30' : '—', einheit: 'km/h', punkt: 'an', seit: T.k30},
            {label: 'STEHEN', wert: String(stehenRing), einheit: 'von 22', punkt: stehenRing > 0 ? 'warn' : 'aus', farbe: stehenRing > 0 ? AKZENT : HELL, seit: T.steht},
          ],
      zellen: ringJetzt.map((a) => zellenFarbe(a.b)),
      label: f >= T.autos22 ? '22 AUTOS' : '',
    };
  } else {
    const weg = f >= T.weg - 6;
    hud = {
      ort: 'AUTOBAHN · HEUTE',
      felder: [
        {label: 'DEIN TEMPO', wert: String(duKmh), einheit: 'km/h', punkt: duKmh < 20 ? 'warn' : 'an', farbe: duKmh < 20 ? AKZENT : HELL},
        weg
          ? {label: 'STAU-WELLE', wert: 'WEG', punkt: 'an', farbe: GRUEN, seit: T.weg - 6}
          : {label: 'STAU-WELLE', wert: '← 20', einheit: 'km/h', punkt: 'warn', farbe: AKZENT},
      ],
      label: 'AUTOS UM DICH',
      zellen: Array.from({length: 22}, (_, j) => {
        const mitte = f >= T.wie ? gruenIndex + 6 : DU;
        const i = (mitte - 11 + j + HW_N * 2) % HW_N;
        return zellenFarbe(hwJetzt[i].b, i === gruenIndex && gruenAktiv ? 'gruen' : i === DU ? 'du' : undefined);
      }),
    };
  }

  /* Geisterspur der Welle (ab „verrückt“ auf der Kreisbahn, ab „Wenn“ auf der Autobahn) */
  const spurRing = f >= T.verrueckt && f < T.wenn ? [1, 2, 3, 4, 5].map((n) => f - n * 14).filter((g) => g >= T.verrueckt) : [];
  const spurHw = f >= T.wenn + 20 && f < T.schluckt ? [1, 2, 3, 4].map((n) => f - n * 14).filter((g) => g >= T.wenn + 20) : [];

  /* Chips der Kettenreaktion: jeweils das Auto, das gerade in der Wellenmitte ist */
  const mitteAuto = (g: number) => {
    const z = ringAutos(g);
    let best = 0;
    z.forEach((a, i) => {
      if (Math.abs(a.d) < Math.abs(z[best].d)) best = i;
    });
    return best;
  };
  const ketten = useMemo(
    () => [
      {ab: T.bremst1 + 4, bis: T.sekunde - 6, i: mitteAuto(T.bremst1 + 4), text: 'BREMST LEICHT', art: 'hell' as const},
      {ab: T.sekunde, bis: T.haerter - 6, i: mitteAuto(T.sekunde), text: '+1 S · STÄRKER', art: 'warn' as const},
      {ab: T.haerter, bis: T.steht - 6, i: mitteAuto(T.haerter), text: '+2 S · HÄRTER', art: 'warn' as const},
      {ab: T.steht, bis: T.verrueckt + 6, i: mitteAuto(T.steht), text: '0 KM/H · STEHT', art: 'warn' as const},
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const chipX1 = useMemo(() => hwAuto(hwAutos(T.stelle)[DU].p) + 3.2, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AbsoluteFill style={{background: NACHT.grund}}>
      <RasterBuehne kamera={k}>
        <Kulisse />
        <Autobahn />
        <Ringbahn />

        {/* Autobahn: unsere Richtung */}
        {aufAutobahn
          ? hwJetzt.map((a, i) => <Auto key={`h${i}`} x={hwAuto(a.p)} z={0.38} rot={0} b={a.b} art={i === DU ? 'du' : i === gruenIndex && gruenAktiv ? 'gruen' : 'normal'} />)
          : null}
        {/* Gegenfahrbahn: frei fließend */}
        {aufAutobahn
          ? Array.from({length: 18}, (_, i) => <Auto key={`g${i}`} x={hwAuto(30 - f * 0.05 - i * 3.1 + zufall(i, 9))} z={-0.4} rot={Math.PI} b={0} />)
          : null}

        {/* Kreisbahn: 22 Autos */}
        {ringJetzt.map((a, i) => {
          const ang = a.p / RING_R;
          const [x, , z] = ringPunkt(a.p);
          return <Auto key={`r${i}`} x={x} z={z} rot={-ang - Math.PI / 2} b={a.b} />;
        })}

        {/* Wellenmarke + Geisterspur */}
        {ring(f).stau > 0.5 && f >= T.verrueckt && f < T.wenn ? (
          <mesh position={[ringWelle[0], -0.2, ringWelle[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.85, 1.0, 48]} />
            <Glimm farbe={AKZENT} staerke={1.4} />
          </mesh>
        ) : null}
        {spurRing.map((g, n) => {
          const p = ringPunkt(ring(g).welle);
          return (
            <mesh key={`sr${g}`} position={[p[0], -0.22, p[2]]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.85, 0.92, 48]} />
              <meshBasicMaterial color={AKZENT} transparent opacity={0.5 - n * 0.09} toneMapped={false} />
            </mesh>
          );
        })}
        {spurHw.map((g, n) => (
          <mesh key={`sh${g}`} position={[hwAuto(hw(g).welle), -0.22, 0.38]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.75, 0.82, 48]} />
            <meshBasicMaterial color={AKZENT} transparent opacity={0.5 - n * 0.11} toneMapped={false} />
          </mesh>
        ))}
      </RasterBuehne>

      {cover ? null : (
        <>
      {/* ── Etiketten ── */}
      <Chip punkt={pj([duX, 0.25, 0.38])} text="DU" art="cyan" ab={0} bis={T.stelle - 4} hoch={70} />
      <Chip punkt={pj([chipX1, 0, -1.5])} text="UNFALL" art="aus" ab={T.unfall - 2} bis={T.warum} hoch={130} />
      <Chip punkt={pj([chipX1 + 2.2, 0, -1.5])} text="BAUSTELLE" art="aus" ab={T.baustelle - 2} bis={T.warum} hoch={130} />

      <Chip punkt={pj(ringPunkt(RING_L * 0.12, 0.2))} text="22 AUTOS" art="hell" ab={T.autos22} bis={T.k30 - 4} hoch={110} />
      <Chip punkt={pj(ringPunkt(RING_L * 0.62, 0))} text="230 M" art="cyan" ab={T.m230} bis={T.k30 - 4} hoch={90} />
      <Chip punkt={pj(ringPunkt(RING_L * 0.05, 0))} text="AMPEL" art="aus" ab={T.ampel} bis={T.trotzdem} hoch={100} />
      <Chip punkt={pj(ringPunkt(RING_L * 0.38, 0))} text="ENGSTELLE" art="aus" ab={T.spur} bis={T.trotzdem} hoch={100} seite="rechts" />
      <Chip punkt={pj(ringPunkt(RING_L * 0.7, 0))} text="HINDERNIS" art="aus" ab={T.hindernis} bis={T.trotzdem} hoch={100} />
      <Chip punkt={pj(zielWelleRing(T.grund))} text="◀◀ ZURÜCKGESPULT" art="cyan" ab={T.grund} bis={T.bremst1 - 2} hoch={170} />

      {ketten.map((c) => {
        const [x, , z] = ringPunkt(ringJetzt[c.i].p, 0.2);
        return <Chip key={c.text} punkt={pj([x, 0.2, z])} text={c.text} art={c.art} ab={c.ab} bis={c.bis} hoch={120} />;
      })}

      <Chip punkt={pj([duX, 0.25, 0.38])} text="DU" art="cyan" ab={T.wenn} bis={T.minuten - 12} hoch={80} />
      <Chip punkt={pj([gruenX, 0.25, 0.38])} text="HÄLT TEMPO" art="gruen" ab={T.einzelnes} bis={T.abstand - 2} hoch={110} />
      <Chip punkt={pj([gruenX + 0.6, 0.1, 0.38])} text="ABSTAND" art="gruen" ab={T.abstand} bis={ENDE} hoch={120} />

      {/* ── Punch-Tafeln ── */}
      <PunchTafel text={'RÜCKWÄRTS'} ab={T.rueckwaerts - 2} bis={T.wenn - 12} top={430} farbe={AKZENT} klein="~20 KM/H GEGEN DIE FAHRTRICHTUNG" />
      <PunchTafel text={'VOR 20\nMINUTEN'} ab={T.minuten - 8} bis={T.wie - 4} top={1080} />

      {f < T.nichts + 12 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 380, height: 300, background: 'linear-gradient(180deg, rgba(10,15,30,0) 0%, rgba(10,15,30,0.82) 30%, rgba(10,15,30,0.82) 70%, rgba(10,15,30,0) 100%)', opacity: 1 - sm(T.nichts, T.nichts + 12, f)}} />
      ) : null}

      {/* Richtung: Autos vorwärts, Welle rückwärts */}
      <Chip punkt={pj(ringPunkt(ringJetzt[(mitteAuto(T.stauwelle) + 6) % RING_N].p, 0.2))} text="AUTOS →  VORWÄRTS" art="hell" ab={T.verrueckt + 24} bis={T.rueckwaerts - 4} hoch={110} seite="links" />
      <Chip punkt={pj([ringWelle[0], 0.2, ringWelle[2]])} text="WELLE ←  RÜCKWÄRTS" art="warn" ab={T.stauwelle} bis={T.rueckwaerts - 4} hoch={150} seite="rechts" />

      {/* Auszahlung: 22 Autos springen auf Grün */}
      {f >= T.schluckt - 4 ? (
        <div style={{position: 'absolute', left: 90, right: 90, top: 1130, padding: '18px 24px 22px', borderRadius: 16, background: 'rgba(10,15,30,0.9)', border: `2px solid ${f >= T.weg ? GRUEN : AKZENT}`, opacity: sm(T.schluckt - 4, T.schluckt + 6, f), fontFamily: 'JetBrains Mono, monospace'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
            <div style={{fontSize: 28, fontWeight: 700, letterSpacing: '0.1em', color: '#8E9AB6'}}>STEHENDE AUTOS</div>
            <div style={{fontFamily: 'Inter, sans-serif', fontWeight: 900, fontSize: 64, color: f >= T.weg ? GRUEN : AKZENT, transform: `scale(${1 + 0.12 * (f >= T.weg && f < T.weg + 10 ? Math.sin(((f - T.weg) / 10) * Math.PI) : 0)})`}}>{f >= T.weg ? '0' : String(hwJetzt.filter((a) => a.b > 0.3).length)}</div>
          </div>
          <div style={{display: 'flex', gap: 6, marginTop: 12}}>
            {Array.from({length: 22}, (_, j) => {
              const i = (gruenIndex + 6 - 11 + j + HW_N * 2) % HW_N;
              const c = f >= T.weg + Math.abs(j - 11) * 0.6 ? GRUEN : hwJetzt[i].b > 0.3 ? AKZENT : '#3A4A70';
              return <div key={j} style={{flex: 1, height: 44, borderRadius: 5, background: c, boxShadow: c === GRUEN ? `0 0 10px ${GRUEN}88` : 'none'}} />;
            })}
          </div>
        </div>
      ) : null}

      <StoryHud ort={hud.ort} felder={hud.felder} zellen={hud.zellen} zellenLabel={hud.label} />

      <TitelStart
        text={
          <>
            Warum du im Stau stehst, obwohl da <span style={{color: AKZENT}}>nichts</span> ist
          </>
        }
        bis={T.nichts}
        top={450}
      />

      <UntertitelLauf captions={WZ} pausen={[[T.rueckwaerts - 2, T.wenn - 12], [T.minuten - 8, T.wie - 4]]} farbig={['nichts', 'reaktionszeit', 'stauwelle', 'rückwärts', 'abstand', 'weg', 'phantomstau']} />

      <Audio src={staticFile('projekte/phantomstau/voiceover.wav')} />
      <Music src="musik/technik.wav" volume={0.18} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <Sfx key={i} name={n} at={at} volume={v} /> : null))}
        </>
      )}
    </AbsoluteFill>
  );
};

export const phantomstauWelt: Project[] = [
  {id: 'Phantomstau-Welt', component: PhantomstauWelt, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
