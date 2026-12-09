/**
 * Spielwert nach ISkO.
 *
 * Farb- und Grandspiel:
 *   Spielwert = (Spitzen + Spiel + Hand + Schneider + Schneider angesagt
 *                + Schwarz + Schwarz angesagt + Ouvert) × Grundwert
 * Nullspiel: feste Werte (23, 35, 46, 59).
 *
 * Überreizt: Liegt der Spielwert unter dem Reizwert, ist das Spiel verloren.
 * Gewertet wird dann das kleinste Vielfache des Grundwerts, das den Reizwert erreicht
 * (bzw. der höhere Wert, falls das Spiel ohnehin höher verloren wurde).
 */
import type { Card, Declaration, GameType } from './types';
import { trumpOrder } from './rules/order';
import { containsCard } from './cards';

export const BASE_VALUE = { karo: 9, herz: 10, pik: 11, kreuz: 12, grand: 24 } as const;

export const NULL_VALUE = { null: 23, nullHand: 35, nullOuvert: 46, nullOuvertHand: 59 } as const;
export const NULL_VALUES: readonly number[] = Object.values(NULL_VALUE);

export function baseValue(type: GameType): number {
  if (type.kind === 'grand') return BASE_VALUE.grand;
  if (type.kind === 'farbe') return BASE_VALUE[type.trump];
  throw new Error('Nullspiele haben keinen Grundwert');
}

export function nullValue(d: Declaration): number {
  if (d.ouvert) return d.hand ? NULL_VALUE.nullOuvertHand : NULL_VALUE.nullOuvert;
  return d.hand ? NULL_VALUE.nullHand : NULL_VALUE.null;
}

export interface Spitzen {
  /** true = "mit", false = "ohne" */
  mit: boolean;
  count: number;
}

/**
 * Spitzen aus den zwölf Karten des Alleinspielers (Hand + Skat, der Skat zählt immer mit).
 * "Mit n": die obersten n Trümpfe lückenlos vorhanden. "Ohne n": die obersten n fehlen.
 */
export function spitzen(declarerCards: readonly Card[], type: GameType): Spitzen {
  const order = trumpOrder(type);
  if (order.length === 0) throw new Error('Nullspiele haben keine Spitzen');
  const mit = containsCard(declarerCards, order[0]!);
  let count = 0;
  for (const c of order) {
    if (containsCard(declarerCards, c) !== mit) break;
    count++;
  }
  return { mit, count };
}

/**
 * Baut eine Ansage und ergänzt die Stufen, die zwingend dazugehören:
 * Schwarz angesagt → Schneider angesagt; Ansagen → Hand;
 * Ouvert (Farbe/Grand) → Hand und Schwarz angesagt.
 */
export function declaration(
  type: GameType,
  opts: Partial<Omit<Declaration, 'type'>> = {},
): Declaration {
  const ouvert = opts.ouvert ?? false;
  let { hand = false, schneiderAngesagt = false, schwarzAngesagt = false } = opts;
  if (type.kind !== 'null') {
    if (ouvert) schwarzAngesagt = true;
    if (schwarzAngesagt) schneiderAngesagt = true;
    if (schneiderAngesagt) hand = true;
  }
  return { type, hand, ouvert, schneiderAngesagt, schwarzAngesagt };
}

/** Prüft eine Ansage. Liefert eine Fehlermeldung oder null, wenn alles stimmt. */
export function validateDeclaration(d: Declaration): string | null {
  if (d.type.kind === 'null') {
    if (d.schneiderAngesagt || d.schwarzAngesagt)
      return 'Im Nullspiel gibt es kein Schneider oder Schwarz';
    return null;
  }
  if (d.schneiderAngesagt && !d.hand) return 'Schneider ansagen geht nur im Handspiel';
  if (d.schwarzAngesagt && !d.schneiderAngesagt)
    return 'Schwarz angesagt schließt Schneider angesagt ein';
  if (d.ouvert && !(d.hand && d.schwarzAngesagt))
    return 'Ouvert geht nur als Hand mit Schwarz angesagt';
  return null;
}

/**
 * Darf diese Ansage nach dem Reizen gemacht werden?
 * Hausregel (mit der Nutzerin abgestimmt): Nullspiele unter dem Reizwert sind nicht ansagbar.
 * Farb- und Grandspiele sind immer ansagbar, auch wenn sie überreizt sein könnten.
 */
export function canDeclare(d: Declaration, bid: number): boolean {
  if (validateDeclaration(d) !== null) return false;
  if (d.type.kind === 'null') return nullValue(d) >= bid;
  return true;
}

export interface GameEndInput {
  declaration: Declaration;
  /** Hand des Alleinspielers nach dem Geben plus Skat (12 Karten). */
  declarerCards: readonly Card[];
  bid: number;
  /** Augen des Alleinspielers inklusive Skat bzw. gedrückter Karten. */
  declarerPoints: number;
  /** Anzahl Stiche des Alleinspielers. */
  declarerTricks: number;
  /** Gesamtzahl gespielter Stiche (Null kann vorzeitig enden). Standard 10. */
  totalTricks?: number;
}

export interface GameEvaluation {
  won: boolean;
  /** Spielwert (bei Verlust einfach, die Abrechnung verdoppelt). */
  value: number;
  multiplier: number;
  ueberreizt: boolean;
  schneider: boolean;
  schwarz: boolean;
  spitzen?: Spitzen;
}

export function evaluateGame(input: GameEndInput): GameEvaluation {
  const { declaration: d, bid, declarerPoints, declarerTricks } = input;
  const totalTricks = input.totalTricks ?? 10;

  if (d.type.kind === 'null') {
    const value = nullValue(d);
    const won = declarerTricks === 0;
    return { won, value, multiplier: 1, ueberreizt: value < bid, schneider: false, schwarz: false };
  }

  const sp = spitzen(input.declarerCards, d.type);
  const base = baseValue(d.type);
  const opponentPoints = 120 - declarerPoints;

  // Schneider/Schwarz: wer 30 oder weniger Augen bzw. keinen Stich hat.
  const opponentsSchneider = opponentPoints <= 30;
  const declarerSchneider = declarerPoints <= 30;
  const opponentsSchwarz = declarerTricks === totalTricks;
  const declarerSchwarz = declarerTricks === 0;

  const schneider = opponentsSchneider || declarerSchneider;
  const schwarz = opponentsSchwarz || declarerSchwarz;

  // Angesagte Stufen zählen immer, die zugehörigen Stufen (Schneider bzw. Schwarz) ebenso.
  let multiplier = sp.count + 1;
  if (d.hand) multiplier++;
  if (schneider || d.schneiderAngesagt) multiplier++;
  if (d.schneiderAngesagt) multiplier++;
  if (schwarz || d.schwarzAngesagt) multiplier++;
  if (d.schwarzAngesagt) multiplier++;
  if (d.ouvert) multiplier++;

  let won = declarerPoints >= 61;
  if (d.schneiderAngesagt && !opponentsSchneider) won = false;
  if (d.schwarzAngesagt && !opponentsSchwarz) won = false;

  let value = multiplier * base;
  let ueberreizt = false;
  if (value < bid) {
    ueberreizt = true;
    won = false;
    value = Math.ceil(bid / base) * base;
  }
  return { won, value, multiplier, ueberreizt, schneider, schwarz, spitzen: sp };
}
