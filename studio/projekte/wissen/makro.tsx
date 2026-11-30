import React, {useMemo} from 'react';
import type {Caption} from '@remotion/captions';
import {createTikTokStyleCaptions} from '@remotion/captions';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {AKZENT, HELL, clamp} from './bausteine';

/**
 * Rezept B „Makro-Objekt“ (Vorbild-Analyse 2026-11-29, speedy_devv-Art):
 * MakroSchnitt (Flow-Bilder, nie still: Zoom/Schwenk, Einstellung alle 3–6 s), UntertitelOben (1–3 Wörter, Eckklammer),
 * KanalFigur (Würfel, Posenwechsel mit Feder), MessWert (Live-Zahl am Objekt), FeldWellen (Feldlinien über dem Bild).
 */

export const GOLD = '#F2C26B';
export const CYAN_B = '#5FE1F5';
const MONO = 'JetBrains Mono, monospace';
const INTER = 'Inter, sans-serif';

/* ───────────── Einstellungen aus Standbildern ───────────── */

export type Blick = {s: number; x: number; y: number};
export type Einstellung = {src: string; ab: number; von?: Blick; nach?: Blick; dunkel?: number};

const glatt = (t: number) => t * t * (3 - 2 * t);

/**
 * Zeigt immer die zuletzt begonnene Einstellung. Jede Einstellung fährt von `von` nach `nach` (Zoom s, Versatz x/y in px),
 * damit nie ein Standbild steht. Beim Wechsel ein kurzer Zoom-Stoß (4 Frames), wie ein schneller Schnitt.
 */
