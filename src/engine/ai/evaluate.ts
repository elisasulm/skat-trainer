/**
 * Blattbewertung: Welches Spiel passt zu einem Blatt, wie hoch darf man reizen,
 * welche zwei Karten drückt man?
 *
 * Die Bewertung ist bewusst einfach und erklärbar gehalten (Faustregeln aus der
 * Skatpraxis), weil sie auch im Reiztrainer und Hinweis-Modus begründet werden soll.
 * Die Stärke ist eine Punktzahl, grob "erwartete sichere Stiche plus Kontrolle".
 */
import { sumPoints } from '../cards';
import { baseValue, NULL_VALUE } from '../gameValue';
import { isTrump, strength as cardStrength } from '../rules/order';
import type { Card, GameType, Rank, Suit } from '../types';
import { spitzen } from '../gameValue';

export type AiLevel = 'anfaenger' | 'fortgeschritten' | 'profi';

const SUITS: readonly Suit[] = ['kreuz', 'pik', 'herz', 'karo'];

export interface HandEvaluation {
  type: GameType;
  /** Stärke des Blatts für diese Spielart. */
  strength: number;
  /** Ab dieser Stärke gilt das Spiel als spielbar. */
  threshold: number;
  playable: boolean;
  /** Geschätzter Spielwert ohne Hand (aus den bekannten Karten). */
  value: number;
  /** Kurze Begründungen in einfacher Sprache. */
  reasons: string[];
}

/** Schwellen: ab wann ist ein Spiel normalerweise spielbar? */
export const THRESHOLD = { farbe: 6.8, grand: 7.8, null: 0 } as const;

const has = (hand: readonly Card[], suit: Suit, rank: Rank) =>
  hand.some((c) => c.suit === suit && c.rank === rank);

/** Bewertung eines Farbspiels. */
function evalFarbe(hand: readonly Card[], trump: Suit, known12?: readonly Card[]): HandEvaluation {
  const type: GameType = { kind: 'farbe', trump };
  const trumps = hand.filter((c) => isTrump(c, type));
  const reasons: string[] = [];
  let s = trumps.length;
  reasons.push(`${trumps.length} Trümpfe`);
  if (has(hand, 'kreuz', 'B')) s += 0.5;
  if (has(hand, 'pik', 'B')) s += 0.3;
  const jacks = trumps.filter((c) => c.rank === 'B').length;
  s += jacks * 0.2;
  if (has(hand, trump, 'A')) s += 0.2;
  if (has(hand, trump, '10')) s += 0.1;

  for (const suit of SUITS) {
    if (suit === trump) continue;
    const side = hand.filter((c) => c.suit === suit && c.rank !== 'B');
    s += sideSuitScore(side, trumps.length, reasons);
  }
  const sp = spitzen(known12 ?? hand, type);
  const value = (sp.count + 1) * baseValue(type);
  return {
    type,
    strength: s,
    threshold: THRESHOLD.farbe,
    playable: s >= THRESHOLD.farbe,
    value,
    reasons,
  };
}

/** Beitrag einer Fehlfarbe im Farbspiel. */
function sideSuitScore(side: readonly Card[], trumpCount: number, reasons: string[]): number {
  const A = side.some((c) => c.rank === 'A');
  const T = side.some((c) => c.rank === '10');
  const K = side.some((c) => c.rank === 'K');
  let s = 0;
  if (side.length === 0) {
    if (trumpCount >= 5) {
      s += 0.5;
      reasons.push('eine Farbe blank (frei)');
    }
    return s;
  }
  if (A) s += 1;
  if (A && T) s += 0.9;
  if (A && T && K) s += 0.2;
  if (!A && T) s += side.length >= 2 && K ? 0.3 : side.length >= 3 ? 0.1 : -0.4;
  if (!A && side.length >= 4) s -= 0.3;
  if (side.length === 1 && !A) s += trumpCount >= 5 ? 0.1 : -0.1;
  return s;
}

