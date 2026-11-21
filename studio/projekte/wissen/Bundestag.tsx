import React, {useLayoutEffect, useMemo, useRef} from 'react';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Color, InstancedMesh, Matrix4, Quaternion, Vector3} from 'three';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, HELL, STAHL, clamp, outQuint, pulsBei} from './bausteine';
import {M, MittelBuehne, projiziereIso} from './mittel';
import type {IsoKamera} from './mittel';
import {TitelStart, UntertitelWort} from './stil';
import untertitelJson from '../bundestag/untertitel.json';

/**
 * Bundestag v2 „Gewonnen. Und trotzdem draußen.“ (2026-11-15), Mittelding-Look. Held: das Halbrund aus Sitzen.
 * Hook: 23 leere Ringe. Dann 598 → 736 durch Überhang/Ausgleich, Reform auf 630, die knappsten Sieger fallen raus, zurück zu den 23.
 * Stimme: freigegebener Klon von Arman. Fakten: kanal/arbeit/2026-11-09_bis_2026-11-15/Clip-2/skript.md.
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
const ENDE = Math.round((WZ[WZ.length - 1].endMs / 1000) * FPS) + 45;


const T = {
  das: bei('das'),
  fehler: bei('fehler'),
  absicht: bei('absicht'),
  vorgesehen: bei('vorgesehen'),
  soll: bei('600'),
  j2021: bei('2021'),
  ist: bei('736'),
  stimmen: bei('stimmen'),
  erst: bei('erststimme'),
  zweit: bei('zweitstimme'),
  holt: bei('holt'),
  extra: bei('extrasitze'),
  ausgleich: bei('ausgleich'),
  groesser: bei('größer'),
  notbremse: bei('notbremse'),
  j2025: bei('2025', 2),
  neu: bei('630'),
  keinen: bei('keinen'),
  gewinnt: bei('gewinnt'),
  viele: bei('viele', 2),
  knappsten: bei('knappsten'),
  sieger: bei('sieger'),
  so: bei('so'),
  zwei23: bei('23', 2),
  fair: bei('fair'),
  ende: ENDE,
};

/* ───────────── Sitzordnung ───────────── */

type Sitz = {x: number; z: number; w: number; reihe: number; block: number};
const ZEILEN = [41, 45, 49, 53, 57, 61, 65, 69, 76, 82, 67, 71]; // 10 innere Reihen = 598, 2 äußere = 138
const R0 = 3.0;
const DR = 0.44;
const BLOECKE = 6;
const SOLL = 598;
const r = (reihe: number) => R0 + reihe * DR;
/** Bit-umgekehrte Reihenfolge: eine halb gefüllte Reihe ist gleichmäßig verteilt statt einseitig. */
const streu = (n: number) => {
  const bits = Math.ceil(Math.log2(n));
  const rev = (i: number) => parseInt(i.toString(2).padStart(bits, '0').split('').reverse().join(''), 2);
  return Array.from({length: 2 ** bits}, (_, i) => rev(i)).filter((i) => i < n);
};
const winkel = (u: number) => {
  // Halbrund mit 5 Gängen; u 0–1 von links nach rechts
  const b = Math.min(BLOECKE - 1, Math.floor(u * BLOECKE));
  const lokal = u * BLOECKE - b;
  const rand = 0.06;
  const gang = 0.12;
  const breite = (1 - gang) / BLOECKE;
  const v = (b + gang / 2 + lokal * breite * BLOECKE) / BLOECKE;
  return {w: Math.PI * (1 - rand - v * (1 - 2 * rand)), block: b};
};
const SITZE: Sitz[] = (() => {
  const out: Sitz[] = [];
  ZEILEN.forEach((n, reihe) => {
    for (const i of streu(n)) {
      const {w, block} = winkel((i + 0.5) / n);
      out.push({x: Math.cos(w) * r(reihe), z: -Math.sin(w) * r(reihe), w, reihe, block});
    }
  });
  return out;
})();
const N = SITZE.length; // 736
const PARTEI = 2; // Block, an dem Erst- und Zweitstimme gezeigt werden
const finde = (reihe: number, block: number, mitte = 0.5) => {
  const kand = SITZE.map((s, i) => ({s, i})).filter(({s}) => s.reihe === reihe && s.block === block);
  const ws = kand.map((k) => k.s.w);
  const ziel = Math.min(...ws) + (Math.max(...ws) - Math.min(...ws)) * mitte;
  return kand.reduce((a, b) => (Math.abs(b.s.w - ziel) < Math.abs(a.s.w - ziel) ? b : a)).i;
};
const MEIN_SITZ = finde(0, PARTEI);
const UEBERHANG = [finde(10, PARTEI, 0.3), finde(11, PARTEI, 0.5), finde(10, PARTEI, 0.75)];
/** 23 Wahlkreissieger ohne Sitz: gleichmäßig verteilt über die 630, darunter „mein“ Sitz. */
const LEER = (() => {
  const set = new Set<number>([MEIN_SITZ]);
  let i = 17;
  while (set.size < 23) {
    i = (i * 37 + 11) % 630;
    if (SITZE[i].reihe <= 9) set.add(i);
  }
  return [...set];
})();

