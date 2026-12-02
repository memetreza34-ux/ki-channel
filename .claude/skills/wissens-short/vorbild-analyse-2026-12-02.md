# Vorbild-Analyse 2026-12-02: Top-3 je Vorbild

Vierte Runde. Anlass (Arman): „Wir kommen nicht nah genug an unsere Vorbilder.“ Diesmal nicht beliebige Reels, sondern **je Kanal die 3 meistgesehenen** (alle Reels des Profils nach Aufrufen sortiert).

**Methode:** Eingeloggter Browser, nichts heruntergeladen (Skill `vorbild-analyse`). Pro Reel 24 Bilder als Kontaktbogen + Messung alle 0,4 s (36 × 64 px). Dieselbe Messung für unsere Shorts: `npm run messen -- <Short.mp4>`.

Nie übernehmen: Name, Logo, konkrete Themen, Sätze oder Videos. Nur Machart.

---

## 1 · Die 9 Reels

„Teilen“ = Papierflieger-Zahl. Schnitte = harte Bildwechsel, zu Gruppen zusammengefasst (Abstand > 1 s).

| Kanal | Reel (Thema) | Aufrufe | Länge | Likes | Kommentare | **Teilen** | Schnitte/min | Bewegung | Standbild | Hell | Farbe |
|---|---|---|---|---|---|---|---|---|---|---|---|
| speedy_devv | Touchscreen + Handschuh | 18,4 Mio. | 85 s | 766.000 | 2.765 | **189.000** | 12 | 15,7 | 0 % | 50 | 2,1 % |
| speedy_devv | Handy-Tastatur errät Wörter | 10,9 Mio. | 79 s | 507.000 | 10.900 | **180.000** | 7 | 11,2 | 5 % | 47 | 5,4 % |
| speedy_devv | Prozessor-Namen (i5 vs i7) | 6,1 Mio. | 115 s | 258.000 | 959 | **69.000** | 9 | 10,1 | 10 % | 26 | 4,0 % |
| scroll.engineer | Mercedes-Scheinwerfer schneidet Loch ins Fernlicht | 7,5 Mio. | 93 s | 228.000 | 3.005 | **52.100** | 11 | 25,7 | 1 % | 57 | 0 % |
| scroll.engineer | AirTag ohne GPS | 6,4 Mio. | 98 s | 235.000 | 878 | **78.200** | 7 | 10,9 | 10 % | 59 | 1,9 % |
| scroll.engineer | Google Maps kennt den Stau vorher | 5,8 Mio. | 158 s | 206.000 | 624 | **67.600** | 15 | 16,8 | 3 % | 163 | 5,0 % |
| app.engineering | Japan bremst Shinkansen vor Erdbeben | 4,7 Mio. | 66 s | 269.000 | 1.365 | **40.700** | 2 | 5,5 | 2 % | 36 | 1,3 % |
| app.engineering | Treffer hinter der Wand (Ping) | 4,5 Mio. | 73 s | – | – | – | 0 | 3,3 | 27 % | 26 | – |
| app.engineering | Singapur: Maut per Satellit | 0,9 Mio. | 90 s | 32.700 | 478 | **18.700** | 5 | 9,6 | 4 % | 40 | 2,4 % |
| **wir** | Kontaktlos (Clip-1, 30.11.) | – | **61 s** | | | | 15 | 15,9 | 4 % | 59 | 3,1 % |
| **wir** | Phantomstau (Clip-1, 23.11.) | – | **59 s** | | | | 0 | 4,8 | 0 % | 34 | 0,3 % |
| **wir** | Ampel-Sensor (Clip-4, 23.11.) | – | **60 s** | | | | 1 | 3,5 | **46 %** | 41 | 0,6 % |

**Lesart:** Bildtempo, Bewegung, Helligkeit und Farbanteil liegen bei Kontaktlos schon **im Bereich der Vorbilder**. Die Bildmaschine ist nicht mehr das Hauptproblem. Die Lücken liegen bei Länge, Thema/Hook, Schluss und ein paar festen Bildelementen.

---