/** Bewertung eines Grandspiels. */
function evalGrand(hand: readonly Card[], known12?: readonly Card[]): HandEvaluation {
  const type: GameType = { kind: 'grand' };
  const reasons: string[] = [];
  const jacks = hand.filter((c) => c.rank === 'B');
  let s = jacks.length * 1.3;
  if (has(hand, 'kreuz', 'B')) s += 0.5;
  if (has(hand, 'pik', 'B') && has(hand, 'kreuz', 'B')) s += 0.3;
  reasons.push(`${jacks.length} Buben`);
  let aces = 0;
  for (const suit of SUITS) {
    const side = hand.filter((c) => c.suit === suit && c.rank !== 'B');
    const A = side.some((c) => c.rank === 'A');
    const T = side.some((c) => c.rank === '10');
    const K = side.some((c) => c.rank === 'K');
    if (A) {
      s += 1.2;
      aces++;
    }
    if (A && T) s += 1.2;
    if (A && T && K) s += 0.4;
    if (A && T && side.length >= 4) s += 0.5 * (side.length - 3);
    if (!A && T) s -= side.length === 1 ? 0.6 : 0.3;
    if (!A && side.length >= 3) s -= 0.4;
  }
  reasons.push(`${aces} Asse`);
  const sp = spitzen(known12 ?? hand, type);
  const value = (sp.count + 1) * baseValue(type);
  return {
    type,
    strength: s,
    threshold: THRESHOLD.grand,
    playable: s >= THRESHOLD.grand,
    value,
    reasons,
  };
}

/** Nullrang (7 = 0 … A = 7). */
const NULL_RANK: Record<Rank, number> = { '7': 0, '8': 1, '9': 2, '10': 3, B: 4, D: 5, K: 6, A: 7 };

/**
 * Ist eine Farbe im Nullspiel sicher? Faustregel: die k-te Karte von unten (ab 0)
 * darf höchstens den Nullrang 2k haben (z. B. 7-9-B-K ist sicher, 8 allein nicht).
 */
export function nullSuitSafe(side: readonly Card[]): boolean {
  const ranks = side.map((c) => NULL_RANK[c.rank]).sort((a, b) => a - b);
  return ranks.every((r, k) => r <= 2 * k);
}

function evalNull(hand: readonly Card[]): HandEvaluation {
  const type: GameType = { kind: 'null' };
  let unsafe = 0;
  let unsafeSingletons = 0;
  const reasons: string[] = [];
  for (const suit of SUITS) {
    const side = hand.filter((c) => c.suit === suit);
    if (!nullSuitSafe(side)) {
      unsafe++;
      if (side.length === 1) unsafeSingletons++;
      reasons.push(`${suit} ist gefährlich`);
    }
  }
  // Eine einzelne gefährliche Karte kann man bei 10 Karten oft noch drücken.
  const strength = hand.length === 10 ? 10 - unsafe * 3 + unsafeSingletons * 2 : 10 - unsafe * 3;
  const playable =
    hand.length === 10 ? unsafe === 0 || (unsafe === 1 && unsafeSingletons === 1) : unsafe === 0;
  if (unsafe === 0) reasons.push('alle Farben sicher von unten');
  return { type, strength, threshold: 9, playable, value: NULL_VALUE.null, reasons };
}

/**
 * Bewertet ein Blatt für alle Spielarten, beste zuerst.
 * `known12`: alle zwölf Karten des Alleinspielers, falls bekannt (für die Spitzen).
 */
export function evaluateHand(hand: readonly Card[], known12?: readonly Card[]): HandEvaluation[] {
  const all = [
    ...SUITS.map((t) => evalFarbe(hand, t, known12)),
    evalGrand(hand, known12),
    evalNull(hand),
  ];
  const margin = (e: HandEvaluation) => e.strength - e.threshold;
  return all.sort((a, b) => Number(b.playable) - Number(a.playable) || margin(b) - margin(a));
}

/** Persönlichkeit eines Computergegners. */
export interface AiStyle {
  /** Positive Werte reizen mutiger, negative vorsichtiger (in Stärkepunkten). */
  aggression: number;
}

export const NEUTRAL_STYLE: AiStyle = { aggression: 0 };

const LEVEL_SHIFT: Record<AiLevel, number> = { anfaenger: 0.8, fortgeschritten: 0, profi: -0.2 };

/**
 * Höchster Reizwert, den die KI mit diesem Blatt mitgeht (0 = passen).
 * Ein Spiel zählt, wenn seine Stärke die Schwelle erreicht. Sehr starke Blätter
 * rechnen eine Hand-Stufe ein.
 */
