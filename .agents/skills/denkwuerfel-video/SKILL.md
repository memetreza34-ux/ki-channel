---
name: denkwuerfel-video
description: Produziert Denkwürfel-Wissensshorts und lange YouTube-Erklärvideos im vorhandenen Remotion-Studio. Verwenden bei Denkwürfel-Aufträgen für Skript, Sprecheraufnahme, Animation, Schnitt oder Export.
---

# Denkwürfel-Video produzieren

1. Finde den Denkwürfel-Checkout mit `package.json` und `studio/CLAUDE.md`. Arbeite mit dessen vorhandenen npm-Befehlen, Szenen und Medien. Hat der geöffnete Checkout eine andere Struktur, prüfe zuerst seinen Git-Stand und finde den passenden Studio-Checkout. Das Repo ist `https://github.com/memetreza34-ux/ki-channel`. Halte dich beim Ändern des Repos an seine Branch-Regeln.
2. Lies `studio/CLAUDE.md`, `.claude/arman-regeln.md` und für Kanalshorts `.claude/skills/wissens-short/SKILL.md`. Für ein eigenes Langformat-Projekt siehe `.claude/skills/erklaervideo/SKILL.md` und die Archive unter `kanal/youtube/`. Dieser Skill ergänzt die Repo-Regeln um die aktuelle Quellenregel unten.
3. Prüfe zentrale Fakten an Primärquellen. Schreibe den Sprechtext und einen kurzen Szenenplan mit direkten Quellenlinks. Richte Länge, Thema und Format nach Armans Auftrag. Shorts sind eigenständige 9:16-Videos, Langformate eigene 16:9-Projekte.
4. Nimm Armans Aufnahme als Zeitbasis. Wenn er seinen Klon wünscht, folge dem lokalen Ablauf in `kanal/STIMMPROFIL.md`. Kürze die Pausen, gib Arman die Hörprobe und warte für diese Fassung auf die Hörfreigabe. Für einen ausdrücklich stummen Entwurf darfst du direkt animieren. Verwende für Kanalvideos ausschließlich Armans Stimme.
5. Plane die Animation auf die freigegebenen Wortzeiten. Halte eine gemeinsame Bildwelt und ein wiedererkennbares Hauptobjekt. Wechsle die Einstellungen und Darstellung, wo es den Mechanismus erklärt, etwa vom Material im Makro in einen Schnitt und von dort ins Detail. Verwende vorhandene Denkwürfel-Bausteine, gut lesbare Untertitel und eine deutliche Bewegung ab dem Einstieg. Leise eigene Musik gehört zu Shorts, Langformate bleiben ohne Musik, sofern Arman nichts anderes vorgibt.
6. Erzeuge Prüfbilder mit `npm run look -- <ID>`. Übergib dem Subagenten `denkwuerfel-video-kritiker` die Bildpfade und den Szenenplan. Behebe sichtbare Probleme und prüfe die betroffenen Frames erneut. Wenn der Subagent in der laufenden Oberfläche nicht verfügbar ist, nimm dieselbe Bildprüfung selbst vor.
7. Rendere mit `npm run render -- <ID>`. Prüfe die MP4 tatsächlich auf Dauer, Format, Bild, Untertitel und Audio. Gib Arman das Video und `caption.txt` im Chat. Eine Veröffentlichung folgt nur auf seine ausdrückliche Anweisung.

## Quellen und Caption

Quellenangaben gehören ausschließlich in die Publishing-Caption. Das Bild, die eingebrannten Untertitel und das Cover bleiben frei von Quellenzeilen und Quellen-URLs. Diese Vorgabe von Arman gilt auch bei älteren Beispielen mit `QuelleKlein`. Die Caption enthält Titel, eine kurze Beschreibung und direkte Quellenlinks. Bei langen Videos kommen Kapitel hinzu, wenn sie vorgesehen sind.
