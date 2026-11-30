import React from 'react';
import type {Caption} from '@remotion/captions';
import {createTikTokStyleCaptions} from '@remotion/captions';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Music} from '../../kit/Music';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import type {Project} from '../types';
import {AKZENT, clamp, outQuint} from './bausteine';
import {ZahlPaar} from './stil';
import untertitelJson from '../steuerjahr/untertitel.json';

/**
 * Steuerjahr 2026 (Bund der Steuerzahler: 53,1 % Einkommensbelastungsquote -> 13. Juli):
 * - Komplett neue helle Creme-Papier-Welt (#F4EFE6), kein Standard-Dunkelblau
 * - Einheitliche Welt von Frame 0 bis ENDE (365-Tage-Kalender + Live-1-Euro-Balken)
 * - Butterweiche Motion & Juli-Zoom, kein Leerlauf am Ende (ENDE = letztes Wort + 15 Frames)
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
const ENDE = Math.round((WZ[WZ.length - 1].endMs / 1000) * FPS) + 15; // ~28,1 s (842 Frames)

const T = {
  fuenfzig: bei('50'),
  arbeitsjahr: bei('arbeitsjahr'),
  erst: bei('erst'),
  lohn: bei('lohn'),
  rente: bei('rente'),
  mwst: bei('mehrwertsteuer'),
  zusammen: bei('zusammen'),
  dreiundfuenfzig: bei('53'),
  dreizehnten: bei('13'),
  juli: bei('juli'),
  eigenen: bei('eigenen'),
  arbeitest: bei('arbeitest'),
  ende: ENDE,
};

const PAPIER = '#F4EFE6';
const KARTE = '#FFFDF9';
const TINTE = '#1A2033';
const GRAU = '#636D83';
const BLAU = '#3D639D';
const GELB = '#D98A2B';
const GRUEN = '#2D8A61';

const MONATE = [
  {name: 'JAN', tage: 31},
  {name: 'FEB', tage: 28},
  {name: 'MÄR', tage: 31},
  {name: 'APR', tage: 30},
  {name: 'MAI', tage: 31},
  {name: 'JUN', tage: 30},
  {name: 'JUL', tage: 31},
  {name: 'AUG', tage: 31},
  {name: 'SEP', tage: 30},
  {name: 'OKT', tage: 31},
  {name: 'NOV', tage: 30},
  {name: 'DEZ', tage: 31},
];

// Kumulative Tage berechnen (13. Juli = Tag 194 von 365: 31+28+31+30+31+30+13 = 194 -> 53,15 %)
const MONAT_LISTE = MONATE.reduce<Array<{name: string; tage: number; startTag: number}>>((acc, m) => {
  const prev = acc[acc.length - 1];
  const startTag = prev ? prev.startTag + prev.tage : 1;
  acc.push({...m, startTag});
  return acc;
}, []);

const ein = (f: number, ab: number, d = 14) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});
const glatt = (t: number) => t * t * (3 - 2 * t);

/** Untertitel im Papier-Stil: dunkle Tinte, aktives Wort mit korallrotem Hintergrund & weißer Schrift. */
const UntertitelPapier: React.FC<{captions: Caption[]; gross?: string[]; unterstrichen?: string[]}> = ({
  captions,
  gross = [],
  unterstrichen = [],
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {pages} = React.useMemo(() => createTikTokStyleCaptions({captions, combineTokensWithinMilliseconds: 850}), [captions]);
  const jetzt = (f / fps) * 1000;
  const seite = pages.find((p) => jetzt >= p.startMs && jetzt < p.startMs + p.durationMs);
  if (!seite) return null;
  const grossSet = new Set(gross.map((w) => w.toLowerCase()));
  const unterSet = new Set(unterstrichen.map((w) => w.toLowerCase()));

  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        right: 60,
        top: 1470,
        display: 'flex',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: '6px 12px',
        pointerEvents: 'none',
        fontFamily: 'Inter, sans-serif',
        fontWeight: 800,
        fontSize: 52,
        lineHeight: 1.24,
      }}
    >
      {seite.tokens.map((t, i) => {
        const roh = t.text.trim();
        if (!roh) return null;
        const schluessel = roh.replace(/[.,!?;:„“"]/g, '').toLowerCase();
        const text = grossSet.has(schluessel) ? roh.toUpperCase() : roh;
        const aktiv = jetzt >= t.fromMs && jetzt < t.toMs;
        return (
          <span
            key={i}
            style={{
              padding: '2px 12px',
              borderRadius: 10,
              background: aktiv ? TINTE : 'rgba(255,253,249,0.88)',
              color: aktiv ? PAPIER : TINTE,
              boxShadow: '0 4px 14px rgba(26,32,51,0.08)',
              textDecoration: unterSet.has(schluessel) ? `underline ${AKZENT} 5px` : 'none',
              textUnderlineOffset: 8,
            }}
          >
            {text}
          </span>
        );
      })}
    </div>
  );
};

