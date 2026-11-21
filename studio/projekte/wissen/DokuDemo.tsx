import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Sfx} from '../../kit/Stage';
import type {SfxName} from '../../kit/Stage';
import {SzeneBereit, useSzeneLaden} from '../../kit/Modell3D';
import type {Project} from '../types';
import {AKZENT, HELL, clamp, outQuint, zahl} from './bausteine';
import {M, Signal, Ton} from './mittel';

/**
 * Doku-Demo 16:9 (2026-11-20): zeigt, wie die Bausteine einer langen Doku zusammenspielen –
 * Google-Flow-Bild, Remotion-3D, Website-Screenshot, Effekte und Sounds – unter einem Look (Grading, Korn, Vignette).
 * Ohne Stimme (nur Armans Klon erlaubt); Beispiel-Etiketten oben links gibt es nur in dieser Demo.
 */

const P = 'projekte/doku-demo/';
const CYAN = '#5FD4E8';
const W = 1920;
const H = 1080;

/* Szenengrenzen (Frames, 30 fps) */
const A = 0; // Flow-Bild Erde–Mond
const B = 180; // Remotion 3D
const C = 400; // Screenshot
const D = 620; // Flow-Bild Reflektor + Laser-Effekt
const E = 830; // Abschluss
const ENDE = 990;

const ein = (f: number, ab: number, dauer = 20) => interpolate(f, [ab, ab + dauer], [0, 1], {...clamp, easing: outQuint});

/* ───────────── Gemeinsamer Look ───────────── */

const Korn: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity: 0.16}}>
      <svg width={W} height={H}>
        <filter id="korn">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 12} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={W} height={H} filter="url(#korn)" />
      </svg>
    </AbsoluteFill>
  );
};

const Vignette: React.FC<{staerke?: number}> = ({staerke = 0.7}) => (
  <AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(75% 70% at 50% 50%, transparent 55%, rgba(8,12,26,${staerke}) 100%)`}} />
);

/** Farbangleichung: zieht jedes fremde Bild in die Navy-Welt. */
const Grading: React.FC = () => (
  <>
    <AbsoluteFill style={{background: M.grund, mixBlendMode: 'color', opacity: 0.18}} />
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(28,38,69,0.0) 40%, rgba(14,20,36,0.55) 100%)'}} />
  </>
);

/** Nur für die Demo: welches Werkzeug gerade zu sehen ist. */
const Etikett: React.FC<{nr: number; text: string; ab: number}> = ({nr, text, ab}) => {
  const f = useCurrentFrame();
  const p = ein(f, ab + 6, 16);
  return (
    <div style={{position: 'absolute', left: 64, top: 52, display: 'flex', alignItems: 'center', gap: 16, opacity: p, transform: `translateX(${(1 - p) * -30}px)`, fontFamily: 'Space Grotesk, sans-serif'}}>
      <div style={{width: 46, height: 46, borderRadius: 12, background: AKZENT, color: '#fff', fontWeight: 700, fontSize: 26, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{nr}</div>
      <div style={{color: HELL, fontSize: 28, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', background: 'rgba(14,20,36,0.55)', padding: '8px 16px', borderRadius: 10}}>{text}</div>
    </div>
  );
};

/** Große rollende Zahl mit Einheit. */
const GrosseZahl: React.FC<{wert: number; stellen?: number; einheit: string; ab: number; dauer?: number; links: number; top: number; groesse?: number; label?: string}> = ({wert, stellen = 0, einheit, ab, dauer = 45, links, top, groesse = 170, label}) => {
  const f = useCurrentFrame();
  const p = ein(f, ab, dauer);
  const auf = ein(f, ab, 12);
  const puls = f >= ab + dauer && f < ab + dauer + 10 ? Math.sin(((f - ab - dauer) / 10) * Math.PI) : 0;
  return (
    <div style={{position: 'absolute', left: links, top, opacity: auf, transform: `translateY(${(1 - auf) * 30}px)`}}>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 22}}>
        <div style={{fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: groesse, lineHeight: 1, letterSpacing: '-0.05em', fontVariantNumeric: 'tabular-nums', color: puls > 0.05 ? AKZENT : HELL, transform: `scale(${1 + puls * 0.05})`, transformOrigin: 'left bottom', textShadow: '0 8px 40px rgba(0,0,0,0.45)'}}>
          {zahl(wert * p, stellen)}
        </div>
        <div style={{fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: groesse * 0.45, color: AKZENT}}>{einheit}</div>
      </div>
      {label ? <div style={{fontFamily: 'Inter, sans-serif', fontSize: 34, color: M.hell, marginTop: 10, opacity: ein(f, ab + dauer - 10, 15)}}>{label}</div> : null}
    </div>
  );
};

/** Flow-Bild mit langsamer Kamerafahrt + Grading. */
const FlowBild: React.FC<{src: string; von: number; bis: number; zoom: [number, number]; pan?: [[number, number], [number, number]]; ursprung?: string}> = ({src, von, bis, zoom, pan = [[0, 0], [0, 0]], ursprung = '50% 50%'}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [von, bis], [0, 1], {...clamp, easing: (x) => x * x * (3 - 2 * x)});
  const z = zoom[0] + (zoom[1] - zoom[0]) * t;
  const x = pan[0][0] + (pan[1][0] - pan[0][0]) * t;
  const y = pan[0][1] + (pan[1][1] - pan[0][1]) * t;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: M.grund}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${x}%, ${y}%) scale(${z})`, transformOrigin: ursprung}} />
      <Grading />
    </AbsoluteFill>
  );
};