/* ───────────── Zeitverlauf ───────────── */

const ein = (f: number, ab: number, dauer = 14) => interpolate(f, [ab, ab + dauer], [0, 1], {...clamp, easing: outQuint});
const aus = (f: number, ab: number, dauer = 10) => 1 - interpolate(f, [ab, ab + dauer], [0, 1], clamp);
const glatt = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/** Wie viele Sitze gerade stehen (weich, Reihe für Reihe). */
const anzahl = (f: number) =>
  interpolate(f, [0, T.vorgesehen, T.soll - 2, T.ist - 26, T.ist + 4, T.neu - 22, T.neu + 2], [630, 630, SOLL, SOLL, N, N, 630], clamp);

type Station = {f: number; k: IsoKamera};
const HOEHE = 1.5;
export const HAUPT: IsoKamera = {ziel: [0, 0, -4.4], zoom: 64, winkel: 0, hoehe: HOEHE};
const START: IsoKamera = {...HAUPT, zoom: 58};
const NAH = (i: number, zoom = 150): IsoKamera => ({ziel: [SITZE[i].x, 0.1, SITZE[i].z + 0.3], zoom, winkel: 0, hoehe: HOEHE});
const STATIONEN: Station[] = [
  {f: 0, k: START},
  {f: 2, k: HAUPT},
  {f: T.erst - 14, k: NAH(MEIN_SITZ)},
  {f: T.holt - 6, k: HAUPT},
  {f: T.extra - 14, k: NAH(UEBERHANG[1], 120)},
  {f: T.ausgleich - 10, k: HAUPT},
  {f: T.gewinnt - 10, k: NAH(MEIN_SITZ)},
  {f: T.so - 6, k: HAUPT},
];
const kameraBei = (f: number): IsoKamera => {
  let k = STATIONEN[0].k;
  for (let i = 1; i < STATIONEN.length; i++) {
    const s = STATIONEN[i];
    if (f < s.f) break;
    const u = glatt(Math.min(1, (f - s.f) / (i === 1 ? Math.max(26, T.das) : 26)));
    k = {...k, ziel: k.ziel.map((v, j) => v + (s.k.ziel[j] - v) * u) as [number, number, number], zoom: k.zoom + (s.k.zoom - k.zoom) * u};
  }
  return k;
};

const C_HELL = new Color(M.hell);
const C_BLAU = new Color(M.blau);
const C_AKZENT = new Color(M.akzent);

