import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import type {Project} from '../types';
import {AKZENT, HELL} from './bausteine';
import {HandyMittel, M, MittelBuehne, SatellitMittel, Signal} from './mittel';
import {BundestagSzene, HAUPT} from './Bundestag';
import {EiffelturmSzene} from './EiffelturmTest';
import {Erde3D} from './FlugrouteMix';
import {NachtSzene} from './BlindflugNacht';
import {KreisbahnSzene} from './Phantomstau';
import {PhantomstauWelt} from './PhantomstauWelt';
import {Kontaktlos} from './Kontaktlos';
import {WaldSzene} from './Waldkreis';
import {KalenderSzene} from './Steuerjahr';
import {Kassenbon} from './erklaer-werkzeuge';
import {WeltZimmer} from './welten';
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

const CoverEiffelturmTest: React.FC = () => (
  <CoverRahmen zeilen={['Warum der', 'Eiffelturm sich', <A key="a">verbeugt</A>]}>
    <AbsoluteFill style={{top: 220}}>
      <EiffelturmSzene f={325} k={{ziel: [0, 3.2, 0], zoom: 96, winkel: Math.PI / 4 + 0.15, hoehe: 0.95}} />
    </AbsoluteFill>
  </CoverRahmen>
);

const CoverKaffeeBon: React.FC = () => (
  <WeltZimmer stimmung="buero">
    <CoverRahmen zeilen={['Was in deinem', '4,50 €-Kaffee', <A key="a">wirklich steckt</A>]}>
      <WeltZimmer stimmung="buero" />
    </CoverRahmen>
    <Kassenbon
      zeilen={[
        {text: 'Cappuccino (Café)', betrag: 4.5, ab: -20},
        {text: 'Kaffeebohnen', betrag: -0.25, ab: -20},
        {text: 'Milch & Schaum', betrag: -0.25, ab: -20},
        {text: 'Personal & Barista', betrag: -1.4, ab: -20, akzent: true},
        {text: 'Miete & Strom', betrag: -0.9, ab: -20},
        {text: 'MwSt. (19 %)', betrag: -0.72, ab: -20},
      ]}
      kopf="Café-Rechnung"
      summeText="BLEIBT ÜBRIG"
      links={160}
      top={760}
      breite={760}
      zeilenHoehe={66}
    />
  </WeltZimmer>
);

const CoverFlugrouteMix: React.FC = () => (
  <CoverRahmen zeilen={['Warum Flüge', 'nach New York', <A key="a">Umwege fliegen</A>]}>
    <AbsoluteFill style={{top: 260}}>
      <Erde3D f={740} k={{ziel: [0, 0.8, 0], zoom: 175, winkel: 0.3, hoehe: 1.35}} />
    </AbsoluteFill>
  </CoverRahmen>
);

const CoverBlindflugNacht: React.FC = () => (
  <CoverRahmen zeilen={['2 Sekunden', 'aufs Handy =', <A key="a">55 m blind</A>]}>
    <NachtSzene f={240} />
  </CoverRahmen>
);

const CoverPhantomstau: React.FC = () => (
  <CoverRahmen zeilen={['Warum du im', 'Stau stehst', <A key="a">ohne Grund</A>]}>
    <AbsoluteFill style={{top: 220}}>
      <KreisbahnSzene f={1220} k={{ziel: [0, 0.2, 0], zoom: 112, winkel: Math.PI / 4, hoehe: 1.4}} />
    </AbsoluteFill>
  </CoverRahmen>
);

const CoverPhantomstauWelt: React.FC = () => (
  <CoverRahmen zeilen={['Warum du im', 'Stau stehst', <A key="a">ohne Grund</A>]}>
    <AbsoluteFill>
      <PhantomstauWelt cover standbild={0} />
    </AbsoluteFill>
  </CoverRahmen>
);

const CoverKontaktlos: React.FC = () => (
  <CoverRahmen zeilen={['Deine Karte', 'hat keinen', <A key="a">Akku</A>]}>
    <AbsoluteFill style={{top: 40}}>
      <Kontaktlos cover standbild={668} />
    </AbsoluteFill>
  </CoverRahmen>
);

const CoverKontaktlosBlender: React.FC = () => (
  <CoverRahmen zeilen={['Deine Karte', 'hat keinen', <A key="a">Akku</A>]}>
    <Img src={staticFile('projekte/kontaktlos/cover-welt.jpg')} style={{position: 'absolute', inset: 0, width: 1080, height: 1920, objectFit: 'cover', transform: 'translateY(60px) scale(1.14)'}} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,7,13,0.85) 0%, rgba(5,7,13,0) 38%)'}} />
  </CoverRahmen>
);

const CoverWaldkreis: React.FC = () => (
  <CoverRahmen zeilen={['Warum du im', 'Wald immer im', <A key="a">Kreis läufst</A>]}>
    <WaldSzene f={540} />
  </CoverRahmen>
);

const CoverSteuerjahr: React.FC = () => (
  <AbsoluteFill style={{background: '#F4EFE6'}}>
    <AbsoluteFill style={{top: 210}}>
      <KalenderSzene f={640} />
    </AbsoluteFill>
    <div style={{position: 'absolute', left: 80, right: 80, top: 185}}>
      {['Warum dir erst', 'ab Juli dein', <A key="a">Geld gehört</A>].map((z, i) => (
        <div
          key={i}
          style={{
            fontFamily: SPACE,
            fontWeight: 700,
            fontSize: 112,
            lineHeight: 1.0,
            letterSpacing: '-0.035em',
            color: '#1A2033',
          }}
        >
          {z}
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

const CoverAmpelSensor: React.FC = () => (
  <AbsoluteFill style={{background: '#070B14'}}>
    <Img
      src={staticFile('projekte/ampel-sensor/scene-02.jpeg')}
      style={{width: '100%', height: '100%', objectFit: 'cover'}}
    />
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, rgba(7,11,20,0.82) 0%, rgba(7,11,20,0) 45%)',
      }}
    />
    <div style={{position: 'absolute', left: 80, right: 80, top: 230}}>
      {['Wie die Ampel', 'weiß, dass', <A key="a">du da bist</A>].map((z, i) => (
        <div
          key={i}
          style={{
            fontFamily: SPACE,
            fontWeight: 700,
            fontSize: 118,
            lineHeight: 1.0,
            letterSpacing: '-0.035em',
            color: HELL,
            textShadow: '0 4px 30px rgba(0,0,0,0.65)',
          }}
        >
          {z}
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

export const cover: Project[] = [
  {id: 'Cover-Ampel-Sensor', component: CoverAmpelSensor, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Steuerjahr', component: CoverSteuerjahr, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Waldkreis', component: CoverWaldkreis, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Phantomstau', component: CoverPhantomstau, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Kontaktlos-Blender', component: CoverKontaktlosBlender, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Kontaktlos', component: CoverKontaktlos, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Phantomstau-Welt', component: CoverPhantomstauWelt, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Blindflug-Nacht', component: CoverBlindflugNacht, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Flugroute-Mix', component: CoverFlugrouteMix, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Kaffee-Bon', component: CoverKaffeeBon, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Eiffelturm-Test', component: CoverEiffelturmTest, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-Bundestag', component: CoverBundestag, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-GPS-Mittel', component: CoverGpsMittel, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
  {id: 'Cover-GPS-Handy', component: CoverGpsHandy, format: 'vertical', durationInFrames: 1, ordner: 'Cover'},
];
