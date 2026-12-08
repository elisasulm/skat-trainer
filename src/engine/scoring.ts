/**
 * Abrechnung nach dem Seeger-Fabian-System.
 *
 * - Gewonnen: Alleinspieler erhält Spielwert + 50.
 * - Verloren: Alleinspieler erhält −2 × Spielwert − 50, jeder Gegenspieler +40 (Dreiertisch).
 * - Kontra verdoppelt, Re vervierfacht den Spielwert; Bock verdoppelt zusätzlich.
 * - Eingepasst: keine Punkte.
 * - Ramsch: wer die meisten Augen hat, erhält sie als Minus (Jungfrau verdoppelt,
 *   Durchmarsch +120). Ramsch kennt keine 50/40 Wertungspunkte.
 */
import type { Declaration, KontraLevel, Seat } from './types';

export type SeatScores = [number, number, number];

export interface NormalResult {
  kind: 'normal';
  declarer: Seat;
  declaration: Declaration;
  bid: number;
  won: boolean;
  /** Spielwert ohne Kontra/Re/Bock, bei Verlust einfach. */
  value: number;
  declarerPoints: number;
  ueberreizt: boolean;
  schneider: boolean;
  schwarz: boolean;
  kontra: KontraLevel;
}

export interface RamschResult {
  kind: 'ramsch';
  /** Augen je Sitz (inkl. Skat beim Gewinner des letzten Stichs). */
  points: SeatScores;
  /** Stiche je Sitz. */
  tricks: SeatScores;
}

export type GameResult = NormalResult | RamschResult | { kind: 'eingepasst' };

export const WIN_BONUS = 50;
export const LOSS_PENALTY = 50;
export const OPPONENT_BONUS = 40;

export interface ScoreOptions {
  bock?: boolean;
}

/** Punkte für die Spielliste, je Sitz. */
export function scoreGame(result: GameResult, opts: ScoreOptions = {}): SeatScores {
  if (result.kind === 'eingepasst') return [0, 0, 0];
  const bockFactor = opts.bock ? 2 : 1;
  if (result.kind === 'ramsch') return scoreRamsch(result).map((p) => p * bockFactor) as SeatScores;

  const value = result.value * 2 ** result.kontra * bockFactor;
  const scores: SeatScores = [0, 0, 0];
  if (result.won) {
    scores[result.declarer] = value + WIN_BONUS;
  } else {
    for (const s of [0, 1, 2] as const) {
      scores[s] = s === result.declarer ? -2 * value - LOSS_PENALTY : OPPONENT_BONUS;
    }
  }
  return scores;
}

/** Ramsch ohne Bock. */
export function scoreRamsch(r: RamschResult): SeatScores {
  const scores: SeatScores = [0, 0, 0];
  const durchmarsch = r.tricks.findIndex((t) => t === 10);
  if (durchmarsch >= 0) {
    scores[durchmarsch] = 120;
    return scores;
  }
  const max = Math.max(...r.points);
  const jungfrauen = r.tricks.filter((t) => t === 0).length;
  const factor = 2 ** jungfrauen;
  r.points.forEach((p, s) => {
    if (p === max) scores[s] = -p * factor;
  });
  return scores;
}

/** Löst dieses Spiel eine Bock-Runde aus? (60:60 oder verloren mit Kontra und Re) */
export function bockTriggers(result: GameResult): boolean {
  if (result.kind !== 'normal' || result.declaration.type.kind === 'null') return false;
  if (result.declarerPoints === 60) return true;
  return result.kontra === 2 && !result.won;
}
