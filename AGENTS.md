# Denkwürfel – Anleitung für Codex und andere Agenten

Dieses Repo gehört zum Kanal **Denkwürfel**: Nische „Die unsichtbaren Systeme deines Alltags“ (`kanal/NISCHE.md`) als animierte Erklärvideos (9:16-Shorts, 16:9-Dokus).
Du sollst hier **alles genauso können wie Claude**: Thema finden, Skript, Klon-Ton, Flow-Bilder, Animation in Remotion, Prüfen, Rendern, Ablage.
Die Regeln stehen in den Dateien unten, nicht hier. Lies sie vor jeder Arbeit und befolge sie genau.

## Pflichtlektüre (in dieser Reihenfolge)

1. `.claude/arman-regeln.md` – Armans feste Regeln (Sprache, Stimme, Bild, Musik, Ordner, Git)
2. `PRODUKTION.md` – verbindlicher Ablauf: 1-Phasen-Vollautopilot in 7 Schritten, ohne Zwischenfragen
3. `studio/CLAUDE.md` – Studio (Remotion): Befehle, Bausteine, Look, Prüfen, Rendern
4. Skill `wissens-short` – Regelwerk für jedes Kanal-Video (Look „Mittelding“, Skriptregeln, Sounds, Checkliste)
5. `kanal/README.md` (Ordner) und `kanal/STIMMPROFIL.md` (Stimmklon)

## Übersetzung: „Claude“-Begriffe für dich

Die Dateien sind für Claude geschrieben. So liest du sie:

| Steht dort | Heißt für dich |
|---|---|
| „Claude“, „der Agent“ | du |
| „Skill `xyz`“ | `.agents/skills/xyz/SKILL.md` lesen und befolgen (dieselben Dateien wie `.claude/skills/`, nur verlinkt) |
| „Agent `video-kritiker`“ | Skill `video-kritiker` (`.agents/skills/video-kritiker/SKILL.md`): Prüfung selbst streng durchführen, als wärst du ein fremder Prüfer |
| `mcp__flow__flow_generate` usw. | Werkzeuge des MCP-Servers `flow` (`flow_status`, `flow_generate`, `flow_wait`, `flow_download`, `flow_agent_images` …) |
| „Bild ansehen“, `read_file`, `Read` auf ein Bild | das Bild wirklich öffnen und anschauen, nicht nur prüfen, ob die Datei existiert |

Global (in `~/.agents/skills`) hast du zusätzlich `remotion-best-practices`, `remotion-render`, `remotion-captions` usw.

## Projekt-Skills (`.agents/skills/`)

| Skill | Wofür |
|---|---|
| `wissens-short` | **Standard für jedes Kanal-Video** (Shorts, auch Grundlage für Dokus) |
| `erklaervideo` | andere Studio-Videos: Werbung, Spots, Ersteller |
| `video-kritiker` | strenge Sichtprüfung eines Kontaktbogens vor der Übergabe |
| `animation-principles`, `motion-art-direction`, `beat-sync-editing`, `shot-composition`, `color-motion` | Bewegung, Timing, Bildaufbau, Farbe |

## So entsteht ein Short (Kurzfassung – maßgeblich ist `PRODUKTION.md`)

1. **Thema + Fakten:** überraschende Zahl, Primärquelle mit Datum, im Web prüfen.
2. **Skript** nach `kanal/arbeit/<Mo>_bis_<So>/Clip-<n>/script.txt`: Satz 1 = stärkster Widerspruch mit Du-Bezug; Hauptteil = eine Ursache-Kette mit Brückensätzen, **höchstens 3 große Zahlen**; Schluss löst den Hook auf und führt ins erste Bild zurück. 130–180 Wörter, Zahlen ausgeschrieben.
3. **Ton zuerst:** Klon von Armans Stimme (`kanal/stimme/`), Pausen kürzen (`pausen-kuerzen.py`), mit Whisper gegen das Skript lesen, fehlende Sätze einzeln nachklonen. Wortzeiten: `npm run untertitel -- <slug>`.
4. **Flow-Bilder:** `flow_status` → Referenzbild → 3 Cover-Kandidaten, das beste behalten, die anderen löschen → Szenenbilder mit Referenz. Jedes Bild ansehen, schlechte neu erzeugen.
5. **Remotion:** Szenen auf die echten Wortzeiten legen (Muster `bei('wort')` in `studio/projekte/wissen/GpsMittel.tsx`), Bausteine aus `studio/projekte/wissen/` und `studio/kit/`.
6. **Prüfen:** `npm run look -- <ID>` → Kontaktbogen ansehen → Skill `video-kritiker` anwenden → nachbessern, bis alles passt.
7. **Rendern + Ablage:** `npm run render -- <ID>`, Ton auf -14 LUFS, dann `kanal/shorts/<Mo>_bis_<So>/Clip-<n>/` mit **nur** `Short.mp4`, `Cover.png`, `Caption.txt` (Titel, Beschreibung, Quellen, Hinweis „Bilder KI-generiert“ und „Stimme ist ein KI-Klon“, 5 Hashtags). Alles andere nach `kanal/arbeit/…`.

