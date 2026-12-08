/** Wer bekommt den Stich? */
import type { Card, GameType } from '../types';
import { effectiveSuit, strength } from './order';

/**
 * Liefert den Index (0..2) der stechenden Karte in Ausspielreihenfolge.
 * Gewinnt der höchste Trumpf, sonst die höchste Karte der angespielten Farbe.
 */
export function trickWinner(cards: readonly Card[], type: GameType): number {
  const lead = cards[0];
  if (!lead) throw new Error('Leerer Stich');
  let best = 0;
  for (let i = 1; i < cards.length; i++) {
    if (beats(cards[i]!, cards[best]!, type)) best = i;
  }
  return best;
}

/**
 * Schlägt `challenger` die bisher beste Karte `current`?
 * `current` ist immer angespielte Farbe oder Trumpf, daher genügt:
 * gleiche Farbe → höherer Rang, sonst sticht nur Trumpf.
 */
function beats(challenger: Card, current: Card, type: GameType): boolean {
  const cs = effectiveSuit(challenger, type);
  const bs = effectiveSuit(current, type);
  if (cs === bs) return strength(challenger, type) > strength(current, type);
  return cs === 'trumpf'; // Trumpf sticht Fehlfarbe, Abwurf sticht nie
}