export function maxBidFor(
  hand: readonly Card[],
  level: AiLevel,
  style: AiStyle = NEUTRAL_STYLE,
): number {
  const shift = LEVEL_SHIFT[level] - style.aggression;
  let best = 0;
  for (const e of evaluateHand(hand)) {
    const need = e.threshold + shift;
    if (e.type.kind === 'null') {
      if (e.playable) best = Math.max(best, level === 'anfaenger' ? 0 : NULL_VALUE.null);
      continue;
    }
    if (e.strength < need) continue;
    let value = e.value;
    if (e.strength >= need + 2.5) value += baseValue(e.type); // als Handspiel denkbar
    best = Math.max(best, value);
  }
  return best;
}

export interface DiscardChoice {
  type: GameType;
  discard: [Card, Card];
  score: number;
  overbid: boolean;
}

/** Bewertet ein 10-Karten-Blatt plus gedrückte Karten für eine Spielart. */
export function scoreAfterDiscard(
  hand10: readonly Card[],
  pushed: readonly Card[],
  type: GameType,
): number {
  const twelve = [...hand10, ...pushed];
  if (type.kind === 'null') {
    const e = evalNull(hand10);
    return e.playable && e.strength >= 10 ? 20 : e.strength - 10;
  }
  const e =
    type.kind === 'grand' ? evalGrand(hand10, twelve) : evalFarbe(hand10, type.trump, twelve);
  // Augen im Skat sind sicher; Trümpfe im Skat fehlen beim Spielen.
  const pushedTrumps = pushed.filter((c) => isTrump(c, type)).length;
  return e.strength - e.threshold + sumPoints(pushed) * 0.04 - pushedTrumps * 1.5;
}

/**
 * Rangfolge zwischen Spielarten: spielbare Spiele (Rand ≥ 0) stehen immer vor
 * unspielbaren; unter spielbaren zählt der höhere Spielwert, aber Sicherheit auch.
 */
export function selectionScore(margin: number, value: number): number {
  return margin >= 0 ? 10 + value * 0.05 + Math.min(margin, 3) * 0.5 : margin;
}

/** Spielwert (ohne Hand) für eine Spielart, wenn die zwölf Karten bekannt sind. */
export function valueWith12(type: GameType, twelve: readonly Card[]): number {
  if (type.kind === 'null') return NULL_VALUE.null;
  return (spitzen(twelve, type).count + 1) * baseValue(type);
}

/**
 * Wählt nach Skataufnahme (12 Karten) Spielart und Drückkarten.
 * Spiele, die den Reizwert nicht erreichen, werden stark abgewertet.
 */
export function chooseDiscard(
  twelve: readonly Card[],
  bid: number,
  /** „wert“: höherer Spielwert zählt mit (KI). „sicher“: das sicherste Spiel (Trainer für Einsteiger). */
  prefer: 'wert' | 'sicher' = 'wert',
): DiscardChoice {
  const select = (margin: number, value: number) =>
    prefer === 'wert'
      ? selectionScore(margin, value)
      : margin >= 0
        ? 10 + margin + value * 0.01
        : margin;
  const types: GameType[] = [
    ...SUITS.map((trump) => ({ kind: 'farbe', trump }) as const),
    { kind: 'grand' },
    { kind: 'null' },
  ];
  let best: DiscardChoice | undefined;
  for (const type of types) {
    const value = valueWith12(type, twelve);
    if (type.kind === 'null' && value < bid) continue; // Null unter Reizwert nicht ansagbar
    const overbid = value < bid;
    for (let i = 0; i < twelve.length; i++) {
      for (let j = i + 1; j < twelve.length; j++) {
        const pushed = [twelve[i]!, twelve[j]!];
        const rest = twelve.filter((_, k) => k !== i && k !== j);
        const score = select(scoreAfterDiscard(rest, pushed, type), value) - (overbid ? 50 : 0);
        if (!best || score > best.score)
          best = { type, discard: [pushed[0]!, pushed[1]!], score, overbid };
      }
    }
  }
  return best!;
}

/** Stärkste Karte zuerst (für Hilfsfunktionen der Spiel-KI). */
export function byStrengthDesc(type: GameType) {
  return (a: Card, b: Card) => cardStrength(b, type) - cardStrength(a, type);
}
