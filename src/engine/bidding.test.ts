import { describe, expect, it } from 'vitest';
import {
  REIZWERTE,
  applyBid,
  createBidding,
  nextBid,
  positionsFor,
  whoseTurn,
  type BidAction,
  type BiddingState,
} from './bidding';
import type { Seat } from './types';

/** Spielt eine Folge von Reizaktionen ab. */
function run(dealer: Seat, actions: BidAction[]): BiddingState {
  return actions.reduce(applyBid, createBidding(dealer));
}

describe('Reizwerte', () => {
  it('beginnen mit der bekannten Reihe', () => {
    expect(REIZWERTE.slice(0, 20)).toEqual([
      18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44, 45, 46, 48, 50, 54, 55, 59, 60,
    ]);
  });

  it('enthalten nur erreichbare Spielwerte und enden bei 264 (Grand ouvert mit 4)', () => {
    expect(REIZWERTE).not.toContain(19);
    expect(REIZWERTE).not.toContain(21);
    expect(REIZWERTE).not.toContain(25);
    expect(REIZWERTE.at(-1)).toBe(264);
  });

  it('liefern den nächsthöheren Reizwert', () => {
    expect(nextBid(0)).toBe(18);
    expect(nextBid(18)).toBe(20);
    expect(nextBid(23)).toBe(24);
    expect(nextBid(264)).toBeUndefined();
  });
});

describe('Positionen', () => {
  it('Vorhand sitzt links vom Geber, Hinterhand ist der Geber', () => {
    expect(positionsFor(0)).toEqual({ vorhand: 1, mittelhand: 2, hinterhand: 0 });
    expect(positionsFor(2)).toEqual({ vorhand: 0, mittelhand: 1, hinterhand: 2 });
  });
});

describe('Reizablauf', () => {
  // Geber 2: Vorhand 0, Mittelhand 1, Hinterhand 2
  const V = 0,
    M = 1,
    H = 2;

  it('Mittelhand sagt zuerst, Vorhand hört', () => {
    const s = createBidding(2);
    expect(whoseTurn(s)).toEqual({ seat: M, role: 'sagen', minimum: 18 });
    const s2 = applyBid(s, { type: 'sagen', seat: M, value: 18 });
    expect(whoseTurn(s2)).toEqual({ seat: V, role: 'hoeren', value: 18 });
  });

  it('danach reizt Hinterhand den Gewinner', () => {
    const s = run(2, [
      { type: 'sagen', seat: M, value: 18 },
      { type: 'hoeren', seat: V },
      { type: 'sagen', seat: M, value: 20 },
      { type: 'passen', seat: V },
    ]);
    expect(whoseTurn(s)).toEqual({ seat: H, role: 'sagen', minimum: 22 });
    const end = run(2, [
      { type: 'sagen', seat: M, value: 18 },
      { type: 'hoeren', seat: V },
      { type: 'sagen', seat: M, value: 20 },
      { type: 'passen', seat: V },
      { type: 'sagen', seat: H, value: 22 },
      { type: 'hoeren', seat: M },
      { type: 'passen', seat: H },
    ]);
    expect(end.result).toEqual({ kind: 'spieler', seat: M, value: 22 });
  });

  it('Hinterhand gewinnt, wenn der Gewinner aus Runde 1 passt', () => {
    const end = run(2, [
      { type: 'passen', seat: M },
      { type: 'sagen', seat: H, value: 18 },
      { type: 'hoeren', seat: V },
      { type: 'sagen', seat: H, value: 23 },
      { type: 'passen', seat: V },
    ]);
    expect(end.result).toEqual({ kind: 'spieler', seat: H, value: 23 });
  });

  it('Reizwerte dürfen übersprungen werden, aber nicht falsch oder niedriger sein', () => {
    const s = applyBid(createBidding(2), { type: 'sagen', seat: M, value: 30 });
    expect(s.highest).toBe(30);
    expect(() => applyBid(createBidding(2), { type: 'sagen', seat: M, value: 19 })).toThrow();
    const s2 = applyBid(s, { type: 'hoeren', seat: V });
    expect(() => applyBid(s2, { type: 'sagen', seat: M, value: 27 })).toThrow();
    expect(() => applyBid(s2, { type: 'sagen', seat: M, value: 30 })).toThrow();
  });

  it('nur der Spieler am Zug darf handeln', () => {
    expect(() => applyBid(createBidding(2), { type: 'sagen', seat: V, value: 18 })).toThrow();
    expect(() => applyBid(createBidding(2), { type: 'hoeren', seat: M })).toThrow();
  });

  it('passen Mittel- und Hinterhand ohne Gebot, darf Vorhand 18 spielen', () => {
    const s = run(2, [
      { type: 'passen', seat: M },
      { type: 'passen', seat: H },
    ]);
    expect(whoseTurn(s)).toEqual({ seat: V, role: 'sagen', minimum: 18 });
    const played = applyBid(s, { type: 'sagen', seat: V, value: 18 });
    expect(played.result).toEqual({ kind: 'spieler', seat: V, value: 18 });
  });

  it('passen alle drei, ist das Spiel eingepasst', () => {
    const s = run(2, [
      { type: 'passen', seat: M },
      { type: 'passen', seat: H },
      { type: 'passen', seat: V },
    ]);
    expect(s.result).toEqual({ kind: 'eingepasst' });
    expect(whoseTurn(s)).toBeNull();
  });

  it('Vorhand gewinnt beim Halten bis zum Passen von Mittel- und Hinterhand', () => {
    const end = run(2, [
      { type: 'sagen', seat: M, value: 18 },
      { type: 'hoeren', seat: V },
      { type: 'passen', seat: M },
      { type: 'sagen', seat: H, value: 20 },
      { type: 'hoeren', seat: V },
      { type: 'passen', seat: H },
    ]);
    expect(end.result).toEqual({ kind: 'spieler', seat: V, value: 20 });
  });

  it('protokolliert alle Gebote', () => {
    const s = run(2, [
      { type: 'sagen', seat: M, value: 18 },
      { type: 'passen', seat: V },
    ]);
    expect(s.history).toHaveLength(2);
  });
});
