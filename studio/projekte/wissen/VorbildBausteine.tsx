import React from 'react';
import type {Caption} from '@remotion/captions';
import {AbsoluteFill, Sequence} from 'remotion';
import type {Project} from '../types';
import {StoryHud, UntertitelLauf} from './leitstand';
import {FotoEinschub, TeilenEnde} from './vorbild-bausteine';

/** Vorschau der Bausteine aus der Vorbild-Analyse 2026-12-02. Beispieltexte, keine echten Fakten. */

const WOERTER = 'So sieht der Chip in deiner Karte wirklich aus und er hat keinen Akku'.split(' ');
const CAPS: Caption[] = WOERTER.map((w, i) => ({text: (i ? ' ' : '') + w, startMs: 300 + i * 330, endMs: 300 + (i + 1) * 330, timestampMs: null, confidence: 1}));

const Grund: React.FC = () => <AbsoluteFill style={{background: 'radial-gradient(90% 60% at 50% 45%, #121B33 0%, #0A0F1E 80%)'}} />;

const Vorschau: React.FC = () => (
  <AbsoluteFill>
    <Grund />
    <Sequence durationInFrames={150}>
      <StoryHud ort="BEISPIEL · KASSE" felder={[{label: 'STROM', wert: '0', einheit: 'mA', punkt: 'aus'}, {label: 'ABSTAND', wert: '4', einheit: 'cm', punkt: 'an'}]} />
      <FotoEinschub src="projekte/kontaktlos/cover-welt.jpg" ab={10} bis={140} y={820} zeile="BEISPIELBILD" />
      <UntertitelLauf captions={CAPS} unterstrich farbig={['akku']} />
    </Sequence>
    <Sequence from={150} durationInFrames={150}>
      <TeilenEnde ab={0} vorschau="Warum deine Karte keinen Akku braucht" nachricht="Deshalb piept's erst, wenn du ganz nah dran bist 😅" kontakte={['Mama', 'WG-Chat', 'Jonas', 'Lea']} ziel={1} tippBei={40} frage="Hättest du's gewusst?" />
    </Sequence>
  </AbsoluteFill>
);

export const vorbildBausteine: Project[] = [{id: 'Vorbild-Bausteine', component: Vorschau, format: 'vertical', durationInFrames: 300, ordner: 'Wissen'}];
