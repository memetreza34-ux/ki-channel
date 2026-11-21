import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {Project} from '../types';
import {AKZENT, HELL} from './bausteine';
import {HandyMittel, M, MittelBuehne, SatellitMittel, Signal} from './mittel';
import {BundestagSzene, HAUPT} from './Bundestag';
import type {IsoKamera} from './mittel';

/**
 * Titelbilder (Arman, 2026-11-15): eigenes Standbild statt Video-Frame. Großer Titel (3 Zeilen, ein Wort in Akzent),
 * darunter groß der Held. Keine Untertitel, keine Quelle. Alles Wichtige zwischen y 260 und 1660,
 * damit auch der 3:4-Ausschnitt im Profilraster trägt.
 */

const SPACE = 'Space Grotesk, sans-serif';

export const CoverRahmen: React.FC<{zeilen: React.ReactNode[]; kicker?: string; children: React.ReactNode}> = ({zeilen, kicker, children}) => (
  <AbsoluteFill style={{background: M.grund}}>
    {children}
    <div style={{position: 'absolute', left: 80, right: 80, top: 290}}>
      {kicker ? <div style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 34, letterSpacing: '0.14em', color: AKZENT, marginBottom: 22}}>{kicker}</div> : null}
      {zeilen.map((z, i) => (
        <div key={i} style={{fontFamily: SPACE, fontWeight: 700, fontSize: 124, lineHeight: 1.0, letterSpacing: '-0.035em', color: HELL, textShadow: '0 4px 30px rgba(0,0,0,0.35)'}}>
          {z}
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

const A: React.FC<{children: React.ReactNode}> = ({children}) => <span style={{color: AKZENT}}>{children}</span>;

/* ───────────── GPS: Handy mit Pin, drei Satelliten funken ───────────── */

const GPS_KAMERA: IsoKamera = {ziel: [0, 1.7, -0.2], zoom: 140};
const SAT: Array<[number, number, number]> = [
  [-1.68, 5.0, -4.51],
  [-2.07, 4.0, 0.86],
  [0.61, 3.6, -1.91],
];
const SAT_TIEF: Array<[number, number, number]> = [[-1.31, 4.6, -1.31], SAT[1], SAT[2]];
const GpsHeld: React.FC<{sats?: Array<[number, number, number]>}> = ({sats = SAT}) => (
  <AbsoluteFill style={{top: 260}}>
    <MittelBuehne kamera={GPS_KAMERA}>
      <HandyMittel pinHoehe={0} />
      {sats.map((p, i) => (
        <React.Fragment key={i}>
          <SatellitMittel position={p} s={i === 0 ? 0.85 : 1.0} />
          <Signal von={[p[0], p[1] - 0.4, p[2]]} nach={[0, 0.9, 0.1]} teile={16} />
        </React.Fragment>
      ))}
    </MittelBuehne>
  </AbsoluteFill>
);

const CoverGpsMittel: React.FC = () => (
  <CoverRahmen zeilen={['So findet', 'dich dein', <A key="a">Handy</A>]}>
    <GpsHeld />
  </CoverRahmen>
);

const CoverGpsHandy: React.FC = () => (
  <CoverRahmen zeilen={['So weiß', 'dein Handy,', <A key="a">wo du bist</A>]}>
    <GpsHeld sats={SAT_TIEF} />
  </CoverRahmen>
);

/* ───────────── Bundestag (Video v1): Halbrund nach dem Schrumpfen ───────────── */

const CoverBundestag: React.FC = () => (
  <CoverRahmen zeilen={['Der Bundestag', 'hat sich selbst', <A key="a">geschrumpft</A>]}>
    <AbsoluteFill style={{top: 110}}>
      {/* 630 Sitze, die alte Kante der 736 bleibt als Ring sichtbar */}
      <BundestagSzene f={1225} k={{...HAUPT, zoom: 63}} />
    </AbsoluteFill>
  </CoverRahmen>
);

export const cover: Project[] = [
  {id: 'Cover-Bundestag', component: CoverBundestag, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-GPS-Mittel', component: CoverGpsMittel, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-GPS-Handy', component: CoverGpsHandy, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
];
