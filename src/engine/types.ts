/**
 * Zentrale Datentypen der Skat-Engine.
 *
 * Die Engine arbeitet intern immer mit französischen Farbnamen und Kartenwerten.
 * Das deutsche Blatt und das Turnierbild sind reine Darstellung (siehe ui/cards).
 */

export type Suit = 'kreuz' | 'pik' | 'herz' | 'karo';
export type Rank = '7' | '8' | '9' | '10' | 'B' | 'D' | 'K' | 'A';

export interface Card {
  readonly suit: Suit;
  readonly rank: Rank;
}

/** Sitzplatz am Tisch. 0 ist immer der menschliche Spieler, 1 links, 2 rechts. */
export type Seat = 0 | 1 | 2;

/** Position im aktuellen Spiel, abhängig vom Geber. */
export type Position = 'vorhand' | 'mittelhand' | 'hinterhand';

export type GameType =
  | { readonly kind: 'farbe'; readonly trump: Suit }
  | { readonly kind: 'grand' }
  | { readonly kind: 'null' };

/** Was der Alleinspieler ansagt. */
export interface Declaration {
  readonly type: GameType;
  /** Handspiel: der Skat wurde nicht aufgenommen. */
  readonly hand: boolean;
  /** Offen gespielt. Bei Farb- und Grandspiel nur als Hand mit Schwarz angesagt. */
  readonly ouvert: boolean;
  readonly schneiderAngesagt: boolean;
  readonly schwarzAngesagt: boolean;
}

export interface Trick {
  /** Wer den Stich eröffnet hat. */
  readonly leader: Seat;
  /** Karten in Ausspielreihenfolge. */
  readonly cards: readonly Card[];
  /** Gesetzt, sobald der Stich vollständig ist. */
  readonly winner?: Seat;
}

/** Optional zuschaltbare Regeln. */
export interface RuleOptions {
  readonly kontraRe: boolean;
  readonly ramsch: boolean;
  readonly bock: boolean;
}

export const DEFAULT_RULES: RuleOptions = { kontraRe: false, ramsch: false, bock: false };

/** 0 = nichts, 1 = Kontra, 2 = Re */
export type KontraLevel = 0 | 1 | 2;
