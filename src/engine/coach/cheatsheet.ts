/**
 * Spickzettel: Kartenwerte, Grundwerte und wie aus Spitzen und Stufen ein Spielwert
 * (und damit die Reizgrenze) wird. Alles aus den Konstanten der Engine abgeleitet,
 * damit Erklärung und Regeln nie auseinanderlaufen.
 */
import type { Card, GameType, Rank, Suit } from '../types';
import { BASE_VALUE, NULL_VALUE } from '../gameValue';
import { REIZWERTE } from '../bidding';
import { SUITS, cardPoints } from '../cards';
import { isTrump, suitOrder, trumpOrder } from '../rules/order';
import type { Naming } from './naming';

/** Kartenwerte (Augen) von hoch nach niedrig. */
export const CARD_VALUE_ROWS: readonly { rank: Rank; points: number }[] = (
  ['A', '10', 'K', 'D', 'B', '9', '8', '7'] as const
).map((rank) => ({ rank, points: cardPoints({ suit: 'herz', rank }) }));

export type CalcGame = Suit | 'grand';

export const GAME_LABEL: Record<CalcGame, string> = {
  karo: 'Karo',
  herz: 'Herz',
  pik: 'Pik',
  kreuz: 'Kreuz',
  grand: 'Grand',
};

export const NULL_ROWS: readonly { label: string; value: number }[] = [
  { label: 'Null', value: NULL_VALUE.null },
  { label: 'Null Hand', value: NULL_VALUE.nullHand },
  { label: 'Null ouvert', value: NULL_VALUE.nullOuvert },
  { label: 'Null ouvert Hand', value: NULL_VALUE.nullOuvertHand },
];

/** Höchstzahl an Spitzen: im Farbspiel alle 11 Trümpfe, im Grand nur die 4 Buben. */
export function maxSpitzen(game: CalcGame): number {
  return game === 'grand' ? 4 : 11;
}

export interface CalcInput {
  game: CalcGame;
  mit: boolean;
  spitzen: number;
  hand: boolean;
  schneider: boolean;
  schneiderAngesagt: boolean;
  schwarz: boolean;
  schwarzAngesagt: boolean;
  ouvert: boolean;
}

export interface CalcResult {
  /** Eingabe mit allen Stufen, die zwingend dazugehören (z. B. Ouvert → Hand). */
  input: CalcInput;
  steps: { label: string; count: number }[];
  stufen: number;
  base: number;
  value: number;
  formula: string;
}

/** Ergänzt Pflicht-Stufen, wie es die ISkO vorgibt. */
export function normalizeCalc(raw: CalcInput): CalcInput {
  const i = { ...raw };
  i.spitzen = Math.max(1, Math.min(maxSpitzen(i.game), Math.round(i.spitzen)));
  if (i.ouvert) i.schwarzAngesagt = true;
  if (i.schwarzAngesagt) {
    i.schneiderAngesagt = true;
    i.schwarz = true;
  }
  if (i.schneiderAngesagt) {
    i.hand = true;
    i.schneider = true;
  }
  if (i.schwarz) i.schneider = true;
  return i;
}

/** Spielwert = Grundwert × Stufen, Schritt für Schritt. */
export function calcValue(raw: CalcInput): CalcResult {
  const input = normalizeCalc(raw);
  const steps: { label: string; count: number }[] = [
    { label: `${input.mit ? 'mit' : 'ohne'} ${input.spitzen}`, count: input.spitzen },
    { label: 'Spiel', count: 1 },
  ];
  if (input.hand) steps.push({ label: 'Hand', count: 1 });
  if (input.schneider) steps.push({ label: 'Schneider', count: 1 });
  if (input.schneiderAngesagt) steps.push({ label: 'Schneider angesagt', count: 1 });
  if (input.schwarz) steps.push({ label: 'Schwarz', count: 1 });
  if (input.schwarzAngesagt) steps.push({ label: 'Schwarz angesagt', count: 1 });
  if (input.ouvert) steps.push({ label: 'Ouvert', count: 1 });
  const stufen = steps.reduce((s, x) => s + x.count, 0);
  const base = BASE_VALUE[input.game];
  const value = stufen * base;
  const formula = `(${steps.map((s) => s.count).join(' + ')}) × ${base} = ${stufen} × ${base} = ${value}`;
  return { input, steps, stufen, base, value, formula };
}

export interface ReizwertRow {
  value: number;
  /** Woher der Wert kommt, z. B. „Karo × 2“ oder „Null“. */
  ways: string[];
}

/** Jeder Reizwert mit allen Spielen, die genau diesen Wert haben können. */
export function reizwertRows(): ReizwertRow[] {
  return REIZWERTE.map((value) => {
    const ways: string[] = [];
    for (const game of ['karo', 'herz', 'pik', 'kreuz', 'grand'] as const) {
      const base = BASE_VALUE[game];
      const m = value / base;
      if (Number.isInteger(m) && m >= 2 && m <= maxSpitzen(game) + 7) {
        ways.push(`${GAME_LABEL[game]} × ${m}`);
      }
    }
    for (const n of NULL_ROWS) if (n.value === value) ways.push(n.label);
    return { value, ways };
  });
}

/** Der höchste Reizwert, den ein Spiel mit diesem Wert noch hält. */
export function highestBidFor(value: number): number | undefined {
  return [...REIZWERTE].reverse().find((v) => v <= value);
}

/** Welche Spielart der Spickzettel bei der Trumpf-Übersicht zeigt. */
export type TrumpView = CalcGame | 'null';

export function gameTypeFor(view: TrumpView): GameType {
  if (view === 'null') return { kind: 'null' };
  if (view === 'grand') return { kind: 'grand' };
  return { kind: 'farbe', trump: view };
}

/** Trümpfe und Fehlfarben einer Spielart, jeweils von hoch nach niedrig. */
export function trumpOverview(type: GameType): {
  trumps: Card[];
  suits: { suit: Suit; cards: Card[] }[];
} {
  const suits = SUITS.filter((s) => !(type.kind === 'farbe' && type.trump === s)).map((suit) => ({
    suit,
    cards: suitOrder(suit, type),
  }));
  return { trumps: trumpOrder(type), suits };
}

/** Ein Satz, was in diesem Spiel Trumpf ist und wie viele davon in der Hand sind. */
export function trumpLegend(type: GameType, hand: readonly Card[], naming: Naming): string {
  if (type.kind === 'null') return 'Im Nullspiel gibt es keinen Trumpf.';
  const n = hand.filter((c) => isTrump(c, type)).length;
  const count =
    n === 0 ? 'Du hast keinen davon.' : n === 1 ? 'Du hast einen davon.' : `Du hast ${n} davon.`;
  if (type.kind === 'grand') return `Trumpf sind nur die vier ${naming.jacks}. ${count}`;
  return `Trumpf sind die vier ${naming.jacks} und alle ${naming.suit(type.trump)}-Karten, zusammen 11. ${count}`;
}
