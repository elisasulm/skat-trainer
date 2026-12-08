/**
 * Reizen nach ISkO.
 *
 * Ablauf:
 * 1. Mittelhand sagt, Vorhand hört (hält oder passt).
 * 2. Hinterhand sagt dem Gewinner aus Runde 1.
 * 3. Hat niemand etwas gesagt, darf Vorhand mit 18 spielen oder passen
 *    (dann ist das Spiel eingepasst).
 *
 * Der Zustand ist unveränderlich: jede Aktion liefert einen neuen Zustand.
 */
import type { Position, Seat } from './types';
import { BASE_VALUE, NULL_VALUES } from './gameValue';

/** Alle gültigen Reizwerte, aufsteigend. Abgeleitet aus allen möglichen Spielwerten. */
export const REIZWERTE: readonly number[] = (() => {
  const values = new Set<number>(NULL_VALUES);
  // Farbspiel: Multiplikator 2 (mit/ohne 1, Spiel 1) bis 18 (ohne 11 + 7 Stufen)
  for (const base of [BASE_VALUE.karo, BASE_VALUE.herz, BASE_VALUE.pik, BASE_VALUE.kreuz]) {
    for (let m = 2; m <= 18; m++) values.add(base * m);
  }
  // Grand: höchstens 4 Spitzen, also Multiplikator bis 11
  for (let m = 2; m <= 11; m++) values.add(BASE_VALUE.grand * m);
  return [...values].filter((v) => v >= 18).sort((a, b) => a - b);
})();

/** Nächster Reizwert über `value`, oder undefined am Ende der Reihe. */
export function nextBid(value: number): number | undefined {
  return REIZWERTE.find((v) => v > value);
}

export function positionsFor(dealer: Seat): Record<Position, Seat> {
  return {
    vorhand: ((dealer + 1) % 3) as Seat,
    mittelhand: ((dealer + 2) % 3) as Seat,
    hinterhand: dealer,
  };
}

export type BidAction =
  | { type: 'sagen'; seat: Seat; value: number }
  | { type: 'hoeren'; seat: Seat }
  | { type: 'passen'; seat: Seat };

export type BiddingResult = { kind: 'spieler'; seat: Seat; value: number } | { kind: 'eingepasst' };

type Stage = 'runde1' | 'runde2' | 'vorhand18' | 'fertig';

export interface BiddingState {
  readonly dealer: Seat;
  readonly stage: Stage;
  /** Wer gerade sagt (bietet). */
  readonly asker: Seat;
  /** Wer gerade hört (antwortet). */
  readonly answerer: Seat;
  /** Wartet das Reizen auf ein Gebot oder auf eine Antwort? */
  readonly awaiting: 'sagen' | 'hoeren';
  /** Höchster bisher gehaltener oder gesagter Wert (0 = noch nichts). */
  readonly highest: number;
  readonly history: readonly BidAction[];
  readonly result?: BiddingResult;
}

export type Turn =
  | { seat: Seat; role: 'sagen'; minimum: number }
  | { seat: Seat; role: 'hoeren'; value: number };

export function createBidding(dealer: Seat): BiddingState {
  const p = positionsFor(dealer);
  return {
    dealer,
    stage: 'runde1',
    asker: p.mittelhand,
    answerer: p.vorhand,
    awaiting: 'sagen',
    highest: 0,
    history: [],
  };
}

/** Wer ist am Zug und was darf er tun? null, wenn das Reizen beendet ist. */
export function whoseTurn(s: BiddingState): Turn | null {
  if (s.stage === 'fertig') return null;
  if (s.awaiting === 'sagen') {
    return { seat: s.asker, role: 'sagen', minimum: nextBid(s.highest) ?? Infinity };
  }
  return { seat: s.answerer, role: 'hoeren', value: s.highest };
}

export function applyBid(s: BiddingState, action: BidAction): BiddingState {
  const turn = whoseTurn(s);
  if (!turn) throw new Error('Das Reizen ist schon beendet');
  if (turn.seat !== action.seat) throw new Error('Dieser Spieler ist nicht am Zug');
  const next = { ...s, history: [...s.history, action] };

  if (action.type === 'sagen') {
    if (turn.role !== 'sagen') throw new Error('Jetzt muss gehört oder gepasst werden');
    if (!REIZWERTE.includes(action.value)) throw new Error(`${action.value} ist kein Reizwert`);
    if (action.value <= s.highest) throw new Error('Das Gebot muss höher sein');
    if (s.stage === 'vorhand18') {
      if (action.value !== 18) throw new Error('Vorhand kann nur 18 sagen');
      return finish(next, { kind: 'spieler', seat: action.seat, value: 18 });
    }
    return { ...next, highest: action.value, awaiting: 'hoeren' };
  }

  if (action.type === 'hoeren') {
    if (turn.role !== 'hoeren') throw new Error('Es gibt nichts zu hören');
    return { ...next, awaiting: 'sagen' };
  }

  // Passen: der Gegenüber gewinnt diese Runde.
  if (s.stage === 'vorhand18') return finish(next, { kind: 'eingepasst' });
  const winner = action.seat === s.asker ? s.answerer : s.asker;
  return endRound(next, winner);
}

/** Eine Reizrunde ist entschieden: weiter zu Runde 2 oder Ende. */
function endRound(s: BiddingState, winner: Seat): BiddingState {
  if (s.stage === 'runde1') {
    const p = positionsFor(s.dealer);
    return { ...s, stage: 'runde2', asker: p.hinterhand, answerer: winner, awaiting: 'sagen' };
  }
  // Runde 2 beendet
  if (s.highest === 0) {
    // Niemand hat gesagt: Vorhand darf 18 spielen.
    const p = positionsFor(s.dealer);
    return { ...s, stage: 'vorhand18', asker: p.vorhand, answerer: p.vorhand, awaiting: 'sagen' };
  }
  return finish(s, { kind: 'spieler', seat: winner, value: s.highest });
}

function finish(s: BiddingState, result: BiddingResult): BiddingState {
  return { ...s, stage: 'fertig', result };
}