/** Farbe und Größe jedes Sitzes zu Frame f. */
const zustand = (f: number) => {
  const n = anzahl(f);
  const blau = ein(f, T.zweit, 16) * aus(f, T.holt + 20, 14) + 0.85 * ein(f, T.viele, 10) * aus(f, T.sieger + 10, 10);
  const mein = ein(f, T.erst + 14, 6) * aus(f, T.holt + 10, 12) + ein(f, T.gewinnt, 8);
  const ueber = ein(f, T.extra, 8) * aus(f, T.notbremse, 12);
  const welle = (s: Sitz) => {
    const start = T.ausgleich + (1 - s.w / Math.PI) * 20;
    return interpolate(f, [start, start + 6, start + 30], [0, 1, 0], clamp);
  };
  const halt = ein(f, T.ausgleich + 20, 10) * aus(f, T.notbremse, 10);
  const weg = ein(f, T.notbremse, 12);
  const leer = new Map<number, number>();
  LEER.forEach((i, k) => {
    const hook = aus(f, T.fehler, 14);
    const schluss = i === MEIN_SITZ ? ein(f, T.sieger + 4, 8) : ein(f, T.zwei23 + k * 1.2, 8);
    leer.set(i, Math.max(hook, schluss));
  });
  return SITZE.map((s, i) => {
    const sicht = glatt(Math.max(0, Math.min(1, n - i)));
    const farbe = C_HELL.clone();
    if (s.block === PARTEI && blau > 0) farbe.lerp(C_BLAU, Math.min(1, blau));
    if (i >= SOLL && s.block !== PARTEI) farbe.lerp(C_AKZENT, Math.max(welle(s), 0.55 * halt));
    if (i >= SOLL && s.block === PARTEI) farbe.lerp(C_AKZENT, 0.55 * halt);
    if (i >= 630) farbe.lerp(C_AKZENT, 0.95 * weg);
    if (UEBERHANG.includes(i)) farbe.lerp(C_AKZENT, ueber);
    if (i === MEIN_SITZ) farbe.lerp(C_AKZENT, Math.min(1, mein));
    const l = leer.get(i) ?? 0;
    const wackeln = i === MEIN_SITZ ? Math.sin((f - T.knappsten) * 0.9) * 0.18 * ein(f, T.knappsten, 4) * aus(f, T.sieger, 6) : 0;
    return {sicht: sicht * (1 - l), leer: l, farbe, wackeln};
  });
};

/* ───────────── 3D ───────────── */

