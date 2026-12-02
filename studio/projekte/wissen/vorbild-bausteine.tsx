import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {AKZENT, HELL, clamp, outQuint} from './bausteine';

/**
 * Bausteine aus der Vorbild-Analyse 2026-12-02 (Top-3 je Vorbild):
 * - FotoEinschub: echtes Foto/Logo als kleine Karte in der 3D-Welt (alle 9 Top-Reels haben 1–3 davon:
 *   Mercedes-Scheinwerfer, JR-East-Logo, ERP-Gantry, Ken Kocienda, Intel-Chip).
 * - TeilenEnde: Schluss als nachgebaute Teilen-Oberfläche mit Aufruf aus der Geschichte
 *   („schick das jemandem mit nassen Händen“) – Teilen ist bei den Vorbildern der größte Hebel
 *   (52.000–189.000 Mal geteilt pro Top-Reel).
 * Beide sind neutral gestaltet (keine fremden Logos/Oberflächen 1:1).
 */

const MONO = 'JetBrains Mono, monospace';
const INTER = 'Inter, sans-serif';
const CYAN = '#4FD8F0';

/* ───────────── Foto-Einschub ───────────── */

export type FotoEinschubProps = {
  /** Pfad in `studio/public`, z. B. `projekte/<slug>/foto-1.jpg` (Freigabe + Lizenz vorher klären, Quelle in die Caption). */
  src: string;
  ab: number;
  bis: number;
  /** Mittelpunkt der Karte. */
  x?: number;
  y?: number;
  breite?: number;
  /** Seitenverhältnis Breite/Höhe. */
  format?: number;
  /** Kleine Zeile unter dem Bild (z. B. „PRESSEFOTO · HERSTELLER“). Standard aus: Quellen gehören in die Caption. */
  zeile?: string;
  /** Leichte Schräglage in Grad, wie eine Karte im Raum. */
  kippen?: number;
  /** Bild füllt die Karte (`cover`) oder liegt frei (`contain`, für Logos). */
  passung?: 'cover' | 'contain';
};

export const FotoEinschub: React.FC<FotoEinschubProps> = ({src, ab, bis, x = 540, y = 780, breite = 640, format = 4 / 3, zeile, kippen = -6, passung = 'cover'}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < ab - 1 || f > bis + 10) return null;
  const rein = spring({frame: f - ab, fps, config: {damping: 16, stiffness: 140, mass: 0.8}});
  const raus = interpolate(f, [bis, bis + 10], [1, 0], {...clamp, easing: outQuint});
  const s = Math.min(rein, raus);
  const drift = interpolate(f, [ab, bis], [0, 1], clamp);
  const hoehe = breite / format;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - breite / 2,
        top: y - hoehe / 2,
        width: breite,
        opacity: s,
        transform: `perspective(1600px) translateY(${(1 - s) * 90}px) rotateX(${(1 - s) * 18}deg) rotateY(${kippen * (1 - 0.4 * drift)}deg) scale(${0.9 + 0.1 * s + 0.03 * drift})`,
        transformOrigin: 'center bottom',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: breite,
          height: hoehe,
          borderRadius: 22,
          overflow: 'hidden',
          background: passung === 'contain' ? '#F4F6FA' : '#0B1020',
          border: '2px solid rgba(255,255,255,0.18)',
          boxShadow: '0 40px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(0,0,0,0.4)',
        }}
      >
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: passung, padding: passung === 'contain' ? 40 : 0, transform: `scale(${1.06 - 0.06 * drift})`}} />
      </div>
      {zeile ? (
        <div style={{marginTop: 14, fontFamily: MONO, fontSize: 22, letterSpacing: '0.12em', color: 'rgba(230,235,245,0.62)', textAlign: 'center'}}>{zeile}</div>
      ) : null}
    </div>
  );
};

/* ───────────── Teilen-Schluss ───────────── */

export type TeilenEndeProps = {
  /** Frame, ab dem das Handy hochfährt (≈ 3 s vor dem letzten Wort). */
  ab: number;
  /** Nachricht, die verschickt wird – kommt aus der Geschichte, nicht „Teile dieses Video“. */
  nachricht: string;
  /** Kleine Vorschau-Zeile über der Nachricht (Thema des Videos). */
  vorschau: string;
  /** Kontakte im Teilen-Blatt (2–4 Vornamen oder Rollen: „Papa“, „WG“, „Der Drängler“). */
  kontakte?: string[];
  /** Index des Kontakts, der angetippt wird. */
  ziel?: number;
  /** Frame des Antippens (Standard ab + 40). Hier `kTick`/`kPop` legen. */
  tippBei?: number;
  /** Optionale Kommentar-Frage, erscheint nach dem Senden über dem Handy. */
  frage?: string;
};

const Kreis: React.FC<{name: string; aktiv: boolean; farbe: string}> = ({name, aktiv, farbe}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, width: 150}}>
    <div
      style={{
        width: 112,
        height: 112,
        borderRadius: 56,
        background: farbe,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: INTER,
        fontWeight: 800,
        fontSize: 44,
        color: '#0B1020',
        boxShadow: aktiv ? `0 0 0 6px #0B1020, 0 0 0 10px ${CYAN}` : 'none',
      }}
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
    <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 26, color: HELL, opacity: 0.85, whiteSpace: 'nowrap'}}>{name}</div>
  </div>
);

