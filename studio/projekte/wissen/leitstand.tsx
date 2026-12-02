import React, {useMemo} from 'react';
import type {Caption} from '@remotion/captions';
import {createTikTokStyleCaptions} from '@remotion/captions';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Kino} from '../../kit/Kino3D';
import {SzeneBereit, useSzeneLaden} from '../../kit/Modell3D';
import {AKZENT, HELL, clamp, outQuint} from './bausteine';
import type {IsoKamera} from './mittel';

/**
 * Leitstand-Bausteine (Vorbild-Analyse 2026-11-29, app.engineering-Art):
 * StoryHud (Statusleiste oben, ganzes Video), Chip (Etikett am Objekt), PunchTafel (große Pointe),
 * UntertitelLauf (grau → weiß, ein Schlüsselwort farbig), RasterBuehne (dunkle isometrische 3D-Welt mit Raster).
 */

export const CYAN = '#4FD8F0';
export const NACHT = {grund: '#0A0F1E', boden: '#0E1528', block: '#141D36', blockHell: '#1B2747', linie: '#22304F', grau: '#6E7A96'};
const MONO = 'JetBrains Mono, monospace';
const INTER = 'Inter, sans-serif';

const ein = (f: number, ab: number, d = 10) => interpolate(f, [ab, ab + d], [0, 1], {...clamp, easing: outQuint});

/* ───────────── Story-HUD ───────────── */

export type HudFeld = {label: string; wert: string; einheit?: string; farbe?: string; punkt?: 'an' | 'aus' | 'warn'; seit?: number};

/**
 * Kleine Statusleiste oben (y ≈ 110–330). Erzählt die Geschichte in 1–2 Messwerten.
 * `seit` = Frame, an dem der Wert zuletzt umsprang (kurzer Puls). `zellen` = optionales Raster (z. B. 22 Autos), je Zelle eine Farbe.
 */
export const StoryHud: React.FC<{ort: string; felder: HudFeld[]; zellen?: string[]; zellenLabel?: string; top?: number; sicht?: number}> = ({ort, felder, zellen, zellenLabel, top = 180, sicht = 1}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top, opacity: sicht, fontFamily: MONO, pointerEvents: 'none'}}>
      <div style={{display: 'flex', gap: 14}}>
        {felder.map((x, i) => {
          const puls = x.seit !== undefined && f >= x.seit && f < x.seit + 12 ? Math.sin(((f - x.seit) / 12) * Math.PI) : 0;
          const farbe = x.farbe ?? HELL;
          const punktFarbe = x.punkt === 'warn' ? AKZENT : x.punkt === 'aus' ? NACHT.grau : CYAN;
          return (
            <div key={i} style={{flex: 1, padding: '14px 22px 16px', borderRadius: 14, background: 'rgba(12,18,34,0.86)', border: `1.5px solid ${puls > 0 ? farbe : 'rgba(120,140,180,0.28)'}`, boxShadow: puls > 0 ? `0 0 ${24 * puls}px ${farbe}55` : 'none'}}>
              <div style={{fontSize: 26, letterSpacing: '0.1em', color: '#8E9AB6', fontWeight: 700}}>{x.label}</div>
              <div style={{display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4}}>
                {x.punkt ? <div style={{width: 14, height: 14, borderRadius: 7, background: punktFarbe, boxShadow: `0 0 10px ${punktFarbe}`, alignSelf: 'center'}} /> : null}
                <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 50, color: farbe, letterSpacing: '-0.02em', transform: `scale(${1 + 0.06 * puls})`, transformOrigin: 'left center'}}>{x.wert}</div>
                {x.einheit ? <div style={{fontSize: 24, color: HELL, opacity: 0.75}}>{x.einheit}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12}}>
        <div style={{fontSize: 26, letterSpacing: '0.12em', color: '#8E9AB6', fontWeight: 700}}>{ort}</div>
        {zellenLabel ? <div style={{fontSize: 26, letterSpacing: '0.12em', color: '#8E9AB6', fontWeight: 700}}>{zellenLabel}</div> : null}
      </div>
      {zellen ? (
        <div style={{display: 'flex', gap: 5, marginTop: 10}}>
          {zellen.map((c, i) => (
            <div key={i} style={{flex: 1, height: 26, borderRadius: 4, background: c, boxShadow: c === AKZENT ? `0 0 8px ${AKZENT}` : 'none'}} />
          ))}
        </div>
      ) : null}
    </div>
  );
};

