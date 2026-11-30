# KI-Kanal (Denkwürfel) — Verbindlicher 1-Phasen-Vollautopilot mit Google Flow

## Ziel & Format
Erklärkanal mit der Nische „Die unsichtbaren Systeme deines Alltags“ (seit 2026-11-29, `kanal/NISCHE.md`) als **9:16-Shorts (1080×1920, 30 fps, 45–60 Sekunden)** und **16:9-Videos (1920×1080)**.
Es gibt **keine getrennten Nutzer-Phasen, keine manuellen Zwischenfragen und keine Freigabestopps mehr**. Der Agent führt jedes Video in **einem einzigen, durchgehenden Autopilot-Durchlauf** von der Themenwahl bis zur fertigen MP4-Datei komplett autonom aus und trifft alle kreativen und technischen Entscheidungen (Thema, Bildwelt, Referenzen, Cover-Auswahl, Bild-Nachbesserung, Schnitt) selbstständig.

---

## Die verbindliche 7-Schritte-Chronologie (1 durchgehender Lauf)

### 1. Thema, Recherche & Klick-Konzept (Autonom)
- Der Agent wählt selbstständig ein faszinierendes Thema mit starker Neugier-Lücke (Curiosity Gap) und verifizierten Zahlen/Fakten.
- Quellen und Datenstand werden geprüft und dokumentiert.
- Klickstarker Titel und Hook für die ersten 3 Sekunden werden festgelegt.

### 2. Skript & Szenen-Regieplan
- Sofortiger Einstieg ohne Vorgeplänkel.
- Unterteilung in präzise Visual Beats:
  - **Shorts (9:16):** Ø 1,8–2,5 Sekunden pro Beat (~20–30 Szenen).
  - **Longform (16:9):** Ø 3,5–5 Sekunden pro Beat.
- Der Text wird 1:1 sprechbar formuliert (Zahlen ausgeschrieben, Abkürzungen aufgelöst).

### 3. Geklonte Master-Stimme zuerst (`kanal/stimme/`)
- Der Agent erzeugt **vor** der Bildproduktion das finale Voiceover über die lokale TTS-Engine (`python3 kanal/stimme/mac-stimme-normal.py` bzw. MLX) und kürzt Pausen (`python3 kanal/stimme/pausen-kuerzen.py`).
- Audio wird normiert (-14 LUFS) in `kanal/arbeit/.../audio.wav` abgelegt.
- Die Wort- und Satzzeiten stehen damit vor dem Schnitt unverrückbar fest.

### 4. Bildwelt-Anker & Autonome Cover-Entscheidung in Google Flow (`flow-mcp`)
- **Kanal-Bildwelt (`High-Tech & Data Editorial 2.5D`):** Isometrische 3D-Bühne auf edlem dunklem Navy/Slate-Hintergrund, Korallrot und Cyan als dynamische Signalfarben, haptische 3D-Objekte, Chips, Netzwerke und Daten visualisiert. Keine kitschigen Kinder-Cartoons.
- Der Agent öffnet über **Flow MCP** (`flow_new_project`) ein Projekt in Google Flow:
  1. **Stil- & Objekt-Referenz (`00-referenz.png`):** Erzeugung des zentralen Referenzblatts, damit alle Szenen stilistisch aus einem Guss wirken.
  2. **3 Cover-Kandidaten (`A`, `B`, `C`) → Autonome Auswahl:** Der Agent generiert 3 Cover-Varianten, **schaut sie sich selbst per `read_file` an**, wählt eigenständig das klickstärkste Cover als finales `Cover.png` aus und **löscht die 2 anderen Kandidaten sofort und restlos**.

### 5. Vollautomatische Szenen-Produktion & Strenge Eigenkontrolle (`flow-mcp`)
> **Seit 2026-11-29 (Arman):** Szenen werden in Code animiert (Remotion + Three.js, Rezept A/B in Skill `wissens-short`), **nicht** aus Flow-Standbildern mit Zoom. Flow nur noch für Cover und Referenzen.

- Der Agent übergibt alle Szenen über `flow_agent_images` / `flow_generate` mit angehängter Referenz an Google Flow und lädt sie per `flow_download` direkt herunter.
- **Verbindliche Sicht- & Qualitätskontrolle durch den Agenten:**
  - Der Agent prüft jedes heruntergeladene Bild selbst visuell.
  - Weicht ein Bild ab, passt das Motiv nicht zum Satz oder gibt es visuelle Artefakte, **löscht der Agent dieses Bild sofort und generiert die Szene automatisch neu**, bis alle Szenen fehlerfrei vorliegen.

### 6. Synchronisation, Motion & Finaler Render
- Die geprüften Szenenbilder werden sekundengenau auf die Sprachspur gelegt.
- Render erfolgt über die Remotion-Engine (`npm run render -- <ID>`).

### 7. Endkontrolle & Saubere Übergabe
- Der Agent prüft das fertige Video (Audio, Untertitel, Schnitt).
- Ablage in die verbindliche Ordnerstruktur:
```text
kanal/shorts/<Montag>_bis_<Sonntag>/Clip-<n>/
  Short.mp4             (Fertiges gerendertes & geprüftes Video)
  Cover.png             (Vom Agenten ausgewähltes Sieger-Cover, Verlierer gelöscht)
  Caption.txt           (Titel, Beschreibung, Kapitel, 5 Hashtags)

kanal/arbeit/<Montag>_bis_<Sonntag>/Clip-<n>/
  (Unsichtbar/intern: script.txt, audio.wav, Rohbilder, untertitel.srt, untertitel-zeitstempel.txt)
```

---

## Gilt weiter (feste Kanalregeln)
- **Stimme nur Arman:** Klon seiner eigenen Stimme (`kanal/STIMMPROFIL.md`), nie eine fremde TTS-Stimme. Klon-Ton immer Pausen kürzen und mit Whisper gegen das Skript prüfen; fehlende Sätze einzeln nachklonen.
- **Kosten:** Flow-Bilder kosten 0 Credits. Flow-Videos kosten Credits und brauchen vorher Armans OK.
- **Text im Bild:** kaum Text, keine Quelle im Bild. Quellen, Hinweis „Bilder KI-generiert“ und „Stimme ist ein KI-Klon“ stehen in `Caption.txt`.
- **Musik:** Shorts leise eigene Musik unter der Stimme, Langvideos ohne Musik.
- **Skript:** Hook = stärkster Widerspruch, Hauptteil = eine Ursache-Kette mit höchstens 3 großen Zahlen, Schluss löst den Hook auf (Skill `wissens-short`).
- **Git:** gearbeitet wird auf `claude/studio`; pushen und nach `main` übernehmen nur mit Armans OK.
