/**
 * Spielliste: eine Serie von Spielen mit wechselndem Geber, Seeger-Fabian-Punkten
 * und optionalen Bock-Runden.
 */
import { bockTriggers, scoreGame, type GameResult, type SeatScores } from './scoring';
import type { RuleOptions, Seat } from './types';

export interface SheetEntry {
  /** Laufende Nummer, ab 1. */
  readonly number: number;
  readonly dealer: Seat;
  readonly seed: number;
  readonly result: GameResult;
  readonly scores: SeatScores;
  readonly bock: boolean;
}

export interface ScoreSheet {
  readonly id: string;
  readonly createdAt: number;
  readonly rules: RuleOptions;
  /** Anzahl Spiele der Serie, null = freies Spiel. */
  readonly length: number | null;
  readonly entries: readonly SheetEntry[];
  /** Wie viele Bock-Spiele noch ausstehen. */
  readonly bockQueue: number;
}

/** Spiele pro Bock-Runde (eine Runde = jeder gibt einmal). */
export const BOCK_ROUND = 3;

export function createSheet(rules: RuleOptions, length: number | null): ScoreSheet {
  return {
    id: `liste-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    createdAt: Date.now(),
    rules,
    length,
    entries: [],
    bockQueue: 0,
  };
}

/** Geber des nächsten Spiels. Startet mit Sitz 2, damit du im ersten Spiel Vorhand bist. */
export function dealerFor(sheet: ScoreSheet): Seat {
  return ((sheet.entries.length + 2) % 3) as Seat;
}

export function isBockGame(sheet: ScoreSheet): boolean {
  return sheet.rules.bock && sheet.bockQueue > 0;
}

export function recordGame(sheet: ScoreSheet, result: GameResult, seed: number): ScoreSheet {
  const bock = isBockGame(sheet);
  const scores = scoreGame(result, { bock });
  let bockQueue = sheet.bockQueue;
  // Ein eingepasstes Spiel verbraucht kein Bock-Spiel.
  if (bock && result.kind !== 'eingepasst') bockQueue--;
  if (sheet.rules.bock && bockTriggers(result)) bockQueue += BOCK_ROUND;
  const entry: SheetEntry = {
    number: sheet.entries.length + 1,
    dealer: dealerFor(sheet),
    seed,
    result,
    scores,
    bock,
  };
  return { ...sheet, entries: [...sheet.entries, entry], bockQueue };
}

export function totals(sheet: ScoreSheet): SeatScores {
  const t: SeatScores = [0, 0, 0];
  for (const e of sheet.entries) for (const s of [0, 1, 2] as const) t[s] += e.scores[s];
  return t;
}

export function isFinished(sheet: ScoreSheet): boolean {
  return sheet.length !== null && sheet.entries.length >= sheet.length;
}

/** Gewonnene und verlorene Spiele als Alleinspieler, je Sitz. */
export function sheetStats(sheet: ScoreSheet): { won: number; lost: number }[] {
  const out = [0, 1, 2].map(() => ({ won: 0, lost: 0 }));
  for (const e of sheet.entries) {
    if (e.result.kind !== 'normal') continue;
    const s = out[e.result.declarer]!;
    if (e.result.won) s.won++;
    else s.lost++;
  }
  return out;
}
