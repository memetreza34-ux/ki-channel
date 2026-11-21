# Armans feste Arbeitsregeln (Stand 2026-11-15)

Von Mac übernommen, damit sie auf jedem Rechner gelten.

- **Sprache:** Deutsch, kurze klare Sätze. Arman tippt schnell, Tippfehler sinngemäß lesen.
- **Kanal:** Denkwürfel, Allgemeinwissen als animierte Erklärvideos (alle Themen, nicht nur KI). Format-Vorbilder: schraffuren (3D-Welt, Zahl, Quelle) und scroll.engineer (Kamera ins Objekt, Callouts). Pro Video mischen. Seit 2026-11-11 darf ihre Bildwelt und Machart voll übernommen werden („Mittelding“: schraffuren-Grundlook + scroll.engineer-Werkzeuge, siehe Skill `wissens-short`); nicht kopiert werden einzelne Videos, Logos, Namen oder Themen.
- **Ablauf: 1-Phasen-Vollautopilot** (seit 2026-11-15, verbindlich in `PRODUKTION.md`): Thema, Skript, Klon-Ton, Flow-Bilder, Cover-Auswahl, Bildkontrolle und Render in einem durchgehenden Lauf, ohne Zwischenfragen und Freigabe-Stopps. Reihenfolge bleibt: erst Ton, dann Bild. Klon-Ton immer Pausen kürzen (`kanal/stimme/pausen-kuerzen.py`) und mit Whisper gegenlesen.
- **Stimme nur Arman:** Armans Aufnahme oder der Klon seiner eigenen Stimme (Ablauf in `kanal/STIMMPROFIL.md`). Keine andere TTS- oder fremde Stimme, auch nicht als Platzhalter.
- **Bild erzählt:** kaum Text im Bild. Überschrift nur am Anfang (Technik-Stil: gar keine), keine Kapitel-Labels, Schild „Illustration“ nur bei fotoähnlichen Bildern. Höchstens eine große Zahl oder ein Label; Quellen nur in der Caption, nie im Bild. Keine Erklärsätze, keine mehrzeiligen Panels. Ein Held, der sich verwandelt. Requisiten mit Licht, Verlauf und Tiefe. Regelwerk und Welten: Skill `wissens-short` (Stand 2026-11-08).
- **Premium statt Baukasten:** ein Blickfang pro Moment, Koralle als Akzent (Cyan als zweite Signalfarbe erlaubt), Zahlen rollen, Objekte verwandeln sich, viel sichtbare Bewegung schon am Anfang. Jedes Video bekommt eigene Requisiten zum Thema, der Grund-Look bleibt.
- **Musik:** Shorts leise eigene Musik unter der Stimme; lange Videos ohne Musik.
- **Shorts** entstehen eigenständig mit eigenem Skript und Audio, nicht aus langen Videos geschnitten.
- **Bilder:** Claude erzeugt sie selbst in Google Flow (`flow-mcp`, Bilder kosten 0 Credits); Flow-Videos kosten Credits und brauchen vorher Armans OK. In der Caption steht, dass die Bilder KI-generiert sind. Detaillierte 3D-Modelle erst suchen, wenn ein Video sie braucht; vor jedem fremden Download Datei, Größe und Lizenz nennen.
- **Ordner:** `kanal/shorts/<Mo>_bis_<So>/Clip-<n>/` enthält nur `Short.mp4`, `Cover.png`, `Caption.txt`; alles andere in `kanal/arbeit/…` (siehe `kanal/README.md`).
- **Git:** `main` ist seit 2026-11-13 der volle Stand mit Studio. Gearbeitet wird auf `claude/studio`; pushen und nach `main` übernehmen nur mit Armans OK. Rohpakete (`studio/assets-roh/`) liegen nur lokal.