/* ───────────── Etiketten-Chip am Objekt ───────────── */

/**
 * Winziges Etikett (Mono, Großbuchstaben, dünner Rahmen) an einem Bildschirmpunkt. Steht `hoch` px über dem Punkt,
 * mit Haarlinie und Punkt am Objekt. `art`: 'hell' | 'warn' (Koralle) | 'cyan' | 'gruen' | 'aus' (durchgestrichen).
 */
export const Chip: React.FC<{punkt: [number, number]; text: string; ab: number; bis?: number; art?: 'hell' | 'warn' | 'cyan' | 'gruen' | 'aus'; hoch?: number; seite?: 'mitte' | 'links' | 'rechts'}> = ({punkt, text, ab, bis = 99999, art = 'hell', hoch = 90, seite = 'mitte'}) => {
  const f = useCurrentFrame();
  if (f < ab || f > bis + 8) return null;
  const s = (ab <= 0 ? 1 : ein(f, ab, 9)) * (f > bis ? interpolate(f, [bis, bis + 8], [1, 0], clamp) : 1);
  const farbe = art === 'warn' || art === 'aus' ? AKZENT : art === 'cyan' ? CYAN : art === 'gruen' ? '#5FD39A' : HELL;
  const textFarbe = art === 'aus' ? '#AEB6C8' : farbe;
  const [x, y] = punkt;
  const ty = y - hoch;
  const versatz = seite === 'links' ? '-100%' : seite === 'rechts' ? '0%' : '-50%';
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: s}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <line x1={x} y1={y} x2={x} y2={ty + 4} stroke={farbe} strokeWidth={2} strokeOpacity={0.8} strokeDasharray="4 5" />
        <circle cx={x} cy={y} r={6} fill={farbe} />
      </svg>
      <div style={{position: 'absolute', left: x, top: ty, transform: `translate(${versatz}, -100%) scale(${0.85 + 0.15 * s})`, transformOrigin: 'bottom center', padding: '7px 14px 8px', borderRadius: 6, background: 'rgba(10,15,30,0.9)', border: `2px solid ${farbe}`, color: textFarbe, fontFamily: MONO, fontWeight: 700, fontSize: 31, letterSpacing: '0.08em', whiteSpace: 'nowrap', textDecoration: art === 'aus' ? `line-through ${AKZENT} 4px` : 'none'}}>
        {text}
      </div>
    </div>
  );
};

/* ───────────── Punch-Tafel ───────────── */

/** Großer Satz in fetten Großbuchstaben auf der Pointe, wird getippt (1–2 Mal pro Video). */
export const PunchTafel: React.FC<{text: string; ab: number; bis: number; top?: number; farbe?: string; klein?: string}> = ({text, ab, bis, top = 470, farbe = HELL, klein}) => {
  const f = useCurrentFrame();
  if (f < ab || f > bis + 8) return null;
  const n = Math.min(text.length, Math.floor((f - ab) * 1.6));
  const raus = f > bis ? interpolate(f, [bis, bis + 8], [1, 0], clamp) : 1;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top, textAlign: 'center', opacity: raus, pointerEvents: 'none'}}>
      <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 104, lineHeight: 0.98, letterSpacing: '-0.02em', color: farbe, textShadow: '0 6px 30px rgba(0,0,0,0.7)', whiteSpace: 'pre-line'}}>
        {text.slice(0, n)}
        <span style={{opacity: n < text.length ? 1 : 0, color: CYAN}}>▍</span>
      </div>
      {klein ? <div style={{marginTop: 18, fontFamily: MONO, fontSize: 26, letterSpacing: '0.16em', color: NACHT.grau, opacity: ein(f, ab + 10, 10)}}>{klein}</div> : null}
    </div>
  );
};

/* ───────────── Untertitel: grau → weiß, ein Schlüsselwort farbig ───────────── */

