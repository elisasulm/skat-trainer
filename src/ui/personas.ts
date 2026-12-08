/**
 * Fiktive Computergegner. Jede Person hat eine KI-Stufe und einen Spielstil.
 * Alle Namen und Porträts sind frei erfunden.
 */
import type { AiLevel, AiStyle } from '../engine/ai';

export interface AvatarLook {
  skin: string;
  hair: string;
  hairStyle: 'kurz' | 'lang' | 'dutt' | 'locken' | 'glatze' | 'zopf';
  shirt: string;
  background: string;
  glasses?: boolean;
  sunhat?: boolean;
  beard?: boolean;
}

export interface Persona {
  id: string;
  name: string;
  level: AiLevel;
  style: AiStyle;
  description: string;
  look: AvatarLook;
}

export const PERSONAS: readonly Persona[] = [
  {
    id: 'mia',
    name: 'Mia',
    level: 'anfaenger',
    style: { aggression: -0.2 },
    description: 'Spielt seit einem Sommer, reizt lieber zu wenig als zu viel.',
    look: {
      skin: '#f1cfb0',
      hair: '#b5652f',
      hairStyle: 'zopf',
      shirt: '#f2a65a',
      background: '#fde8cf',
    },
  },
  {
    id: 'paul',
    name: 'Paul',
    level: 'anfaenger',
    style: { aggression: 0.5 },
    description: 'Mutig beim Reizen, beim Mitzählen noch etwas wackelig.',
    look: {
      skin: '#e2b48e',
      hair: '#3a2a1e',
      hairStyle: 'locken',
      shirt: '#6aa6c9',
      background: '#dcebf3',
    },
  },
  {
    id: 'jo',
    name: 'Jo',
    level: 'fortgeschritten',
    style: { aggression: 0 },
    description: 'Solide Vereinsrunde. Spielt nach Lehrbuch und schmiert zuverlässig.',
    look: {
      skin: '#c68c64',
      hair: '#1f1a17',
      hairStyle: 'kurz',
      shirt: '#3f7f5e',
      background: '#dbeadf',
      glasses: true,
    },
  },
  {
    id: 'kalle',
    name: 'Kalle',
    level: 'fortgeschritten',
    style: { aggression: 0.8 },
    description: 'Reizt gern hoch und liebt den Grand. Manchmal zu sehr.',
    look: {
      skin: '#f0c8a8',
      hair: '#9b9b9b',
      hairStyle: 'glatze',
      shirt: '#c0504d',
      background: '#f6dcd8',
      beard: true,
    },
  },
  {
    id: 'hilde',
    name: 'Hilde',
    level: 'profi',
    style: { aggression: -0.3 },
    description: 'Zählt jede Karte mit. Vorsichtig beim Reizen, gnadenlos im Gegenspiel.',
    look: {
      skin: '#f3d6c0',
      hair: '#e6e1da',
      hairStyle: 'dutt',
      shirt: '#5b5f8f',
      background: '#e3e3f1',
      glasses: true,
    },
  },
  {
    id: 'frieda',
    name: 'Frieda',
    level: 'profi',
    style: { aggression: 0.4 },
    description: 'Turniererfahren, spielt schnell und mutig.',
    look: {
      skin: '#8d5a3b',
      hair: '#121010',
      hairStyle: 'lang',
      shirt: '#e0a526',
      background: '#f6ead0',
      sunhat: true,
    },
  },
];

export const LEVEL_NAME: Record<AiLevel, string> = {
  anfaenger: 'Anfänger',
  fortgeschritten: 'Fortgeschritten',
  profi: 'Profi',
};

export function personaById(id: string): Persona {
  return PERSONAS.find((p) => p.id === id) ?? PERSONAS[2]!;
}
