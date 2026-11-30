#!/usr/bin/env node
/**
 * Kompletter Ton-Durchlauf für ein Short in einem Befehl:
 *   npm run short-audio -- <woche> <clip> <slug>
 * Beispiel:
 *   npm run short-audio -- 2026-11-23_bis_2026-11-29 Clip-4 stromnetz
 *
 * Ablauf: StimmeKlon mounten -> Qwen3-TTS -> Whisper (1) -> Pausen kürzen -> -14 LUFS -> Whisper (2) -> Wort-Frames ausgeben.
 */
import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {ROOT, STUDIO} from './lib.mjs';

const [woche, clip, slug] = process.argv.slice(2);
if (!woche || !clip || !slug) {
  console.error('Aufruf: npm run short-audio -- <woche> <clip> <slug>');
  process.exit(1);
}

const arbeitDir = resolve(ROOT, 'kanal/arbeit', woche, clip);
const scriptPath = resolve(arbeitDir, 'script.txt');
const rohWav = resolve(arbeitDir, 'voiceover-roh.wav');
const pausenWav = resolve(arbeitDir, 'voiceover-pausen.wav');
const finalArbeitWav = resolve(arbeitDir, 'audio.wav');
const projDir = resolve(STUDIO, 'projekte', slug);
const pubDir = resolve(STUDIO, 'public/projekte', slug);
const pubWav = resolve(pubDir, 'voiceover.wav');
const capsJson = resolve(projDir, 'untertitel.json');

if (!existsSync(scriptPath)) {
  console.error(`Skript fehlt: ${scriptPath}`);
  process.exit(1);
}

mkdirSync(projDir, {recursive: true});
mkdirSync(pubDir, {recursive: true});

if (!existsSync('/Volumes/StimmeKlon/pakete')) {
  console.log('Binde /Volumes/T7/stimme-klon/stimme-klon.sparseimage ein …');
  execFileSync('hdiutil', ['attach', '/Volumes/T7/stimme-klon/stimme-klon.sparseimage'], {stdio: 'inherit'});
}

console.log('1/5 Erzeuge geklonte Stimme (Qwen3-TTS) …');
execFileSync(
  '/opt/homebrew/bin/python3.12',
  ['-s', 'kanal/stimme/mac-stimme-normal.py', 'mps', scriptPath, rohWav],
  {
    cwd: ROOT,
    stdio: 'inherit',
    env: {
      ...process.env,
      PYTHONPATH: '/Volumes/StimmeKlon/pakete',
      HF_HUB_OFFLINE: '1',
      PYTORCH_ENABLE_MPS_FALLBACK: '1',
    },
  },
);

console.log('2/5 Whisper (Rohfassung) …');
copyFileSync(rohWav, pubWav);
execFileSync('node', ['studio/scripts/untertitel.mjs', slug], {cwd: ROOT, stdio: 'inherit'});

console.log('3/5 Pausen kürzen …');
execFileSync('python3', ['kanal/stimme/pausen-kuerzen.py', rohWav, capsJson, pausenWav], {cwd: ROOT, stdio: 'inherit'});

console.log('4/5 Auf -14 LUFS normalisieren …');
execFileSync(
  'ffmpeg',
  ['-loglevel', 'error', '-y', '-i', pausenWav, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', pubWav],
  {cwd: ROOT, stdio: 'inherit'},
);
copyFileSync(pubWav, finalArbeitWav);

console.log('5/5 Whisper (finale Wortzeiten) …');
execFileSync('node', ['studio/scripts/untertitel.mjs', slug], {cwd: ROOT, stdio: 'inherit'});

const caps = JSON.parse(readFileSync(capsJson, 'utf8'));
console.log(`\nWort-Frames (${caps.length} Wörter):`);
console.log(caps.map((x, i) => `${i}: f${Math.round((x.startMs / 1000) * 30)} ${x.text.trim()}`).join('\n'));
