#!/usr/bin/env node
/**
 * Kompletter Export-Durchlauf für ein Short in einem Befehl:
 *   npm run short-export -- <Composition-ID> <woche> <clip>
 * Beispiel:
 *   npm run short-export -- Steuerjahr 2026-11-23_bis_2026-11-29 Clip-3
 *
 * Ablauf: studio:check -> render -> Cover still -> -14 LUFS -> Ablage in kanal/shorts/<woche>/<clip>/ -> ffprobe.
 */
import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {OUT, ROOT} from './lib.mjs';

const [id, woche, clip] = process.argv.slice(2);
if (!id || !woche || !clip) {
  console.error('Aufruf: npm run short-export -- <Composition-ID> <woche> <clip>');
  process.exit(1);
}

const shortsDir = resolve(ROOT, 'kanal/shorts', woche, clip);
mkdirSync(shortsDir, {recursive: true});

console.log('1/4 TypeScript-Check …');
execFileSync('npm', ['run', 'studio:check'], {cwd: ROOT, stdio: 'inherit'});

console.log(`2/4 Rendere ${id} …`);
execFileSync('npm', ['run', 'render', '--', id], {cwd: ROOT, stdio: 'inherit'});

const coverId = `Cover-${id}`;
console.log(`3/4 Rendere ${coverId} …`);
execFileSync('npm', ['run', 'still', '--', coverId], {cwd: ROOT, stdio: 'inherit'});

const rawMp4 = resolve(OUT, `${id}.mp4`);
const finalMp4 = resolve(shortsDir, 'Short.mp4');
const rawCover = resolve(OUT, coverId, 'still-0.png');
const finalCover = resolve(shortsDir, 'Cover.png');

console.log('4/4 Normalisiere Ton auf -14 LUFS & prüfe mit ffprobe …');
execFileSync(
  'ffmpeg',
  [
    '-loglevel', 'error', '-y', '-i', rawMp4,
    '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k',
    finalMp4,
  ],
  {cwd: ROOT, stdio: 'inherit'},
);

if (existsSync(rawCover)) {
  copyFileSync(rawCover, finalCover);
}

execFileSync(
  'ffprobe',
  ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_name,width,height,r_frame_rate,sample_rate', '-of', 'default=noprint_wrappers=1', finalMp4],
  {cwd: ROOT, stdio: 'inherit'},
);
console.log(`Fertig abgelegt in: ${shortsDir}`);
