import type {Caption} from '@remotion/captions';
import type {IsoKamera} from './mittel';

const FPS = 30;
const norm = (s: string) => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');

/**
 * Erzeugt aus Whisper-Captions den `bei(wort, n)`-Frame-Lookup und das knappe `ENDE` (+15 Frames nach dem letzten Wort).
 */
export const wortHelfer = (captions: Caption[], nachlaufFrames = 15) => {
  const woerter = captions.map((c) => ({w: norm(c.text), f: Math.round((c.startMs / 1000) * FPS)}));
  const bei = (wort: string, n = 1) => {
    let k = 0;
    for (const x of woerter) {
      if (x.w.startsWith(wort)) {
        k++;
        if (k === n) return x.f;
      }
    }
    return 0;
  };
  const ende = Math.round((captions[captions.length - 1].endMs / 1000) * FPS) + nachlaufFrames;
  return {bei, ende};
};

const glatt = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

export type Station3D = {f: number; k: IsoKamera};

/** Weiche Kamera-Interpolation über beliebig viele Stationen (Muster GPS-Mittel / Bundestag). */
export const kameraStationen = (stationen: Station3D[], f: number, dauer = 26): IsoKamera => {
  let k = stationen[0].k;
  for (let i = 1; i < stationen.length; i++) {
    const s = stationen[i];
    if (f < s.f) break;
    const u = glatt(Math.min(1, (f - s.f) / dauer));
    k = {
      ziel: k.ziel.map((v, j) => v + (s.k.ziel[j] - v) * u) as [number, number, number],
      zoom: k.zoom + (s.k.zoom - k.zoom) * u,
      winkel:
        k.winkel !== undefined || s.k.winkel !== undefined
          ? (k.winkel ?? Math.PI / 4) + ((s.k.winkel ?? Math.PI / 4) - (k.winkel ?? Math.PI / 4)) * u
          : undefined,
      hoehe:
        k.hoehe !== undefined || s.k.hoehe !== undefined
          ? (k.hoehe ?? 1.1) + ((s.k.hoehe ?? 1.1) - (k.hoehe ?? 1.1)) * u
          : undefined,
    };
  }
  return k;
};

export type Blick2D = {scale: number; x: number; y: number};
export type Station2D = {f: number; b: Blick2D};

/** Weiche 2D-Kamera-Stationen (Zoom & Pan für Flow-Szenenbilder / Karten / Diagramme). */
export const kamera2D = (stationen: Station2D[], f: number, dauer = 28): Blick2D => {
  let b = stationen[0].b;
  for (let i = 1; i < stationen.length; i++) {
    const s = stationen[i];
    if (f < s.f) break;
    const u = glatt(Math.min(1, (f - s.f) / dauer));
    b = {
      scale: b.scale + (s.b.scale - b.scale) * u,
      x: b.x + (s.b.x - b.x) * u,
      y: b.y + (s.b.y - b.y) * u,
    };
  }
  return b;
};