export const MakroSchnitt: React.FC<{einstellungen: Einstellung[]; ende: number}> = ({einstellungen, ende}) => {
  const f = useCurrentFrame();
  let i = 0;
  for (let k = 0; k < einstellungen.length; k++) if (f >= einstellungen[k].ab) i = k;
  const e = einstellungen[i];
  const bis = i + 1 < einstellungen.length ? einstellungen[i + 1].ab : ende;
  const t = glatt(Math.max(0, Math.min(1, (f - e.ab) / Math.max(1, bis - e.ab))));
  const von = e.von ?? {s: 1.08, x: 0, y: 0};
  const nach = e.nach ?? {s: 1.2, x: 0, y: -20};
  const s = von.s + (nach.s - von.s) * t;
  const x = von.x + (nach.x - von.x) * t;
  const y = von.y + (nach.y - von.y) * t;
  const stoss = f - e.ab < 5 && i > 0 ? (1 - (f - e.ab) / 5) * 0.06 : 0;
  return (
    <AbsoluteFill style={{background: '#05070D', overflow: 'hidden'}}>
      <Img src={staticFile(e.src)} style={{position: 'absolute', width: 1080, height: 1920, objectFit: 'cover', transform: `translate(${x}px, ${y}px) scale(${s + stoss})`}} />
      <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(5,7,13,0.72) 0%, rgba(5,7,13,0) 24%, rgba(5,7,13,0) 70%, rgba(5,7,13,0.55) 100%)`}} />
      {e.dunkel ? <AbsoluteFill style={{background: `rgba(5,7,13,${e.dunkel})`}} /> : null}
    </AbsoluteFill>
  );
};

/* ───────────── Untertitel oben ───────────── */

/** 1–3 Wörter, Standard UNTEN (Arman 2026-11-30: Untertitel immer unten, `top` ≈ 1380). Das gesprochene Wort fett weiß in Eckklammern, die anderen dünn. `farbig` färbt Schlüsselwörter Gold. */
export const UntertitelOben: React.FC<{captions: Caption[]; top?: number; farbig?: string[]; seiteMs?: number}> = ({captions, top = 1380, farbig = [], seiteMs = 420}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {pages} = useMemo(() => createTikTokStyleCaptions({captions, combineTokensWithinMilliseconds: seiteMs}), [captions, seiteMs]);
  const jetzt = (f / fps) * 1000;
  const seite = pages.find((p) => jetzt >= p.startMs && jetzt < p.startMs + p.durationMs);
  if (!seite) return null;
  const set = new Set(farbig.map((w) => w.toLowerCase()));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
    <div style={{maxWidth: 920, padding: '8px 22px 12px', borderRadius: 18, background: 'rgba(5,7,13,0.62)', backdropFilter: 'blur(6px)', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '6px 18px', fontFamily: INTER, fontSize: 64, lineHeight: 1.15, textShadow: '0 4px 18px rgba(0,0,0,0.75)'}}>
      {seite.tokens.map((tk, i) => {
        const roh = tk.text.trim();
        if (!roh) return null;
        const key = roh.replace(/[.,!?;:„“"]/g, '').toLowerCase();
        const aktiv = jetzt >= tk.fromMs && jetzt < tk.toMs + 60;
        const farbe = set.has(key) ? GOLD : HELL;
        return (
          <span key={i} style={{position: 'relative', padding: '2px 12px', fontWeight: aktiv ? 800 : 500, color: farbe, opacity: aktiv ? 1 : 0.82}}>
            {roh}
            {aktiv ? (
              <>
                {[
                  {left: 0, top: 0, borderLeft: 1, borderTop: 1},
                  {right: 0, top: 0, borderRight: 1, borderTop: 1},
                  {left: 0, bottom: 0, borderLeft: 1, borderBottom: 1},
                  {right: 0, bottom: 0, borderRight: 1, borderBottom: 1},
                ].map((c, j) => (
                  <span
                    key={j}
                    style={{
                      position: 'absolute',
                      width: 16,
                      height: 16,
                      left: c.left,
                      right: c.right,
                      top: c.top,
                      bottom: c.bottom,
                      borderLeft: c.borderLeft ? `4px solid ${CYAN_B}` : undefined,
                      borderRight: c.borderRight ? `4px solid ${CYAN_B}` : undefined,
                      borderTop: c.borderTop ? `4px solid ${CYAN_B}` : undefined,
                      borderBottom: c.borderBottom ? `4px solid ${CYAN_B}` : undefined,
                    }}
                  />
                ))}
              </>
            ) : null}
          </span>
        );
      })}
    </div>
    </div>
  );
};

/* ───────────── Kanal-Figur ───────────── */

export type Pose = {ab: number; pose: string; seite?: 'links' | 'rechts'};

/**
 * Würfel-Figur unten im Bild. Wechselt die Pose mit kleinem Feder-Sprung, wippt leicht. Bilder liegen als freigestellte PNGs
 * unter `<ordner>/<pose>.png`. `aus` blendet sie in Zeitfenstern aus (z. B. wenn das Bild unten Platz braucht).
 */
export const KanalFigur: React.FC<{ordner: string; posen: Pose[]; hoehe?: number; unten?: number; aus?: Array<[number, number]>}> = ({ordner, posen, hoehe = 400, unten = 430, aus = []}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  let i = -1;
  for (let k = 0; k < posen.length; k++) if (f >= posen[k].ab) i = k;
  if (i < 0) return null;
  const p = posen[i];
  const weg = aus.find(([a, b]) => f >= a - 6 && f <= b + 6);
  const sicht = weg ? Math.min(interpolate(f, [weg[0] - 6, weg[0]], [1, 0], clamp), interpolate(f, [weg[1], weg[1] + 6], [0, 1], clamp)) : 1;
  const sprung = spring({frame: f - p.ab, fps, config: {damping: 11, stiffness: 180, mass: 0.6}});
  const wippe = Math.sin(f / 11) * 6;
  const rechts = (p.seite ?? 'rechts') === 'rechts';
  return (
    <div style={{position: 'absolute', bottom: unten + wippe, [rechts ? 'right' : 'left']: 50, height: hoehe, opacity: sicht, transform: `translateY(${(1 - sicht) * 60}px) scale(${0.86 + 0.14 * sprung})`, transformOrigin: 'bottom center', filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.6))'}}>
      <Img src={staticFile(`${ordner}/${p.pose}.png`)} style={{height: hoehe, transform: rechts ? 'none' : 'scaleX(-1)'}} />
    </div>
  );
};

/* ───────────── Live-Messwert am Objekt ───────────── */

/** Kleiner Messwert mit Label (Mono) an einer Bildstelle; Zahl rollt von `von` nach `nach` zwischen ab und ab+dauer. */
export const MessWert: React.FC<{x: number; y: number; label: string; von?: number; nach?: number; einheit?: string; ab: number; bis: number; dauer?: number; stellen?: number; farbe?: string; text?: string; ausrichten?: 'links' | 'mitte' | 'rechts'}> = ({x, y, label, von = 0, nach = 0, einheit = '', ab, bis, dauer = 20, stellen = 0, farbe = GOLD, text, ausrichten = 'mitte'}) => {
  const f = useCurrentFrame();
  if (f < ab || f > bis + 8) return null;
  const rein = interpolate(f, [ab, ab + 8], [0, 1], clamp) * interpolate(f, [bis, bis + 8], [1, 0], clamp);
  const t = glatt(Math.max(0, Math.min(1, (f - ab) / dauer)));
  const wert = (von + (nach - von) * t).toLocaleString('de-DE', {minimumFractionDigits: stellen, maximumFractionDigits: stellen});
  const tx = ausrichten === 'links' ? '0%' : ausrichten === 'rechts' ? '-100%' : '-50%';
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(${tx}, -50%)`, opacity: rein, textAlign: ausrichten === 'mitte' ? 'center' : ausrichten === 'links' ? 'left' : 'right', pointerEvents: 'none', padding: '14px 34px 18px', borderRadius: 24, background: 'radial-gradient(closest-side, rgba(5,7,13,0.82), rgba(5,7,13,0.55))'}}>
      <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 120, lineHeight: 0.95, color: farbe, letterSpacing: '-0.03em', textShadow: `0 0 30px ${farbe}55, 0 6px 24px rgba(0,0,0,0.8)`}}>
        {text ?? wert}
        {einheit ? <span style={{fontSize: 48, fontWeight: 700, marginLeft: 10, color: HELL}}>{einheit}</span> : null}
      </div>
      <div style={{marginTop: 10, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: '0.12em', color: HELL, opacity: 0.85}}>{label}</div>
    </div>
  );
};

