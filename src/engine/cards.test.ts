import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardPoints, cards, cardKey, parseCard, sumPoints, sortHand } from './cards';
import { createRng, shuffle } from './rng';

describe('Kartenspiel', () => {
  it('hat 32 verschiedene Karten', () => {
    expect(ALL_CARDS).toHaveLength(32);
    expect(new Set(ALL_CARDS.map(cardKey)).size).toBe(32);
  });

  it('zählt Augen nach ISkO: Ass 11, Zehn 10, König 4, Dame 3, Bube 2, sonst 0', () => {
    expect(cardPoints(parseCard('♣A'))).toBe(11);
    expect(cardPoints(parseCard('♣10'))).toBe(10);
    expect(cardPoints(parseCard('♣K'))).toBe(4);
    expect(cardPoints(parseCard('♣D'))).toBe(3);
    expect(cardPoints(parseCard('♣B'))).toBe(2);
    expect(cardPoints(parseCard('♣9'))).toBe(0);
    expect(cardPoints(parseCard('♣8'))).toBe(0);
    expect(cardPoints(parseCard('♣7'))).toBe(0);
  });

  it('hat insgesamt 120 Augen', () => {
    expect(sumPoints(ALL_CARDS)).toBe(120);
  });

  it('liest die Kurzschreibweise für Tests', () => {
    expect(cards('♥10 ♦B')).toEqual([
      { suit: 'herz', rank: '10' },
      { suit: 'karo', rank: 'B' },
    ]);
    expect(() => parseCard('X7')).toThrow();
  });

  it('sortiert eine Hand: Buben zuerst, dann Farben', () => {
    const sorted = sortHand(cards('♦7 ♥B ♣A ♣B ♦A'), { kind: 'grand' });
    expect(sorted.map(cardKey)).toEqual(['♣B', '♥B', '♣A', '♦A', '♦7']);
  });
});

describe('Zufallsgenerator', () => {
  it('liefert mit gleichem Startwert die gleiche Folge', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });

  it('mischt alle Karten ohne Verlust', () => {
    const shuffled = shuffle(ALL_CARDS, createRng(1));
    expect(shuffled).toHaveLength(32);
    expect(new Set(shuffled.map(cardKey)).size).toBe(32);
    expect(shuffled.map(cardKey)).not.toEqual(ALL_CARDS.map(cardKey));
  });
});
