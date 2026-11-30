#!/usr/bin/env python3
"""Stellt Figuren vor Grün (#00FF00) frei: PNG mit Alpha, Grünstich an den Kanten entfernt, auf den Inhalt zugeschnitten.

  python3 studio/scripts/gruen-freistellen.py <eingang.jpg|png> <ausgang.png> [--rand=12]
"""
import sys

import numpy as np
from PIL import Image

ein, aus = sys.argv[1], sys.argv[2]
rand = next((int(a.split('=')[1]) for a in sys.argv[3:] if a.startswith('--rand=')), 12)

bild = np.asarray(Image.open(ein).convert('RGB')).astype(np.float32)
r, g, b = bild[..., 0], bild[..., 1], bild[..., 2]
andere = np.maximum(r, b)
gruen = g - andere  # > 0 heißt grünlich

# Alpha: klar grün -> 0, kein Grün -> 1, dazwischen weich
alpha = 1.0 - np.clip((gruen - 25.0) / 70.0, 0.0, 1.0)
# Hintergrund ist fast reines Grün: harte Maske dafür
alpha[(g > 170) & (r < 120) & (b < 120)] = 0.0

# Grünstich entfernen (Despill): Grün nie höher als der Mittelwert von Rot und Blau + etwas
grenze = (r + b) / 2.0 + 18.0
g2 = np.where(g > grenze, grenze, g)
rgb = np.stack([r, g2, b], axis=-1)

rgba = np.concatenate([rgb, (alpha * 255.0)[..., None]], axis=-1).clip(0, 255).astype(np.uint8)
img = Image.fromarray(rgba)

# auf Inhalt zuschneiden
ys, xs = np.where(alpha > 0.05)
if len(xs):
    x0, x1 = max(0, xs.min() - rand), min(img.width, xs.max() + rand)
    y0, y1 = max(0, ys.min() - rand), min(img.height, ys.max() + rand)
    img = img.crop((x0, y0, x1, y1))
img.save(aus)
print(f'{aus}: {img.width}x{img.height}')