**Lange Videos (16:9-Dokus):** ergänzen die Shorts, sind aber keine 1:1-Kopie. Gleiche Marke (Farben, Schrift, Held, rollende Zahlen, Sounds), dazu eigenes Tempo (3,5–5 s pro Beat), Kapitel und ein Quellen-Mix aus Remotion-3D, Flow-Bildern, Archivfotos (`npm run bilder`) und Website-Screenshots. Keine Musik, dafür Atmo und Effekte. Vor dem Bauen eine Shotliste mit der Quelle pro Beat. Beispiel: Composition `Doku-Demo` (`studio/projekte/wissen/DokuDemo.tsx`).

## Feste Regeln (Auszug, Details in den Dateien oben)

- Mit Arman **auf Deutsch**, kurz und klar. Er tippt schnell; Tippfehler sinngemäß lesen.
- **Stimme nur Arman** (Aufnahme oder Klon). Nie eine andere TTS-Stimme, auch nicht als Platzhalter.
- **Flow-Bilder** kosten 0 Credits. **Flow-Videos kosten Credits und brauchen vorher Armans OK.**
- **Flow steuert ein einziges Chrome-Fenster:** nie gleichzeitig mit Claude Flow-Aufträge starten. Vorher `flow_status`; laufen fremde Aufträge, warten.
- **Bild erzählt:** kaum Text im Bild, Quellen nur in der Caption, Koralle als Akzent, Cyan als zweite Farbe.
- **Neue fremde Downloads** (Fotos, Modelle, Clips) nur nach Rückfrage: Datei, Quelle, Größe, Lizenz nennen.
- **Nichts gilt als fertig ohne angesehene Bilder.** Ein bestandener Typecheck sagt nichts über Qualität. Melde ehrlich: gebaut ≠ gerendert ≠ angesehen.
- **Git:** Arbeitsbranch `claude/studio`. Pushen und nach `main` übernehmen nur mit Armans OK.

## Quellen und Captions

- Bei neuen Shorts und langen Videos erscheinen Quellenangaben ausschließlich in der Publishing-Caption. Das Bild, die eingebrannten Untertitel und das Cover bleiben frei von Quellenzeilen, Logos zur Quellenangabe und Quellen-URLs.
- Quellen bei der Recherche mit direkten Links im Skript festhalten. Zu jedem Export eine kopierfertige `caption.txt` mit den Quellenlinks liefern und sie Arman zusammen mit der MP4 geben.
- Diese Vorgabe vom 21.11.2026 gilt auch, wenn ältere Studio-Beispiele noch `QuelleKlein` verwenden.

## Stolperfallen aus der Praxis

- Innerhalb von `<Sequence>` liefert `useCurrentFrame()` den **lokalen** Frame. Wer absolute Zeiten rechnet, darf keine `Sequence` nutzen (Muster: `Zeige` in `DokuDemo.tsx`).
- 3D braucht `--gl=angle`; die `npm`-Skripte setzen das schon.
- Flow-Bilder kommen als 1376×768 (16:9) bzw. Hochformat. Positionen für Effekte über dem Bild auf 1920×1080 umrechnen (×1,395).

Wenn eine Regel hier und in den Dateien oben sich widersprechen, gelten die Dateien oben.
