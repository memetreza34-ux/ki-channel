import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {Project} from '../types';
import {GlasModerator} from './glas-mensch';
import type {GlasSchritt} from './glas-mensch';

/** Probebühne für die Kanal-Figur „Glas-Mensch“: Mann links, Frau rechts, Bewegungen und Posen nacheinander. */
const S: GlasSchritt[] = [
  {ab: 0, clip: 'Idle_Talking_Loop'},
  {ab: 60, clip: 'Idle_Talking_Loop', pose: 'zeigen'},
  {ab: 120, clip: 'Interact'},
  {ab: 180, clip: 'Idle_Loop'},
  {ab: 240, clip: 'Spell_Simple_Idle_Loop'},
  {ab: 300, clip: 'Idle_Loop', pose: 'denken'},
];

const Test: React.FC = () => (
  <AbsoluteFill style={{background: 'radial-gradient(80% 60% at 50% 45%, #141A28 0%, #05070D 80%)'}}>
    <GlasModerator schritte={S} koerper="mann" ganz breite={540} hoehe={1500} unten={200} rechts={540} />
    <GlasModerator schritte={S} koerper="frau" ganz breite={540} hoehe={1500} unten={200} rechts={0} />
  </AbsoluteFill>
);

export const glasMenschTest: Project[] = [{id: 'Glas-Mensch-Test', component: Test, format: 'vertical', durationInFrames: 360, ordner: 'Wissen'}];