/* ───────────── Feldwellen ───────────── */

/** Pulsierende Feldbögen um einen Punkt (Magnetfeld, Funk). Stärke 0–1. */
export const FeldWellen: React.FC<{x: number; y: number; ab: number; bis: number; staerke?: number; farbe?: string; radius?: number}> = ({x, y, ab, bis, staerke = 1, farbe = CYAN_B, radius = 420}) => {
  const f = useCurrentFrame();
  if (f < ab || f > bis + 10) return null;
  const rein = interpolate(f, [ab, ab + 10], [0, 1], clamp) * interpolate(f, [bis, bis + 10], [1, 0], clamp);
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: rein * staerke, mixBlendMode: 'screen'}}>
      {Array.from({length: 6}, (_, k) => {
        const phase = ((f - ab) / 34 + k / 6) % 1;
        const r = 40 + phase * radius;
        return <ellipse key={k} cx={x} cy={y} rx={r} ry={r * 0.42} fill="none" stroke={farbe} strokeWidth={4} opacity={(1 - phase) * 0.9} />;
      })}
    </svg>
  );
};

/* ───────────── Kurze Akzent-Tafel ───────────── */

export const Stempel: React.FC<{text: string; ab: number; bis: number; top?: number; farbe?: string}> = ({text, ab, bis, top = 820, farbe = AKZENT}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < ab || f > bis + 8) return null;
  const s = spring({frame: f - ab, fps, config: {damping: 12, stiffness: 220}});
  const raus = interpolate(f, [bis, bis + 8], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', opacity: raus, pointerEvents: 'none'}}>
      <div style={{padding: '14px 34px 18px', border: `6px solid ${farbe}`, borderRadius: 14, color: farbe, fontFamily: INTER, fontWeight: 900, fontSize: 96, letterSpacing: '0.02em', transform: `rotate(-6deg) scale(${1.6 - 0.6 * s})`, background: 'rgba(5,7,13,0.55)'}}>{text}</div>
    </div>
  );
};