const Sitze: React.FC<{f: number}> = ({f}) => {
  const sitz = useRef<InstancedMesh>(null);
  const lehne = useRef<InstancedMesh>(null);
  const z = useMemo(() => zustand(f), [f]);
  useLayoutEffect(() => {
    const m = new Matrix4();
    const q = new Quaternion();
    const achse = new Vector3(0, 1, 0);
    SITZE.forEach((s, i) => {
      const {sicht, farbe, wackeln} = z[i];
      const sc = sicht < 0.01 ? 0.0001 : 0.6 + 0.4 * sicht;
      q.setFromAxisAngle(achse, Math.PI / 2 - s.w + wackeln);
      const hoch = 0.12 + s.reihe * 0.07; // Ränge steigen nach hinten an
      m.compose(new Vector3(s.x, hoch * sicht, s.z), q, new Vector3(sc, sc, sc));
      sitz.current?.setMatrixAt(i, m);
      sitz.current?.setColorAt(i, farbe);
      const aussen = new Vector3(Math.cos(s.w), 0, -Math.sin(s.w)).multiplyScalar(0.1 * sc);
      m.compose(new Vector3(s.x + aussen.x, hoch * sicht + 0.13 * sc, s.z + aussen.z), q, new Vector3(sc, sc, sc));
      lehne.current?.setMatrixAt(i, m);
      lehne.current?.setColorAt(i, farbe);
    });
    for (const mesh of [sitz.current, lehne.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }, [z]);
  return (
    <>
      <instancedMesh ref={sitz} args={[undefined, undefined, N]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.1, 0.22]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={lehne} args={[undefined, undefined, N]} castShadow>
        <boxGeometry args={[0.24, 0.2, 0.05]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      {/* leere Umrisse: Wahlkreis gewonnen, aber kein Stuhl */}
      {SITZE.map((s, i) => {
        const l = z[i].leer;
        if (l < 0.01) return null;
        return (
          <group key={i} position={[s.x, 0.34 + s.reihe * 0.07, s.z]} scale={0.6 + 0.5 * l}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={10}>
              <ringGeometry args={[0.17, 0.27, 32]} />
              <meshBasicMaterial color={M.akzent} transparent opacity={l} toneMapped={false} depthTest={false} />
            </mesh>
            <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={9}>
              <circleGeometry args={[0.17, 32]} />
              <meshBasicMaterial color={M.grund} transparent opacity={0.85 * l} depthTest={false} />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

/** Flacher Halbring auf dem Boden (alte Kante bleibt sichtbar). */
const Kante: React.FC<{radius: number; sicht: number; farbe?: string; x?: number}> = ({radius, sicht, farbe = M.mittel, x = 0}) =>
  sicht > 0.01 ? (
    <mesh position={[x, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius - 0.04, radius + 0.04, 96, 1, 0, Math.PI]} />
      <meshBasicMaterial color={farbe} transparent opacity={0.9 * sicht} toneMapped={false} />
    </mesh>
  ) : null;

const Pult: React.FC = () => (
  <group position={[0, 0, 0.9]}>
    <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.6, 0.5, 0.7]} />
      <meshStandardMaterial color={M.dunkel} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.3, -1.0]} castShadow receiveShadow>
      <boxGeometry args={[0.6, 0.6, 0.4]} />
      <meshStandardMaterial color={M.hell} roughness={0.85} />
    </mesh>
  </group>
);

export const BundestagSzene: React.FC<{f: number; k: IsoKamera}> = ({f, k}) => {
  const atmen = 1 + 0.05 * Math.sin(Math.PI * interpolate(f, [T.groesser, T.groesser + 18], [0, 1], clamp));
  const sollKante = ein(f, T.vorgesehen + 10, 14) * aus(f, T.stimmen, 14);
  const altKante = ein(f, T.neu - 20, 14) * aus(f, T.gewinnt - 10, 14);
  return (
    <MittelBuehne kamera={k}>
      <group scale={[atmen, 1, atmen]}>
        <Sitze f={f} />
        <Pult />
        <Kante radius={r(9) + 0.25} sicht={sollKante} />
        <Kante radius={r(11) + 0.25} sicht={altKante} />
      </group>
    </MittelBuehne>
  );
};

/* ───────────── Text, Zahlen, Ton ───────────── */

const INTER = 'Inter, sans-serif';
const MONO = 'JetBrains Mono, monospace';

const GrosseZahl: React.FC<{wert: string; sicht: number; akzent?: boolean; puls?: number}> = ({wert, sicht, akzent = false, puls = 0}) =>
  sicht > 0.01 ? (
    <div style={{position: 'absolute', left: 0, right: 0, top: 250, display: 'flex', justifyContent: 'center', opacity: sicht, transform: `scale(${(0.94 + 0.06 * sicht) * (1 + 0.08 * puls)})`}}>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 170, letterSpacing: '-0.05em', color: akzent ? AKZENT : HELL, fontVariantNumeric: 'tabular-nums'}}>{wert}</div>
    </div>
  ) : null;

const Jahr: React.FC<{text: string; sicht: number}> = ({text, sicht}) =>
  sicht > 0.01 ? <div style={{position: 'absolute', left: 80, top: 180, fontFamily: MONO, fontWeight: 700, fontSize: 44, color: STAHL, opacity: sicht}}>{text}</div> : null;

const TON: Array<[SfxName, number, number]> = [
  ['kPop', 4, 0.35],
  ['kTick', T.fehler, 0.3],
  ['kTick', T.vorgesehen + 10, 0.3],
  ['kPop', T.soll, 0.35],
  ['kAnstieg', T.ist - 26, 0.35],
  ['kDing', T.ist, 0.45],
  ['kWhoosh', T.erst - 14, 0.3],
  ['vStempel', T.erst + 12, 0.45],
  ['kAnstieg', T.zweit, 0.3],
  ['kWhoosh', T.holt - 6, 0.3],
  ['kWhoosh', T.extra - 14, 0.3],
  ['kPop', T.extra, 0.4],
  ['kPop', T.extra + 4, 0.35],
  ['kPop', T.extra + 8, 0.35],
  ['kAnstieg', T.ausgleich, 0.3],
  ['kSprung', T.groesser, 0.35],
  ['vStempel', T.notbremse, 0.4],
  ['vBlaettern', T.j2025, 0.3],
  ['vPapier', T.neu - 22, 0.35],
  ['kDing', T.neu, 0.45],
  ['kWhoosh', T.gewinnt - 10, 0.3],
  ['kAnstieg', T.viele, 0.25],
  ['kFalsch', T.knappsten, 0.35],
  ['kTick', T.sieger + 4, 0.35],
  ['kWhoosh', T.so - 6, 0.3],
  ['kTick', T.zwei23, 0.3],
  ['kTick', T.zwei23 + 10, 0.25],
  ['kDing', T.zwei23 + 4, 0.4],
];

const Bundestag: React.FC = () => {
  const f = useCurrentFrame();
  const k = kameraBei(f);
  const istZahl = Math.round(interpolate(f, [T.ist - 26, T.ist + 4], [SOLL, N], clamp));
  const neuZahl = Math.round(interpolate(f, [T.neu - 22, T.neu + 2], [N, 630], clamp));
  const zahl598 = ein(f, T.soll, 10) * aus(f, T.ist - 30, 8);
  const zahl736 = ein(f, T.ist - 28, 8) * aus(f, T.stimmen, 10);
  const zahl630 = ein(f, T.neu - 22, 8) * aus(f, T.gewinnt - 12, 10);
  const zahl23 = ein(f, T.zwei23, 10) * aus(f, T.ende - 6, 6);
  const kreuzT = ein(f, T.erst, 14);
  const kreuzSicht = ein(f, T.erst, 4) * aus(f, T.zweit - 4, 8);
  const sitzPx = projiziereIso([SITZE[MEIN_SITZ].x, 0.3, SITZE[MEIN_SITZ].z], k);
  const kreuzY = sitzPx[1] - 70 - (1 - kreuzT) * 260;
  return (
    <AbsoluteFill style={{background: M.grund}}>
      <BundestagSzene f={f} k={k} />
      {kreuzSicht > 0.01 ? (
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: kreuzSicht}}>
          {[1, -1].map((s) => (
            <line key={s} x1={sitzPx[0] - 34 * s} y1={kreuzY - 34} x2={sitzPx[0] + 34 * s} y2={kreuzY + 34} stroke={AKZENT} strokeWidth={16} strokeLinecap="round" />
          ))}
        </svg>
      ) : null}
      <GrosseZahl wert="598" sicht={zahl598} puls={pulsBei(f, T.soll)} />
      <GrosseZahl wert={String(istZahl)} sicht={zahl736} puls={pulsBei(f, T.ist)} akzent />
      <GrosseZahl wert={String(neuZahl)} sicht={zahl630} puls={pulsBei(f, T.neu)} akzent />
      <GrosseZahl wert="23" sicht={zahl23} puls={pulsBei(f, T.zwei23)} akzent />
      <Jahr text="2021" sicht={ein(f, T.j2021, 8) * aus(f, T.stimmen, 8)} />
      <Jahr text="2025" sicht={ein(f, T.j2025, 8) * aus(f, T.gewinnt - 12, 8)} />
      <TitelStart text={<><span style={{color: AKZENT}}>23</span> gewonnen. Und trotzdem draußen.</>} bis={T.das} />
      <UntertitelWort captions={WZ} gross={['trotzdem', 'absicht']} />
      <Audio src={staticFile('projekte/bundestag/voiceover.wav')} />
      <Music src="musik/wissen.wav" volume={0.2} captions={WZ} duckTo={0.35} />
      {TON.map(([name, at, v], i) => (at > 0 ? <Sfx key={i} name={name} at={at} volume={v} /> : null))}
    </AbsoluteFill>
  );
};

export const bundestag: Project[] = [{id: 'Bundestag', component: Bundestag, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'}];
