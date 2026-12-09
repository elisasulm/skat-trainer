/**
 * Trumpf- und Kartenreihenfolge je Spielart.
 *
 * Farb- und Grandspiel: Buben sind die höchsten Trümpfe (Kreuz, Pik, Herz, Karo),
 * Farbenfolge A 10 K D 9 8 7.
 * Nullspiel: kein Trumpf, Folge A K D B 10 9 8 7, Buben gehören zu ihrer Farbe.
 */
import type { Card, GameType, Rank, Suit } from '../types';

export type EffectiveSuit = Suit | 'trumpf';

const JACK_SUIT_ORDER: readonly Suit[] = ['kreuz', 'pik', 'herz', 'karo'];
/** Rang innerhalb einer Farbe im Farb-/Grandspiel (höher = stärker). */
const NORMAL_STRENGTH: Record<Rank, number> = {
  '7': 0,
  '8': 1,
  '9': 2,
  D: 3,
  K: 4,
  '10': 5,
  A: 6,
  B: 7,
};
/** Rang innerhalb einer Farbe im Nullspiel. */
const NULL_STRENGTH: Record<Rank, number> = {
  '7': 0,
  '8': 1,
  '9': 2,
  '10': 3,
  B: 4,
  D: 5,
  K: 6,
  A: 7,
};
const TRUMP_SUIT_RANKS: readonly Rank[] = ['A', '10', 'K', 'D', '9', '8', '7'];

export function isTrump(card: Card, type: GameType): boolean {
  if (type.kind === 'null') return false;
  if (card.rank === 'B') return true;
  return type.kind === 'farbe' && card.suit === type.trump;
}

/** Zu welcher "Farbe" gehört die Karte beim Bedienen? Buben in Farb-/Grandspiel: Trumpf. */
export function effectiveSuit(card: Card, type: GameType): EffectiveSuit {
  return isTrump(card, type) ? 'trumpf' : card.suit;
}

/**
 * Stärke einer Karte zum Vergleich innerhalb derselben effektiven Farbe.
 * Trümpfe liegen immer über allen Nicht-Trümpfen.
 */
export function strength(card: Card, type: GameType): number {
  if (type.kind === 'null') return NULL_STRENGTH[card.rank];
  if (card.rank === 'B') return 100 + (3 - JACK_SUIT_ORDER.indexOf(card.suit));
  const base = NORMAL_STRENGTH[card.rank];
  return isTrump(card, type) ? 50 + base : base;
}

/** Alle Trümpfe der Spielart, vom höchsten zum niedrigsten. */
export function trumpOrder(type: GameType): Card[] {
  if (type.kind === 'null') return [];
  const jacks = JACK_SUIT_ORDER.map((suit) => ({ suit, rank: 'B' as Rank }));
  if (type.kind === 'grand') return jacks;
  return [...jacks, ...TRUMP_SUIT_RANKS.map((rank) => ({ suit: type.trump, rank }))];
}

/** Karten einer Fehlfarbe in Rangfolge (höchste zuerst), ohne Buben außer im Null. */
export function suitOrder(suit: Suit, type: GameType): Card[] {
  const ranks: Rank[] =
    type.kind === 'null'
      ? ['A', 'K', 'D', 'B', '10', '9', '8', '7']
      : ['A', '10', 'K', 'D', '9', '8', '7'];
  return ranks.map((rank) => ({ suit, rank }));
}