## 2 · Was alle 9 gemeinsam haben

1. **Länge 66–158 s, Mitte ≈ 90 s.** Kein Top-Reel ist kürzer als 65 s. Unsere sind alle 59–61 s. Die Vorbilder erzählen 5–7 Kettenglieder, wir 3–4.
2. **Satz 1 = Name + Widerspruch.** Marke, Ort oder echtes Ereignis plus ein Rätsel, das jeder sofort versteht:
   - „Mercedes hat Scheinwerfer gebaut, die Fernlicht geben, ohne zu blenden.“
   - „Ein AirTag hat kein GPS, kein Netz, kein WLAN.“ (und findet trotzdem den Koffer)
   - „Dieser i7 ist langsamer als dieser i5.“
   - „2011 hat Japan seinen eigenen Zügen den Strom abgestellt.“
   - „Dein Handy ignoriert deine Handschuhe.“
   Unser Kontaktlos-Hook („Deine Bankkarte hat keinen Akku“) hat den Widerspruch, aber keinen Namen.
3. **Teilen ist der Motor.** 19.000–189.000 Mal geteilt, das sind 15–37 % der Likes. Die Themen sind Dinge, über die man mit jemandem redet („schick das dem mit nassen Händen“). Das Ende löst das Teilen aus:
   - speedy_devv: Video endet in einer nachgebauten Instagram-Oberfläche, Finger tippt auf Teilen / Folgen.
   - scroll.engineer: Schluss als offene Frage („… Scheinwerfer wie diese? Oder ablenkend?“) → 3.000 Kommentare.
   - app.engineering: Ergebnis-Zähler springt (0 entgleist / 0 verletzt), dann Rückgriff auf den Zuschauer.
4. **Ein Zustand ist das ganze Video sichtbar.** app: `POWER ● LIVE → CUT`, `SPEED ~270 → ~100`, Kapitel-Leiste `ROAD → MAP → SPACE`. scroll: Status-Chip `● BROADCASTING → REPORTED → NEARBY → PRECISE`, Tacho `65 mph live / usual 65`. speedy: Sensor-Zahlen `100 100 100 → 81 62 84`. Kontaktlos hat einzelne Zahlentafeln, aber keine durchgehende Anzeige.
5. **Echte Anker.** 8 von 9 schneiden 1–3 echte Dinge ein: Pressefoto (Mercedes-Scheinwerfer, ERP-Brücke), Firmenlogo (JR East, Google Maps), Personenfoto (Ken Kocienda), Produktfoto (Intel-Chip), nachgebaute Oberflächen (Wo-ist?-App, Google-Suche, Tastatur). Kontaktlos: keine.
6. **Untertitel:** Satzstück 3–5 Wörter in dunkler Pille, kommende Wörter grau, aktives Wort fett und unterstrichen (scroll, app). speedy: oben, aktives Wort in Eckklammern, dazu kleine Emoji-Symbole im Text (📱 ⚡ 💦).
7. **Fast farblos.** scroll.engineer 0–5 % Farbpixel, Objekte weiß/grau wie Ton-Modelle, eine Signalfarbe. Helligkeit frei: dunkel (Mercedes), schiefergrau (AirTag), ganz hell (Maps, 163).
8. **Menschen kommen vor.** speedy: Avatar des Machers (2 von 3 Hits). scroll: gesichtslose graue Puppen als Statisten (AirTag). app: Voxel-Männchen. Bei uns aus (Arman, 2026-11-30) – Statisten ohne Gesicht wären ein Mittelweg, Entscheidung offen.
9. **Kleines Siegel** oben links „GENERATED ILLUSTRATION“ / „Volume illustration“ (scroll, speedy). Bei uns `EckTag`.

---

## 3 · Lücken, nach Wirkung sortiert

