import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import type {Project} from '../types';
import {AKZENT, HELL, clamp, outQuint} from './bausteine';
import {Kassenbon} from './erklaer-werkzeuge';
import {TitelStart, UntertitelSatz, probeZeiten} from './stil';
import {WeltZimmer} from './welten';

/**
 * Stummer 15-Sekunden-Short (450 Frames @ 30 fps) im „schraffuren“-Welt-Stil:
 * Komplett andere Welt (WeltZimmer: Büro -> Abend), flache Illustration + Kassenbon,
 * TitelStart + UntertitelSatz statt 3D-Isometrie + UntertitelWort.
 * Ohne Audio, wie gewünscht.
 */

const ENDE = 450; // 15,0 Sekunden bei 30 fps

const ein = (f: number, ab: number, d = 14) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});
const aus = (f: number, ab: number, d = 14) => interpolate(f, [ab, ab + d], [1, 0], clamp);

const STUECKE = [
  ...probeZeiten('In deinem 4,50-Euro-Cappuccino stecken kaum Kaffeebohnen.', 400, 360),
  ...probeZeiten('Bohnen und Milch kosten zusammen rund 50 Cent.', 3400, 360),
  ...probeZeiten('Den Rest fressen Personal, Miete, Strom und Steuern.', 7000, 360),
  ...probeZeiten('Am Ende bleiben dem Café gerade einmal 98 Cent.', 10600, 340),
];

const ZEILEN = [
  {text: 'Cappuccino (Café)', betrag: 4.5, ab: 0},
  {text: 'Kaffeebohnen', betrag: -0.25, ab: 100},
  {text: 'Milch & Schaum', betrag: -0.25, ab: 140},
  {text: 'Personal & Barista', betrag: -1.4, ab: 205, akzent: true},
  {text: 'Miete & Strom', betrag: -0.9, ab: 245},
  {text: 'MwSt. (19 %)', betrag: -0.72, ab: 285},
];

const KaffeeTasse: React.FC<{f: number}> = ({f}) => {
  const dampf1 = Math.sin(f / 14) * 6;
  const dampf2 = Math.cos(f / 11) * 6;
  const rein = ein(f, 0, 18);
  const weg = aus(f, ENDE - 24, 20);
  const s = rein * (0.3 + 0.7 * weg);
  return (
    <svg
      width={240}
      height={240}
      viewBox="0 0 240 240"
      style={{
        position: 'absolute',
        right: 90,
        top: 230,
        opacity: rein * weg,
        transform: `scale(${0.92 + 0.08 * s})`,
      }}
    >
      {/* Dampf */}
      <path
        d={`M90 66 Q${80 + dampf1} 42 94 18`}
        fill="none"
        stroke={HELL}
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.75}
      />
      <path
        d={`M124 62 Q${136 + dampf2} 36 122 12`}
        fill="none"
        stroke={HELL}
        strokeWidth={6}
        strokeLinecap="round"
        opacity={0.6}
      />
      {/* Untertasse */}
      <ellipse cx={112} cy={186} rx={86} ry={16} fill="#D8D2C5" />
      {/* Henkel */}
      <path d="M168 106 C198 106 198 152 166 152" fill="none" stroke="#F3EFE7" strokeWidth={14} strokeLinecap="round" />
      {/* Tasse */}
      <path d="M56 92 L168 92 L156 176 Q112 192 68 176 Z" fill="#F3EFE7" />
      {/* Kaffee-Spiegel */}
      <ellipse cx={112} cy={92} rx={56} ry={13} fill="#6E4630" />
      <ellipse cx={112} cy={92} rx={36} ry={8} fill="#D6A97A" />
      {/* Korallen-Herz als Akzent */}
      <circle cx={112} cy={136} r={10} fill={AKZENT} />
    </svg>
  );
};

const KaffeeBon: React.FC = () => {
  const f = useCurrentFrame();

  // Zimmer-Stimmung wechselt sanft von Büro -> Abend und für den Loop zurück
  const hinAbend = ein(f, 195, 50);
  const zurueckBuero = aus(f, ENDE - 34, 30);
  const wechsel = hinAbend * zurueckBuero;

  const bonSicht = ein(f, 12, 16) * aus(f, ENDE - 24, 20);
  const bonY = interpolate(ein(f, 195, 30), [0, 1], [540, 460]);
  const ergebnisSicht = ein(f, 320, 16) * aus(f, ENDE - 26, 18);

  return (
    <AbsoluteFill>
      <WeltZimmer stimmung="buero" naechste="abend" wechsel={wechsel}>
        <KaffeeTasse f={f} />

        {/* Animierter Kassenbon */}
        <div style={{opacity: bonSicht, transform: `translateY(${(1 - bonSicht) * 30}px)`}}>
          <Kassenbon
            zeilen={ZEILEN}
            kopf="Café-Rechnung"
            summeText="BLEIBT ÜBRIG"
            links={140}
            top={bonY}
            breite={760}
            zeilenHoehe={66}
          />
        </div>

        {/* Ergebnis-Badge oben links nach dem letzten Abzug */}
        {ergebnisSicht > 0.01 ? (
          <div
            style={{
              position: 'absolute',
              left: 80,
              top: 220,
              opacity: ergebnisSicht,
              transform: `translateY(${(1 - ergebnisSicht) * 16}px)`,
            }}
          >
            <div style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 28, color: '#E9DFCE', letterSpacing: '0.06em'}}>
              GEWINN PRO TASSE
            </div>
            <div style={{fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: 112, color: AKZENT, lineHeight: 0.98, letterSpacing: '-0.04em'}}>
              0,98 €
            </div>
          </div>
        ) : null}

        <TitelStart
          text={
            <>
              Was in deinem <span style={{color: AKZENT}}>4,50 €</span> Kaffee steckt
            </>
          }
          bis={100}
        />

        <UntertitelSatz captions={STUECKE} top={1410} maxWoerter={6} />
      </WeltZimmer>
    </AbsoluteFill>
  );
};

export const kaffeeBon: Project[] = [
  {id: 'Kaffee-Bon', component: KaffeeBon, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