const FARBEN = ['#F2C26B', '#7FB7FF', '#FF9B7A', '#8FE3B0'];

export const TeilenEnde: React.FC<TeilenEndeProps> = ({ab, nachricht, vorschau, kontakte = ['Mama', 'WG-Chat', 'Jonas', 'Lea'], ziel = 1, tippBei, frage}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < ab) return null;
  const tipp = tippBei ?? ab + 40;
  const hoch = spring({frame: f - ab, fps, config: {damping: 18, stiffness: 110}});
  const gesendet = f >= tipp + 8;
  const blase = spring({frame: f - (tipp + 8), fps, config: {damping: 14, stiffness: 160}});
  const fingerT = interpolate(f, [tipp - 16, tipp], [0, 1], {...clamp, easing: outQuint});
  const druck = interpolate(f, [tipp, tipp + 4, tipp + 10], [0, 1, 0], clamp);
  const frageEin = frage ? interpolate(f, [tipp + 40, tipp + 54], [0, 1], {...clamp, easing: outQuint}) : 0;

  const breite = 860;
  const links = (1080 - breite) / 2;
  const zielX = links + 70 + ziel * 190 + 75;
  const zielY = 1180;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', inset: 0, background: `rgba(5,8,16,${0.55 * hoch})`}} />

      {frage ? (
        <div style={{position: 'absolute', left: 90, right: 90, top: 300, textAlign: 'center', opacity: frageEin, transform: `translateY(${(1 - frageEin) * 30}px)`}}>
          <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 76, lineHeight: 1.04, color: HELL, letterSpacing: '-0.02em', textShadow: '0 8px 30px rgba(0,0,0,0.6)'}}>{frage}</div>
          <div style={{marginTop: 22, fontFamily: MONO, fontSize: 26, letterSpacing: '0.16em', color: AKZENT}}>SCHREIB'S IN DIE KOMMENTARE</div>
        </div>
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: links,
          width: breite,
          top: 760,
          transform: `translateY(${(1 - hoch) * 900}px)`,
          borderRadius: 48,
          background: 'linear-gradient(180deg, #161D30 0%, #10162A 100%)',
          border: '2px solid rgba(255,255,255,0.10)',
          boxShadow: '0 -30px 90px rgba(0,0,0,0.55)',
          padding: '26px 0 40px',
        }}
      >
        <div style={{width: 90, height: 9, borderRadius: 5, background: 'rgba(255,255,255,0.25)', margin: '0 auto 30px'}} />

        <div style={{margin: '0 50px', padding: '22px 26px', borderRadius: 26, background: 'rgba(255,255,255,0.06)', display: 'flex', gap: 22, alignItems: 'center'}}>
          <div style={{width: 96, height: 96, borderRadius: 18, background: 'linear-gradient(135deg, #22304F, #0A0F1E)', border: `2px solid ${CYAN}55`, flexShrink: 0}} />
          <div style={{minWidth: 0}}>
            <div style={{fontFamily: MONO, fontSize: 22, letterSpacing: '0.12em', color: CYAN}}>REEL</div>
            <div style={{fontFamily: INTER, fontWeight: 700, fontSize: 32, color: HELL, marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{vorschau}</div>
          </div>
        </div>

        <div style={{display: 'flex', gap: 40, margin: '40px 70px 0'}}>
          {kontakte.slice(0, 4).map((k, i) => (
            <Kreis key={k} name={k} farbe={FARBEN[i % FARBEN.length]} aktiv={i === ziel && f >= tipp} />
          ))}
        </div>

        <div style={{margin: '38px 50px 0', padding: '22px 28px', borderRadius: 999, background: 'rgba(255,255,255,0.07)', fontFamily: INTER, fontSize: 32, color: 'rgba(240,240,245,0.5)'}}>Nachricht schreiben …</div>
      </div>

      {gesendet ? (
        <div
          style={{
            position: 'absolute',
            right: 110,
            top: 560,
            maxWidth: 700,
            padding: '24px 32px',
            borderRadius: '34px 34px 8px 34px',
            background: '#2F6BFF',
            color: '#fff',
            fontFamily: INTER,
            fontWeight: 600,
            fontSize: 40,
            lineHeight: 1.2,
            transform: `scale(${blase}) translateY(${(1 - blase) * 40}px)`,
            transformOrigin: 'bottom right',
            boxShadow: '0 20px 60px rgba(47,107,255,0.35)',
          }}
        >
          {nachricht}
        </div>
      ) : null}

      {f >= tipp - 16 && f < tipp + 24 ? (
        <div
          style={{
            position: 'absolute',
            left: zielX - 40 + (1 - fingerT) * 160,
            top: zielY - 40 + (1 - fingerT) * 260,
            width: 80,
            height: 80,
            borderRadius: 40,
            background: 'rgba(255,255,255,0.85)',
            boxShadow: `0 0 0 ${druck * 26}px rgba(79,216,240,${0.35 * druck})`,
            transform: `scale(${1 - 0.18 * druck})`,
            opacity: interpolate(f, [tipp + 12, tipp + 24], [1, 0], clamp),
          }}
        />
      ) : null}
    </div>
  );
};
