import { describe, expect, it } from 'vitest';
import { cards } from './cards';
import { declaration } from './gameValue';
import { declarationName, explainResult } from './explain';

describe('Ergebnis erklären', () => {
  it('nennt das Spiel verständlich', () => {
    expect(declarationName(declaration({ kind: 'farbe', trump: 'kreuz' }, { hand: true }))).toBe(
      'Kreuz Hand',
    );
    expect(declarationName(declaration({ kind: 'null' }, { ouvert: true }))).toBe('Null ouvert');
    expect(
      declarationName(declaration({ kind: 'grand' }, { hand: true, schneiderAngesagt: true })),
    ).toBe('Grand Hand, Schneider angesagt');
  });

  it('zerlegt den Spielwert in seine Stufen', () => {
    const e = explainResult({
      declaration: declaration({ kind: 'farbe', trump: 'kreuz' }, { hand: true }),
      declarerCards: cards('♣B ♠B ♦B ♣A ♣10 ♣7 ♥A ♥10 ♠7 ♠8 ♦9 ♦8'),
      bid: 18,
      declarerPoints: 92,
      declarerTricks: 8,
    });
    expect(e.won).toBe(true);
    expect(e.steps).toEqual(['mit 2', 'Spiel', 'Hand', 'Schneider']);
    expect(e.formula).toBe('(2 + 1 + 1 + 1) × 12 = 60');
  });

  it('erklärt das Überreizen', () => {
    const e = explainResult({
      declaration: declaration({ kind: 'farbe', trump: 'kreuz' }),
      declarerCards: cards('♣B ♣A ♣10 ♣7 ♥A ♥10 ♠7 ♠8 ♦9 ♦8 ♥7 ♥8'),
      bid: 30,
      declarerPoints: 75,
      declarerTricks: 6,
    });
    expect(e.won).toBe(false);
    expect(e.notes.join(' ')).toMatch(/überreizt/i);
    expect(e.formula).toContain('36');
  });
});