/* ───────────── Übergänge (Effekte) ───────────── */

/** Lichtblitz: Korall-weißer Schleier, der hell aufgeht und wieder fällt. */
const Lichtblitz: React.FC<{bei: number}> = ({bei}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [bei - 8, bei, bei + 14], [0, 0.75, 0], clamp);
  return <AbsoluteFill style={{pointerEvents: 'none', opacity: o, background: `radial-gradient(60% 60% at 50% 50%, #FFF6EE 0%, ${AKZENT} 55%, rgba(255,107,74,0) 100%)`, mixBlendMode: 'screen'}} />;
};

/** Wisch mit Lichtkante, deckt die alte Szene von links nach rechts ab. */
const Wisch: React.FC<{bei: number}> = ({bei}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [bei - 10, bei + 10], [-0.2, 1.2], {...clamp, easing: outQuint});
  if (f < bei - 10 || f > bei + 12) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: -200, bottom: -200, left: p * W - 160, width: 320, transform: 'skewX(-14deg)', background: `linear-gradient(90deg, rgba(95,212,232,0) 0%, ${CYAN} 48%, #fff 50%, ${CYAN} 52%, rgba(95,212,232,0) 100%)`, filter: 'blur(6px)', opacity: 0.9}} />
    </AbsoluteFill>
  );
};

/** Glitch: drei versetzte Farbstreifen für wenige Frames. */
const Glitch: React.FC<{bei: number}> = ({bei}) => {
  const f = useCurrentFrame();
  const d = f - bei;
  if (d < -4 || d > 6) return null;
  const streifen = [0.18, 0.43, 0.71].map((y, i) => ({y: ((y + d * 0.07 * (i + 1)) % 1) * H, h: 26 + i * 18, x: (i % 2 ? -1 : 1) * (30 - Math.abs(d) * 4)}));
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {streifen.map((s, i) => (
        <div key={i} style={{position: 'absolute', left: s.x, right: -s.x, top: s.y, height: s.h, background: i === 1 ? AKZENT : CYAN, opacity: 0.55, mixBlendMode: 'screen'}} />
      ))}
    </AbsoluteFill>
  );
};

/** Schwebender Staub/Sterne (deterministisch). */
const Staub: React.FC<{anzahl?: number}> = ({anzahl = 60}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {Array.from({length: anzahl}, (_, i) => {
        const x = ((i * 977) % 1000) / 1000;
        const y0 = ((i * 613) % 1000) / 1000;
        const v = 0.0004 + ((i * 37) % 10) * 0.00008;
        const y = (((y0 - f * v) % 1) + 1) % 1;
        const r = 1.5 + ((i * 7) % 4);
        const o = 0.25 + 0.35 * Math.abs(Math.sin(f / 40 + i));
        return <div key={i} style={{position: 'absolute', left: x * W, top: y * H, width: r, height: r, borderRadius: '50%', background: i % 9 === 0 ? CYAN : HELL, opacity: o}} />;
      })}
    </AbsoluteFill>
  );
};

/* ───────────── 1 · Flow-Bild Erde–Mond ───────────── */

const SzeneFlowErde: React.FC = () => (
  <AbsoluteFill>
    <FlowBild src={`${P}flow-erde-mond.jpeg`} von={A} bis={B + 10} zoom={[1.02, 1.16]} pan={[[2, 1], [-1, -1]]} />
    <Staub anzahl={40} />
    <GrosseZahl wert={384400} einheit="km" ab={22} dauer={60} links={980} top={700} groesse={150} label="Abstand Erde–Mond" />
    <Etikett nr={1} text="Google Flow · KI-Bild + Kamerafahrt" ab={A} />
  </AbsoluteFill>
);

