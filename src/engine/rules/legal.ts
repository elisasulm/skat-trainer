/** Bedienpflicht: welche Karten darf ein Spieler legen? */
import type { Card, GameType } from '../types';
import { effectiveSuit } from './order';

/**
 * Erlaubte Karten für die Hand bei bereits gelegten Stichkarten.
 * Wer die angespielte (effektive) Farbe hat, muss sie bedienen;
 * sonst darf er jede Karte legen.
 */
export function legalCards(
  hand: readonly Card[],
  trickSoFar: readonly Card[],
  type: GameType,
): Card[] {
  const lead = trickSoFar[0];
  if (!lead) return [...hand];
  const suit = effectiveSuit(lead, type);
  const follow = hand.filter((c) => effectiveSuit(c, type) === suit);
  return follow.length > 0 ? follow : [...hand];
}
