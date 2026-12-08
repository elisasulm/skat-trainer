/**
 * Karten, Augenwerte und Hilfsfunktionen rund um das 32-Blatt.
 */
import type { Card, GameType, Rank, Suit } from './types';
import { effectiveSuit, strength } from './rules/order';

/** Farben in Skat-Rangfolge (Kreuz höchste). Gilt auch für die Buben. */
export const SUITS: readonly Suit[] = ['kreuz', 'pik', 'herz', 'karo'];
export const RANKS: readonly Rank[] = ['A', '10', 'K', 'D', 'B', '9', '8', '7'];

export const ALL_CARDS: readonly Card[] = SUITS.flatMap((suit) =>
  RANKS.map((rank) => ({ suit, rank })),
);

const POINTS: Record<Rank, number> = { A: 11, '10': 10, K: 4, D: 3, B: 2, '9': 0, '8': 0, '7': 0 };

export const SUIT_SYMBOL: Record<Suit, string> = { kreuz: '♣', pik: '♠', herz: '♥', karo: '♦' };
const SYMBOL_SUIT: Record<string, Suit> = { '♣': 'kreuz', '♠': 'pik', '♥': 'herz', '♦': 'karo' };

export function cardPoints(card: Card): number {
  return POINTS[card.rank];
}

export function sumPoints(list: readonly Card[]): number {
  return list.reduce((sum, c) => sum + cardPoints(c), 0);
}

/** Eindeutiger, lesbarer Schlüssel, z. B. "♥10". */
export function cardKey(card: Card): string {
  return SUIT_SYMBOL[card.suit] + card.rank;
}

export function sameCard(a: Card, b: Card): boolean {
  return a.suit === b.suit && a.rank === b.rank;
}

export function containsCard(list: readonly Card[], card: Card): boolean {
  return list.some((c) => sameCard(c, card));
}

export function removeCard(list: readonly Card[], card: Card): Card[] {
  const i = list.findIndex((c) => sameCard(c, card));
  if (i < 0) throw new Error(`Karte ${cardKey(card)} nicht vorhanden`);
  return [...list.slice(0, i), ...list.slice(i + 1)];
}

/** Liest eine Karte in Kurzschreibweise ("♣B", "♥10"). Für Tests und Aufgaben. */
export function parseCard(text: string): Card {
  const suit = SYMBOL_SUIT[text.charAt(0)];
  const rank = text.slice(1) as Rank;
  if (!suit || !RANKS.includes(rank)) throw new Error(`Unbekannte Karte: ${text}`);
  return { suit, rank };
}

/** Liest mehrere Karten, durch Leerzeichen getrennt. */
export function cards(text: string): Card[] {
  return text.trim().split(/\s+/).filter(Boolean).map(parseCard);
}

/**
 * Sortiert eine Hand für die Anzeige: Trümpfe zuerst (absteigend),
 * danach die Fehlfarben in fester Reihenfolge, jeweils absteigend.
 */
export function sortHand(hand: readonly Card[], type: GameType): Card[] {
  const group = (c: Card) => {
    const s = effectiveSuit(c, type);
    return s === 'trumpf' ? -1 : SUITS.indexOf(s);
  };
  return [...hand].sort((a, b) => group(a) - group(b) || strength(b, type) - strength(a, type));
}