/** `unterstrich`: das gerade gesprochene Wort fett + unterstrichen (scroll.engineer/app.engineering-Art, Analyse 2026-12-02). */
export const UntertitelLauf: React.FC<{captions: Caption[]; top?: number; farbig?: string[]; farbe?: string; seiteMs?: number; pausen?: Array<[number, number]>; unterstrich?: boolean}> = ({captions, top = 1400, farbig = [], farbe = AKZENT, seiteMs = 900, pausen = [], unterstrich = false}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {pages} = useMemo(() => createTikTokStyleCaptions({captions, combineTokensWithinMilliseconds: seiteMs}), [captions, seiteMs]);
  const jetzt = (f / fps) * 1000;
  const seite = pages.find((p) => jetzt >= p.startMs && jetzt < p.startMs + p.durationMs);
  if (!seite || pausen.some(([a, b]) => f >= a && f <= b)) return null;
  const set = new Set(farbig.map((w) => w.toLowerCase()));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
      <div style={{maxWidth: 860, padding: '10px 24px 12px', borderRadius: 12, background: 'rgba(8,12,24,0.78)', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 14px', fontFamily: INTER, fontWeight: 700, fontSize: 48, lineHeight: 1.22}}>
        {seite.tokens.map((t, i) => {
          const roh = t.text.trim();
          if (!roh) return null;
          const key = roh.replace(/[.,!?;:„“"]/g, '').toLowerCase();
          const gesprochen = jetzt >= t.fromMs;
          const c = set.has(key) ? farbe : HELL;
          const aktiv = unterstrich && jetzt >= t.fromMs && jetzt < t.toMs + 60;
          return (
            <span key={i} style={{color: c, opacity: gesprochen ? 1 : 0.38, fontWeight: aktiv ? 900 : 700, textDecoration: aktiv ? `underline ${c} 5px` : 'none', textUnderlineOffset: 10}}>
              {roh}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ───────────── RasterBuehne: dunkle isometrische Welt ───────────── */

const KameraIso: React.FC<{k: IsoKamera}> = ({k}) => {
  const {camera} = useThree();
  const w = k.winkel ?? Math.PI / 4;
  const h = k.hoehe ?? 1.1;
  camera.position.set(k.ziel[0] + Math.sin(w) * 40, k.ziel[1] + h * 40, k.ziel[2] + Math.cos(w) * 40);
  camera.zoom = k.zoom;
  camera.lookAt(...k.ziel);
  camera.updateProjectionMatrix();
  return null;
};

/** Leuchtendes Material (Linien, Lichter) – bekommt Bloom. */
export const Glimm: React.FC<{farbe: string; staerke?: number}> = ({farbe, staerke = 1}) => <meshStandardMaterial color={farbe} emissive={farbe} emissiveIntensity={staerke} roughness={0.6} toneMapped={false} />;

/** Matter Block im Nacht-Look. */
export const Matt: React.FC<{farbe: string; leuchten?: number}> = ({farbe, leuchten = 0}) => <meshStandardMaterial color={farbe} roughness={0.9} metalness={0} emissive={farbe} emissiveIntensity={leuchten} />;

/**
 * Dunkle isometrische Welt mit feinem Raster am Boden, kühlem Licht und Bloom.
 * Kamera orthografisch wie `MittelBuehne` (gleiche `IsoKamera`, gleiche `projiziereIso`-Mathematik mit Abstand 40 → `projiziereNacht`).
 */
export const RasterBuehne: React.FC<{kamera: IsoKamera; children: React.ReactNode; bloom?: number}> = ({kamera, children, bloom = 0.9}) => {
  const handle = useSzeneLaden();
  return (
    <AbsoluteFill style={{background: `radial-gradient(90% 60% at 50% 45%, #121B33 0%, ${NACHT.grund} 80%)`}}>
      <ThreeCanvas width={1080} height={1920} shadows orthographic camera={{zoom: kamera.zoom, near: -400, far: 800, position: [40, 44, 40]}}>
        <KameraIso k={kamera} />
        <color attach="background" args={[NACHT.grund]} />
        <hemisphereLight args={['#9FB4E6', '#0A0F1E', 1.1]} />
        <directionalLight position={[8, 14, 5]} intensity={1.3} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-radius={6} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color={NACHT.boden} roughness={1} />
        </mesh>
        <gridHelper args={[200, 200, NACHT.linie, NACHT.linie]} position={[0, -0.28, 0]} />
        {children}
        <Kino bloom={bloom} schwelle={0.6} vignette={0.55} />
        <SzeneBereit handle={handle} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