| # | Lücke | Wirkung | Werkzeug im Repo |
|---|---|---|---|
| 1 | Länge innerhalb 60–80 s ausreizen (Armans Regel bleibt), 5–7 Kettenglieder dichter erzählen | Verweildauer, Tiefe | **Agent `skript-kritiker`** (neu) prüft vor der Aufnahme |
| 2 | Hook mit Name (Marke/Ort/Ereignis) + Widerspruch | Klick-/Wisch-Stopp | `skript-kritiker`, Themenliste unten |
| 3 | Schluss mit Teilen- oder Kommentar-Auslöser | Teilen = Reichweite | **`TeilenEnde`** (neu, `vorbild-bausteine.tsx`) |
| 4 | Ein Zustand ganzes Video sichtbar | Orientierung | `StoryHud`, `StatusChip` (vorhanden) → jetzt Pflicht im `video-kritiker` |
| 5 | 1–3 echte Einschübe (Foto, Logo, Oberfläche) | Glaubwürdigkeit | **`FotoEinschub`** (neu), `PhoneMockup` (vorhanden); Fotos nur mit Freigabe, Quelle in die Caption |
| 6 | Untertitel-Pille mit unterstrichenem Wort | Ruhe, Lesbarkeit | `UntertitelLauf … unterstrich` (neu) oder weiter `UntertitelOben` |
| 7 | Messen statt schätzen | Abstand zum Vorbild als Zahl | **`npm run messen -- <Short.mp4>`** (neu) |
| 8 | Statisten (gesichtslose Figuren) | Nähe, Größenvergleich | offen – Armans Entscheidung |

## 4 · Zielwerte für unsere Shorts

| Wert | Ziel | Kontaktlos |
|---|---|---|
| Länge | 60–80 s (170–220 Wörter), oberes Ende anstreben. Arman, 2026-12-02: Regel bleibt, nicht auf Vorbild-Länge (≈ 90 s) gehen | 61 s (am unteren Rand) |
| Satz 1 | Name + Widerspruch, ≤ 14 Wörter | Widerspruch ja, Name nein |
| Schnitte/min | 5–12 (oder 0–2 bei Kamerafahrt durch eine Welt) | 14,7 (knapp drüber) |
| Standbild | < 10 % | 4 % ✓ |
| Durchgehende Anzeige | ja (HUD oder Status-Chip) | nein ✗ |
| Echte Einschübe | 1–3 | 0 ✗ |
| Schluss | Frage oder Teilen-Auslöser aus der Geschichte, dann Loop | – |

## 5 · Themen-Muster für die Nische (Fakten vor Verwendung prüfen)

Nicht deren Themen. Deutsche Namen + Widerspruch, Alltag:

- **Deutsche Bahn:** „Ein Zug mit 5 Minuten 59 Verspätung gilt als pünktlich.“ (DB-Pünktlichkeitsdefinition)
- **Flugmodus:** „Im Flugmodus funkt dein Handy nicht – aber GPS geht trotzdem.“
- **Aldi/Lidl-Kasse:** „Warum Aldi den Strichcode mehrfach auf die Packung druckt.“
- **Toll Collect:** „Über der Autobahn hängen Brücken, die jeden Lkw zählen – und dich nicht blitzen.“
- **Blitzer ohne Radar:** „Manche Blitzer sehen dich gar nicht – sie spüren deine Reifen.“ (Piezo-Sensoren im Asphalt)
- **Mercedes Drive Pilot / Tesla:** echtes Ereignis mit Datum, Marke im Titel.

## 6 · Werkzeuge, die mit dieser Runde dazugekommen sind

- `studio/scripts/vorbild-messen.py` (`npm run messen`) – gleiche Messung wie im Browser, Abgleich gegen alle drei Vorbilder, optional Kontaktbogen (`--bogen`).
- `.claude/skills/vorbild-analyse/` – die Browser-Methode zum Wiederholen (Ranking, Messung, Kontaktbögen).
- `.claude/agents/skript-kritiker.md` – prüft das Skript vor der Aufnahme auf Hook, Länge, Kette, Zustand, Schluss.
- `studio/projekte/wissen/vorbild-bausteine.tsx` – `FotoEinschub`, `TeilenEnde`; Vorschau-Composition `Vorbild-Bausteine`.
- `UntertitelLauf` hat die Option `unterstrich`.
