#!/usr/bin/env python3
"""
Misst ein fertiges Short mit denselben Werten wie die Vorbild-Analyse im Browser
(36 x 64 px, alle 0,4 s, Schwellen wie in vorbild-analyse-2026-12-02.md).

  python3 studio/scripts/vorbild-messen.py kanal/shorts/<Woche>/Clip-1/Short.mp4
  python3 studio/scripts/vorbild-messen.py Short.mp4 --bogen out/bogen.jpg   # + Kontaktbogen (24 Bilder)
  python3 studio/scripts/vorbild-messen.py Short.mp4 --json                   # Maschinen-Ausgabe

Ausgabe: Länge, harte Schnitte (Cluster), Bewegung, Standbild-Anteil, Helligkeit,
Farbanteil, Text-Belegung oben/mitte/unten – und ein Abgleich gegen die Zielwerte
der drei Vorbilder. Kein Netz, kein Download, nur ffmpeg + numpy.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

SCHRITT = 0.4
W, H = 36, 64

# Zielwerte aus den Top-3-Reels je Vorbild (Messung 2026-12-02)
ZIELE = {
    'app.engineering': {'dauer': (65, 92), 'cluster_pro_min': (0, 6), 'bewegung': (5, 10), 'standbild': (0, 15), 'hell': (30, 45)},
    'scroll.engineer': {'dauer': (90, 160), 'cluster_pro_min': (7, 16), 'bewegung': (10, 26), 'standbild': (0, 10), 'hell': (50, 165)},
    'speedy_devv': {'dauer': (78, 116), 'cluster_pro_min': (7, 13), 'bewegung': (10, 16), 'standbild': (0, 10), 'hell': (25, 50)},
}


def dauer(pfad: str) -> float:
    out = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', pfad,
    ])
    return float(out.decode().strip())


def bilder(pfad: str, w: int, h: int, fps: float) -> np.ndarray:
    roh = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', pfad, '-vf', f'fps={fps},scale={w}:{h}:flags=area',
        '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
    ])
    return np.frombuffer(roh, np.uint8).reshape(-1, h, w, 3).astype(np.float32)


def messen(pfad: str) -> dict:
    d = dauer(pfad)
    f = bilder(pfad, W, H, 1 / SCHRITT)
    diffs = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2, 3))
    hell = f.mean(axis=(1, 2, 3))
    mx, mn = f.max(axis=3), f.min(axis=3)
    akzent = ((mx > 120) & ((mx - mn) / np.maximum(mx, 1) > 0.5)).mean(axis=(1, 2))

    schnitt_t = [round((i + 1) * SCHRITT, 1) for i, x in enumerate(diffs) if x > 28]
    cluster, letzt = [], -9.0
    for t in schnitt_t:
        if t - letzt > 1.0:
            cluster.append(t)
        letzt = t

    # Text-Belegung: Anteil sehr heller, fast farbloser Pixel je Drittel (Untertitel/Titel/HUD)
    g = bilder(pfad, 108, 192, 1)
    weiss = (g.min(axis=3) > 215) & ((g.max(axis=3) - g.min(axis=3)) < 25)
    drittel = {
        'oben': float(weiss[:, :64].mean() * 100),
        'mitte': float(weiss[:, 64:128].mean() * 100),
        'unten': float(weiss[:, 128:].mean() * 100),
    }

    return {
        'datei': pfad,
        'dauer': round(d, 1),
        'schnitt_cluster': len(cluster),
        'cluster_pro_min': round(len(cluster) / d * 60, 1),
        'cluster_zeiten': cluster,
        'bewegung': round(float(diffs.mean()), 1),
        'standbild': round(float((diffs < 1.5).mean() * 100)),
        'laengster_stillstand_s': round(laengste_folge(diffs < 1.5) * SCHRITT, 1),
        'hell': round(float(hell.mean())),
        'farbe_pct': round(float(akzent.mean() * 100), 2),
        'weiss_pct': {k: round(v, 2) for k, v in drittel.items()},
    }


def laengste_folge(maske: np.ndarray) -> int:
    best = cur = 0
    for m in maske:
        cur = cur + 1 if m else 0
        best = max(best, cur)
    return best


def abgleich(m: dict) -> list[str]:
    zeilen = []
    for name, z in ZIELE.items():
        treffer, fehl = 0, []
        for key, (lo, hi) in z.items():
            wert = m[key]
            if lo <= wert <= hi:
                treffer += 1
            else:
                fehl.append(f'{key} {wert} (Ziel {lo}–{hi})')
        zeilen.append(f'  {name:16s} {treffer}/{len(z)}  ' + ('passt' if not fehl else 'abweichend: ' + '; '.join(fehl)))
    return zeilen


def bogen(pfad: str, ziel: str, d: float, n: int = 24, spalten: int = 8) -> None:
    from PIL import Image, ImageDraw

    bw, bh = 180, 320
    zeiten = [0.3 + i * (d - 0.6) / (n - 1) for i in range(n)]
    zeilen = (n + spalten - 1) // spalten
    blatt = Image.new('RGB', (bw * spalten, bh * zeilen), 'black')
    for i, t in enumerate(zeiten):
        roh = subprocess.check_output([
            'ffmpeg', '-v', 'error', '-ss', f'{t:.2f}', '-i', pfad, '-frames:v', '1',
            '-vf', f'scale={bw}:{bh}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
        ])
        bild = Image.frombytes('RGB', (bw, bh), roh)
        ImageDraw.Draw(bild).text((6, 4), f'{t:.1f}', fill=(255, 230, 0))
        blatt.paste(bild, ((i % spalten) * bw, (i // spalten) * bh))
    Path(ziel).parent.mkdir(parents=True, exist_ok=True)
    blatt.save(ziel, quality=88)


def main() -> None:
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(1)
    pfad = args[0]
    m = messen(pfad)
    if '--bogen' in args:
        bogen(pfad, args[args.index('--bogen') + 1], m['dauer'])
    if '--json' in args:
        print(json.dumps(m, ensure_ascii=False, indent=2))
        return
    print(f"{Path(pfad).name}: {m['dauer']} s · {m['schnitt_cluster']} Schnitte ({m['cluster_pro_min']}/min) · "
          f"Bewegung {m['bewegung']} · Standbild {m['standbild']} % (längster {m['laengster_stillstand_s']} s) · "
          f"Helligkeit {m['hell']} · Farbe {m['farbe_pct']} %")
    print(f"  Weiß (Text) oben/mitte/unten: {m['weiss_pct']['oben']} / {m['weiss_pct']['mitte']} / {m['weiss_pct']['unten']} %")
    print('Abgleich mit den Vorbildern:')
    print('\n'.join(abgleich(m)))


if __name__ == '__main__':
    main()