/* ───────────── Wiederverwendbare Kalender- & Euro-Bühne (auch fürs Cover) ───────────── */

export const KalenderSzene: React.FC<{f: number}> = ({f}) => {
  // Fortschritt der vier Abzugs-/Einkommensphasen (in Jahrestagen 0..365)
  const pSteuer = glatt(ein(f, T.lohn, 55)); // Tage 1..76 (20,8 ct)
  const pSozial = glatt(ein(f, T.rente, 65)); // Tage 77..155 (21,6 ct)
  const pKonsum = glatt(ein(f, T.mwst, 60)); // Tage 156..194 (10,7 ct -> Summe 194 Tage = 53,1 %)
  const pEigen = glatt(ein(f, T.juli, 75)); // Tage 195..365 (46,9 ct)

  // Aktiver Kalendertag für Wellen-Animation
  const tagSteuer = pSteuer * 76;
  const tagSozial = 76 + pSozial * (155 - 76);
  const tagKonsum = 155 + pKonsum * (194 - 155);
  const tagEigen = 194 + pEigen * (365 - 194);

  // Live verbleibende Cents pro 1,00 €
  const centStaat = pSteuer * 20.8 + pSozial * 21.6 + pKonsum * 10.7;
  const centDir = Math.max(0, 100 - centStaat);

  // Weicher Kamera-Zoom auf den Juli-Block (Mitte links im Raster) bei T.dreizehnten -> T.arbeitest, dann zurück
  const zoomRein = glatt(ein(f, T.dreizehnten - 8, 32));
  const zoomRaus = glatt(ein(f, T.arbeitest, 36));
  const zoomStaerke = zoomRein * (1 - zoomRaus);
  const scale = 1 + zoomStaerke * 0.42;
  const tx = zoomStaerke * 150;
  const ty = zoomStaerke * -155;

  const farbeFuerTag = (tag: number) => {
    if (tag <= 76 && tag <= tagSteuer) return AKZENT;
    if (tag > 76 && tag <= 155 && tag <= tagSozial) return BLAU;
    if (tag > 155 && tag <= 194 && tag <= tagKonsum) return GELB;
    if (tag > 194 && tag <= tagEigen) return GRUEN;
    return '#E6DFD1';
  };

  return (
    <AbsoluteFill style={{background: PAPIER}}>
      {/* Subtile Notizpapier-Linien */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
        {Array.from({length: 28}, (_, i) => (
          <line key={i} x1={0} y1={140 + i * 64} x2={1080} y2={140 + i * 64} stroke={TINTE} strokeOpacity={0.045} strokeWidth={1.5} />
        ))}
      </svg>

      {/* 1-Euro-Teiler-Balken bleibt immer ruhig und unverdeckt über dem Kalender */}
      <div
        style={{
          position: 'absolute',
          left: 80,
          right: 80,
          top: 410,
          padding: '20px 24px',
          borderRadius: 20,
          background: KARTE,
          border: '2px solid rgba(26,32,51,0.1)',
          boxShadow: '0 14px 36px rgba(26,32,51,0.08)',
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12}}>
          <span style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 24, color: GRAU}}>
            DEIN VERDIENST PRO 1,00 €
          </span>
          <span style={{fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: 38, color: centDir < 50 ? AKZENT : GRUEN, fontVariantNumeric: 'tabular-nums'}}>
            {centDir.toFixed(1).replace('.', ',')} ct bleiben dir
          </span>
        </div>
        {/* Gestapelter Euro-Balken */}
        <div style={{height: 28, borderRadius: 14, background: '#E6DFD1', overflow: 'hidden', display: 'flex'}}>
          <div style={{width: `${pSteuer * 20.8}%`, background: AKZENT}} />
          <div style={{width: `${pSozial * 21.6}%`, background: BLAU}} />
          <div style={{width: `${pKonsum * 10.7}%`, background: GELB}} />
          <div style={{flex: 1, background: pEigen > 0.05 ? GRUEN : 'transparent'}} />
        </div>
        {/* Legende */}
        <div style={{display: 'flex', gap: 20, marginTop: 14, fontFamily: 'JetBrains Mono, monospace', fontSize: 20, fontWeight: 700, color: TINTE}}>
          <span style={{opacity: pSteuer > 0.05 ? 1 : 0.35}}>
            <span style={{color: AKZENT}}>●</span> Einkommensteuer
          </span>
          <span style={{opacity: pSozial > 0.05 ? 1 : 0.35}}>
            <span style={{color: BLAU}}>●</span> Sozialkassen
          </span>
          <span style={{opacity: pKonsum > 0.05 ? 1 : 0.35}}>
            <span style={{color: GELB}}>●</span> MwSt./CO₂
          </span>
        </div>
      </div>

      {/* Geklammertes Fenster nur für das 12-Monate-Kalender-Grid, damit beim Juli-Zoom nichts überlappt */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          right: 60,
          top: 590,
          height: 850,
          overflow: 'hidden',
          borderRadius: 20,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            top: 10,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 18,
            transform: `translate(${tx * 0.6}px, ${ty * 0.15}px) scale(${scale})`,
            transformOrigin: '160px 440px',
          }}
        >
          {MONAT_LISTE.map((m) => {
            const istJuli = m.name === 'JUL';
            const juliAktiv = istJuli && zoomStaerke > 0.25;
            return (
              <div
                key={m.name}
                style={{
                  background: KARTE,
                  borderRadius: 16,
                  padding: '14px 14px 16px',
                  border: juliAktiv ? `3px solid ${AKZENT}` : '2px solid rgba(26,32,51,0.08)',
                  boxShadow: juliAktiv ? '0 16px 36px rgba(255,107,74,0.28)' : '0 8px 20px rgba(26,32,51,0.05)',
                }}
              >
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10}}>
                  <span style={{fontFamily: 'JetBrains Mono, monospace', fontWeight: 800, fontSize: 24, color: TINTE}}>
                    {m.name}
                  </span>
                  {istJuli && f >= T.dreizehnten ? (
                    <span
                      style={{
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 800,
                        fontSize: 18,
                        padding: '2px 8px',
                        borderRadius: 6,
                        background: AKZENT,
                        color: KARTE,
                      }}
                    >
                      13. JUL
                    </span>
                  ) : null}
                </div>
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4}}>
                  {Array.from({length: m.tage}, (_, d) => {
                    const tagNr = m.startTag + d;
                    const istStichtag = tagNr === 194 && f >= T.dreizehnten;
                    return (
                      <div
                        key={d}
                        style={{
                          height: 18,
                          borderRadius: 4,
                          background: farbeFuerTag(tagNr),
                          outline: istStichtag ? `3px solid ${TINTE}` : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────────── Video-Komposition ───────────── */

const TON: Array<[SfxName, number, number]> = [
  ['click', T.fuenfzig, 0.35],
  ['kPop', T.lohn, 0.3],
  ['kPop', T.rente, 0.3],
  ['kPop', T.mwst, 0.3],
  ['kAnstieg', T.dreizehnten, 0.4],
  ['kLanden', T.eigenen, 0.45],
];

const Steuerjahr: React.FC = () => {
  const f = useCurrentFrame();
  const titelRaus = interpolate(f, [T.lohn - 10, T.lohn + 2], [1, 0], clamp);

  return (
    <AbsoluteFill style={{background: PAPIER}}>
      <KalenderSzene f={f} />

      {/* Überschrift am Anfang in dunkler Tinte auf hellem Papier */}
      {titelRaus > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 120,
            top: 175,
            fontFamily: 'Space Grotesk, sans-serif',
            fontWeight: 700,
            fontSize: 66,
            lineHeight: 1.05,
            letterSpacing: '-0.025em',
            color: TINTE,
            opacity: titelRaus,
            transform: `translateY(${(1 - titelRaus) * -10}px)`,
          }}
        >
          Warum dir erst ab Juli <span style={{color: AKZENT}}>dein eigenes</span> Geld gehört
        </div>
      ) : null}

      {/* Vergleichspaar nach der Enthüllung (53,1 % Staat vs. 46,9 % Du) bis zum letzten Frame */}
      {f >= T.dreiundfuenfzig ? (
        <ZahlPaar
          links={{wert: '53,1', label: 'STEUERN & ABGABEN'}}
          rechts={{wert: '46,9', label: 'BLEIBT DIR'}}
          einheit="%"
          ab={T.dreiundfuenfzig}
          abRechts={T.eigenen}
          akzent="links"
          top={180}
          aufHell
        />
      ) : null}

      <UntertitelPapier
        captions={WZ}
        gross={['50', '53', '13.', 'juli', 'halbes']}
        unterstrichen={['einkommensteuer', 'mehrwertsteuer', 'prozent', 'euro']}
      />

      <Audio src={staticFile('projekte/steuerjahr/voiceover.wav')} />
      <Music src="musik/wissen.wav" volume={0.16} captions={WZ} duckTo={0.35} />
      {TON.map(([n, at, v], i) => (at > 0 ? <SfxBei key={i} name={n} at={at} volume={v} /> : null))}
    </AbsoluteFill>
  );
};

const SfxBei: React.FC<{name: SfxName; at: number; volume: number}> = ({name, at, volume}) => (
  <Sfx name={name} at={at} volume={volume} />
);

export const steuerjahr: Project[] = [
  {id: 'Steuerjahr', component: Steuerjahr, format: 'vertical', durationInFrames: ENDE, ordner: 'Wissen'},
];
