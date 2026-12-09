import { describe, expect, it } from 'vitest';
import { CARD_VALUE_ROWS, calcValue, highestBidFor, reizwertRows } from './cheatsheet';
import { REIZWERTE } from '../bidding';

const base = {
  game: 'kreuz' as const,
  mit: true,
  spitzen: 2,
  hand: false,
  schneider: false,
  schneiderAngesagt: false,
  schwarz: false,
  schwarzAngesagt: false,
  ouvert: false,
};

describe('Spickzettel', () => {
  it('Kartenwerte ergeben 30 je Farbe, 120 insgesamt', () => {
    const sum = CARD_VALUE_ROWS.reduce((s, r) => s + r.points, 0);
    expect(sum).toBe(30);
    expect(CARD_VALUE_ROWS[0]).toEqual({ rank: 'A', points: 11 });
  });

  it('rechnet Kreuz mit 2 als (2 + 1) × 12 = 36', () => {
    const r = calcValue(base);
    expect(r.value).toBe(36);
    expect(r.formula).toBe('(2 + 1) × 12 = 3 × 12 = 36');
  });

  it('ergänzt Pflicht-Stufen bei Ouvert', () => {
    const r = calcValue({ ...base, game: 'grand', spitzen: 4, ouvert: true });
    expect(r.stufen).toBe(11);
    expect(r.value).toBe(264);
  });

  it('erklärt jeden Reizwert', () => {
    const rows = reizwertRows();
    expect(rows.map((r) => r.value)).toEqual([...REIZWERTE]);
    for (const r of rows) expect(r.ways.length).toBeGreaterThan(0);
    expect(rows[0]).toEqual({ value: 18, ways: ['Karo × 2'] });
    expect(rows.find((r) => r.value === 23)?.ways).toEqual(['Null']);
    expect(rows.find((r) => r.value === 48)?.ways).toEqual(['Kreuz × 4', 'Grand × 2']);
  });

  it('findet die Reizgrenze', () => {
    expect(highestBidFor(36)).toBe(36);
    expect(highestBidFor(26)).toBe(24);
  });
});