/* ───────────── 2 · Remotion 3D ───────────── */

const ErdeMond3D: React.FC<{abstand: number; laser: number; dreh: number}> = ({abstand, laser, dreh}) => {
  const handle = useSzeneLaden();
  return (
    <ThreeCanvas width={W} height={H} shadows orthographic camera={{zoom: 95, near: -200, far: 400, position: [0, 14, 20]}}>
      <hemisphereLight args={['#FFFFFF', '#56628A', 1.4]} />
      <directionalLight position={[-6, 10, 8]} intensity={1.8} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-radius={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial opacity={0.25} />
      </mesh>
      {/* Erde */}
      <group position={[-4.6, 0, 0]} rotation={[0.35, dreh, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[1.9, 64, 48]} />
          <Ton farbe="#4C6CB4" />
        </mesh>
        {[[0.5, 0.9, 0.2], [-0.4, -0.3, 0.9], [0.9, -0.6, -0.4], [-0.9, 0.5, -0.6]].map((p, i) => (
          <mesh key={i} position={(p.map((v) => (v / Math.hypot(...p)) * 1.62) as [number, number, number])} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[0.62 - i * 0.07, 24, 16]} />
            <Ton farbe={M.gruen} />
          </mesh>
        ))}
      </group>
      {/* Mondbahn */}
      <mesh position={[-4.6, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[4.6 + abstand, 0.018, 8, 160]} />
        <meshBasicMaterial color={M.mittel} transparent opacity={0.55} />
      </mesh>
      {/* Mond */}
      <mesh position={[abstand, 0, 0]} castShadow>
        <sphereGeometry args={[0.62, 48, 32]} />
        <Ton farbe={M.hell} />
      </mesh>
      <Signal von={[-2.6, 0.1, 0]} nach={[abstand - 0.7, 0.1, 0]} t={laser} teile={22} />
      <SzeneBereit handle={handle} />
    </ThreeCanvas>
  );
};

const Szene3D: React.FC = () => {
  const f = useCurrentFrame();
  const g = f - B;
  const abstand = interpolate(g, [40, 170], [0, 1.6], {...clamp, easing: outQuint});
  const laser = interpolate(g, [10, 40], [0, 1], clamp);
  const kamera = interpolate(g, [0, 220], [1.08, 1], clamp);
  return (
    <AbsoluteFill style={{background: `radial-gradient(80% 70% at 45% 50%, ${M.grundHell} 0%, ${M.grund} 75%)`}}>
      <AbsoluteFill style={{transform: `scale(${kamera})`}}>
        <ErdeMond3D abstand={abstand} laser={laser} dreh={g / 90} />
      </AbsoluteFill>
      <Staub anzahl={30} />
      <GrosseZahl wert={3.8} stellen={1} einheit="cm" ab={B + 60} dauer={50} links={1180} top={170} groesse={190} label="wandert der Mond pro Jahr weg" />
      <Etikett nr={2} text="Remotion · 3D-Animation + Zahl" ab={B} />
    </AbsoluteFill>
  );
};

/* ───────────── 3 · Website-Screenshot ───────────── */

const SzeneScreenshot: React.FC = () => {
  const f = useCurrentFrame();
  const g = f - C;
  const fahrt = interpolate(g, [0, 120], [0, 1], {...clamp, easing: (x) => 1 - Math.pow(1 - x, 3)});
  const s = 0.62 + (1.55 - 0.62) * fahrt;
  const fx = 720 + (575 - 720) * fahrt;
  const fy = 450 + (345 - 450) * fahrt;
  const rotY = -16 * (1 - fahrt);
  const rotX = 9 * (1 - fahrt);
  const marker = interpolate(g, [110, 150], [0, 1], {...clamp, easing: outQuint});
  const dim = interpolate(g, [105, 135], [0, 0.62], clamp);
  return (
    <AbsoluteFill style={{background: `radial-gradient(80% 70% at 50% 45%, ${M.grundHell} 0%, ${M.grund} 80%)`, perspective: 2200}}>
      <Staub anzahl={25} />
      <AbsoluteFill style={{transform: `rotateY(${rotY}deg) rotateX(${rotX}deg)`, transformStyle: 'preserve-3d'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: 1440, height: 900, transformOrigin: '0 0', transform: `translate(${W / 2 - fx * s}px, ${H / 2 - fy * s}px) scale(${s})`, borderRadius: 18, overflow: 'hidden', boxShadow: '0 40px 120px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.08)'}}>
          <Img src={staticFile(`${P}screenshot-wiki.png`)} style={{width: 1440, height: 1800, display: 'block'}} />
          {/* Abdunkeln außer der Markierung */}
          <div style={{position: 'absolute', left: 360, top: 330, width: 430, height: 30, borderRadius: 6, boxShadow: `0 0 0 3000px rgba(14,20,36,${dim})`}} />
          {/* Leuchtmarker */}
          <div style={{position: 'absolute', left: 356, top: 331, width: 438 * marker, height: 28, borderRadius: 5, background: AKZENT, opacity: 0.42, mixBlendMode: 'multiply'}} />
          <div style={{position: 'absolute', left: 356, top: 357, width: 438 * marker, height: 4, borderRadius: 2, background: AKZENT}} />
        </div>
      </AbsoluteFill>
      <Vignette staerke={0.5} />
      <Etikett nr={3} text="Website-Screenshot · Beleg mit Marker" ab={C} />
    </AbsoluteFill>
  );
};

/* ───────────── 4 · Flow-Bild + Laser-Effekt ───────────── */

/** Laser-Puls über dem Flow-Bild: Pulse laufen den linken Strahl hinab, den rechten hinauf; Treffer blitzt. `zoom` = aktueller Bildzoom um `ziel`. */
const LaserEffekt: React.FC<{runter: [number, number]; hoch: [number, number]; ziel: [number, number]; ab: number; zoom: (f: number) => number}> = ({runter, hoch, ziel, ab, zoom}) => {
  const f = useCurrentFrame();
  const g = f - ab;
  if (g < 0) return null;
  const z = zoom(f);
  const abb = (p: [number, number]): [number, number] => [ziel[0] + (p[0] - ziel[0]) * z, ziel[1] + (p[1] - ziel[1]) * z];
  const [r, h, t] = [abb(runter), abb(hoch), ziel];
  const periode = 40;
  const pulse = [0, 1, 2].map((k) => {
    const u = (g - k * 14) / periode;
    if (u < 0) return null;
    const ph = u % 1;
    if (ph < 0.5) {
      const q = ph * 2;
      return {x: r[0] + (t[0] - r[0]) * q, y: r[1] + (t[1] - r[1]) * q, farbe: AKZENT};
    }
    const q = (ph - 0.5) * 2;
    return {x: t[0] + (h[0] - t[0]) * q, y: t[1] + (h[1] - t[1]) * q, farbe: CYAN};
  });
  const naehe = Math.min(...pulse.map((p) => (p ? Math.hypot(p.x - t[0], p.y - t[1]) : 999)));
  const blitz = Math.max(0, 1 - naehe / 90);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={W} height={H}>
        {pulse.map((p, i) => (p ? <circle key={i} cx={p.x} cy={p.y} r={11} fill="#fff" stroke={p.farbe} strokeWidth={6} style={{filter: `drop-shadow(0 0 16px ${p.farbe})`}} /> : null))}
        <circle cx={t[0]} cy={t[1]} r={34 + blitz * 50} fill="none" stroke={CYAN} strokeWidth={3} opacity={0.25 + blitz * 0.7} />
        <circle cx={t[0]} cy={t[1]} r={10 + blitz * 14} fill="#fff" opacity={blitz * 0.9} style={{filter: `drop-shadow(0 0 24px ${CYAN})`}} />
      </svg>
    </AbsoluteFill>
  );
};

const zoomReflektor = (f: number) => interpolate(f, [D, E + 10], [1.12, 1.0], {...clamp, easing: (x) => x * x * (3 - 2 * x)});

const SzeneFlowReflektor: React.FC<{runter: [number, number]; hoch: [number, number]; ziel: [number, number]}> = ({runter, hoch, ziel}) => (
  <AbsoluteFill>
    <FlowBild src={`${P}flow-reflektor.jpeg`} von={D} bis={E + 10} zoom={[1.12, 1.0]} ursprung={`${(ziel[0] / W) * 100}% ${(ziel[1] / H) * 100}%`} />
    <LaserEffekt runter={runter} hoch={hoch} ziel={ziel} ab={D + 20} zoom={zoomReflektor} />
    <Staub anzahl={20} />
    <GrosseZahl wert={2.5} stellen={1} einheit="Sek." ab={D + 70} dauer={40} links={110} top={350} groesse={130} label="hin und zurück fürs Licht" />
    <Etikett nr={4} text="Flow-Bild + Remotion-Effekt darüber" ab={D} />
  </AbsoluteFill>
);

/* ───────────── 5 · Abschluss ───────────── */

const SzeneEnde: React.FC = () => {
  const f = useCurrentFrame();
  const g = f - E;
  const raus = interpolate(g, [0, 160], [1.35, 1.0], {...clamp, easing: outQuint});
  const strahlen = interpolate(g, [10, 50, 150], [0, 0.7, 0.35], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${raus})`}}>
        <FlowBild src={`${P}flow-erde-mond.jpeg`} von={E} bis={ENDE} zoom={[1.0, 1.0]} />
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: strahlen, background: `conic-gradient(from ${g * 0.4}deg at 82% 18%, rgba(255,255,255,0) 0deg, rgba(255,214,190,0.18) 12deg, rgba(255,255,255,0) 24deg, rgba(255,214,190,0.12) 40deg, rgba(255,255,255,0) 60deg, rgba(255,255,255,0) 360deg)`, mixBlendMode: 'screen'}} />
      <Staub anzahl={50} />
      <GrosseZahl wert={3.8} stellen={1} einheit="cm / Jahr" ab={E + 20} dauer={40} links={1000} top={720} groesse={140} />
      <Etikett nr={5} text="Effekte · Lichtstrahlen, Glitch, Wisch, Sounds" ab={E} />
    </AbsoluteFill>
  );
};

/* ───────────── Ton ───────────── */

const TON: Array<[SfxName, number, number]> = [
  ['reveal', 4, 0.35],
  ['kTick', 30, 0.25],
  ['kTick', 50, 0.25],
  ['kTick', 70, 0.25],
  ['kDing', 82, 0.3],
  ['whooshFast', B - 6, 0.4],
  ['energy', B + 10, 0.2],
  ['kAnstieg', B + 40, 0.3],
  ['kDing', B + 110, 0.3],
  ['swoosh', C - 8, 0.4],
  ['vPapier', C + 4, 0.35],
  ['vKritzeln', C + 110, 0.4],
  ['tink', C + 150, 0.35],
  ['glitch', D - 2, 0.35],
  ['vZap', D + 44, 0.3],
  ['vZap', D + 92, 0.3],
  ['kDing', D + 110, 0.3],
  ['whoosh', E - 6, 0.4],
  ['riser', E + 4, 0.25],
  ['successBig', E + 60, 0.3],
];

/* ───────────── Video ───────────── */

/** Zeigt Kinder nur im Bereich – ohne Sequence, damit useCurrentFrame() absolut bleibt. */
const Zeige: React.FC<{von: number; bis: number; children: React.ReactNode}> = ({von, bis, children}) => {
  const f = useCurrentFrame();
  return f >= von && f < bis ? <>{children}</> : null;
};

/** Pixel im 1920×1080-Bild: oberes Ende des Laserstrahls und Reflektor (an das Flow-Bild angepasst). */
const LASER_RUNTER: [number, number] = [942, 0];
const LASER_HOCH: [number, number] = [1472, 0];
const REFLEKTOR: [number, number] = [1253, 728];

const DokuDemo: React.FC = () => (
  <AbsoluteFill style={{background: M.grund}}>
    <Audio src={staticFile(`${P}atmo-weltall.wav`)} volume={0.55} />
    <Zeige von={A} bis={B}>
      <SzeneFlowErde />
    </Zeige>
    <Zeige von={B} bis={C}>
      <Szene3D />
    </Zeige>
    <Zeige von={C} bis={D}>
      <SzeneScreenshot />
    </Zeige>
    <Zeige von={D} bis={E}>
      <SzeneFlowReflektor runter={LASER_RUNTER} hoch={LASER_HOCH} ziel={REFLEKTOR} />
    </Zeige>
    <Zeige von={E} bis={ENDE}>
      <SzeneEnde />
    </Zeige>
    <Lichtblitz bei={B} />
    <Wisch bei={C} />
    <Glitch bei={D} />
    <Lichtblitz bei={E} />
    <Vignette />
    <Korn />
    {TON.map(([n, at, v], i) => (
      <Sfx key={i} name={n} at={at} volume={v} />
    ))}
  </AbsoluteFill>
);

export const dokuDemo: Project[] = [{id: 'Doku-Demo', component: DokuDemo, format: 'landscape', durationInFrames: ENDE, fps: 30, ordner: 'Wissen'}];
