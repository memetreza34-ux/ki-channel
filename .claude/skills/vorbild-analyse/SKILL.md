---
name: vorbild-analyse
description: Analysiert die meistgesehenen Reels der Kanal-Vorbilder (app.engineering, speedy_devv, scroll.engineer oder neue) im eingeloggten Browser – Ranking nach Aufrufen, Kontaktbögen, Messwerte – und gleicht sie mit unseren Shorts ab. Verwenden, wenn Arman sagt „wir sind nicht nah genug an den Vorbildern“, „analysier die Vorbilder“, „guck dir die besten Reels von X an“ oder ein neues Vorbild nennt.
---

# Vorbild-Analyse

Ziel: herausfinden, **was die besten Reels der Vorbilder anders machen**, als Zahl und als Bild, und daraus Bausteine, Regeln oder Agenten für unser Repo ableiten. Nie Name, Logo, Thema, Sätze oder Videos übernehmen – nur Machart.

Letzte Runde: `../wissens-short/vorbild-analyse-2026-12-02.md` (Vorlage für Aufbau und Tabellen).

## Ablauf

1. **Browser:** eingebauter Browser (`mcp__Claude_Browser__*`), Instagram ist eingeloggt. Nichts herunterladen. Fenster groß stellen: `resize_window` 1240 × 1100.
2. **Ranking:** `https://www.instagram.com/<kanal>/reels/` öffnen, dann `browser-messung.js` Teil A ausführen. Die Seite lädt nach, ältere Reels fallen oben wieder raus – deshalb sammelt das Skript beim Runter- und wieder Hochscrollen. Bei großen Profilen den Aufruf 2–3 Mal wiederholen (ein Aufruf < 45 s), bis `total` nicht mehr wächst. Ergebnis: die 3 Reels mit den meisten Aufrufen.
3. **Je Reel** (`https://www.instagram.com/reel/<id>/`): Teil B ausführen (definiert Hilfsfunktionen, misst alle 0,4 s, zeichnet die ersten 12 von 24 Bildern als Bogen über die Seite), Bildschirmfoto, dann `await window._sheet(window._T.slice(12))` und zweites Bildschirmfoto. Alles in einem `browser_batch` (navigate → Teil B → screenshot → Teil C → screenshot). Likes, Kommentare, Reposts und **Teilen** stehen rechts neben dem Video im Bildschirmfoto.
4. **Notieren je Reel:** Thema + erster Satz (aus den Untertiteln im Bogen), Länge, Aufrufe, Teilen, Messwerte, Bildwelt (Farbe, Licht, Material), Untertitel (Position, Stil), feste Anzeigen (HUD, Chips, Siegel), echte Einschübe, Menschen/Figuren, Schluss.
5. **Unsere Shorts messen:** `npm run messen -- kanal/shorts/<Woche>/Clip-<n>/Short.mp4 --bogen <scratch>/bogen.jpg` – gleiche Werte, plus Abgleich gegen die Zielbereiche in `studio/scripts/vorbild-messen.py` (`ZIELE`). Neue Messrunde → `ZIELE` aktualisieren.
6. **Repo abgleichen:** Was davon gibt es schon? `studio/projekte/wissen/leitstand.tsx` (StoryHud, Chip, PunchTafel, UntertitelLauf, RasterBuehne), `technik-bausteine.tsx` (Kapitel, StatusChip, Callout), `makro.tsx` (UntertitelOben, MessWert), `vorbild-bausteine.tsx` (FotoEinschub, TeilenEnde), `kit/Mockups.tsx` (PhoneMockup, BrowserMockup), Agenten `video-kritiker`, `skript-kritiker`.
7. **Ergebnis:** neue Datei `../wissens-short/vorbild-analyse-<Datum>.md` (Tabelle der Reels, Gemeinsamkeiten, Lücken nach Wirkung, Zielwerte, was gebaut wurde). Fehlende Bausteine bauen, an `npm run look` prüfen, Regeln nur mit Armans OK ändern.

## Messwerte (gleich im Browser und in `vorbild-messen.py`)

| Wert | Berechnung |
|---|---|
| Schnitt | mittlere Farbdifferenz zum Bild davor > 28 (von 255); Schnitte < 1 s Abstand = eine Gruppe |
| Bewegung | mittlere Differenz aller Bildpaare |
| Standbild | Anteil Bildpaare mit Differenz < 1,5 |
| Hell | mittlere Helligkeit 0–255 |
| Farbe | Anteil Pixel mit Helligkeit > 120 und Sättigung > 0,5 |

## Stolpersteine

- Nach jedem `navigate` sind die Hilfsfunktionen weg → Teil B immer mitschicken.
- Der Browser-Bereich kann ausgeblendet sein; Skripte laufen trotzdem, nur Schleifen kurz halten (< 45 s).
- `zoom` vergrößert nicht – für Details den Bogen mit weniger Spalten zeichnen (`window._sheet(zeiten, 3)`).
