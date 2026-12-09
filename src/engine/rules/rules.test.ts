import { describe, expect, it } from 'vitest';
import { cards, cardKey, parseCard } from '../cards';
import type { GameType } from '../types';
import { effectiveSuit, isTrump, trumpOrder } from './order';
import { trickWinner } from './trick';
import { legalCards } from './legal';

const herz: GameType = { kind: 'farbe', trump: 'herz' };
const grand: GameType = { kind: 'grand' };
const nullGame: GameType = { kind: 'null' };

describe('Trumpf', () => {
  it('Farbspiel: alle Buben und die Trumpffarbe sind Trumpf (11 Trümpfe)', () => {
    expect(trumpOrder(herz).map(cardKey)).toEqual([
      '♣B',
      '♠B',
      '♥B',
      '♦B',
      '♥A',
      '♥10',
      '♥K',
      '♥D',
      '♥9',
      '♥8',
      '♥7',
    ]);
    expect(isTrump(parseCard('♦B'), herz)).toBe(true);
    expect(isTrump(parseCard('♥7'), herz)).toBe(true);
    expect(isTrump(parseCard('♠A'), herz)).toBe(false);
  });

  it('Grand: nur die vier Buben sind Trumpf', () => {
    expect(trumpOrder(grand).map(cardKey)).toEqual(['♣B', '♠B', '♥B', '♦B']);
    expect(isTrump(parseCard('♥A'), grand)).toBe(false);
  });

  it('Null: kein Trumpf, Buben gehören zu ihrer Farbe', () => {
    expect(trumpOrder(nullGame)).toEqual([]);
    expect(isTrump(parseCard('♣B'), nullGame)).toBe(false);
    expect(effectiveSuit(parseCard('♣B'), nullGame)).toBe('kreuz');
    expect(effectiveSuit(parseCard('♣B'), herz)).toBe('trumpf');
  });
});

describe('Stichgewinn', () => {
  it('höchste Karte der ausgespielten Farbe gewinnt, Zehn schlägt König', () => {
    expect(trickWinner(cards('♠K ♠10 ♠A'), herz)).toBe(2);
    expect(trickWinner(cards('♠K ♠10 ♠9'), herz)).toBe(1);
  });

  it('abgeworfene fremde Farbe gewinnt nie', () => {
    expect(trickWinner(cards('♠7 ♦A ♣A'), herz)).toBe(0);
  });

  it('Trumpf sticht jede Fehlfarbe, der kleinste Bube sticht das Trumpf-Ass', () => {
    expect(trickWinner(cards('♠A ♥7 ♠10'), herz)).toBe(1);
    expect(trickWinner(cards('♥A ♦B ♥10'), herz)).toBe(1);
    expect(trickWinner(cards('♦B ♣B ♠B'), herz)).toBe(1);
  });

  it('Grand: Buben stechen, Asse sind nur Farbkarten', () => {
    expect(trickWinner(cards('♣A ♦B ♣10'), grand)).toBe(1);
    expect(trickWinner(cards('♥A ♥10 ♥K'), grand)).toBe(0);
  });

  it('Null: Reihenfolge 7 8 9 10 B D K A, kein Trumpf', () => {
    expect(trickWinner(cards('♥10 ♥B ♥9'), nullGame)).toBe(1);
    expect(trickWinner(cards('♥D ♣B ♥K'), nullGame)).toBe(2);
    expect(trickWinner(cards('♥10 ♥7 ♥8'), nullGame)).toBe(0);
  });
});

describe('Bedienpflicht', () => {
  const hand = cards('♣B ♥A ♥7 ♠10 ♠8 ♦K');

  it('zu Beginn eines Stichs ist jede Karte erlaubt', () => {
    expect(legalCards(hand, [], herz)).toHaveLength(6);
  });

  it('Farbe muss bedient werden', () => {
    expect(legalCards(hand, cards('♠A'), herz).map(cardKey)).toEqual(['♠10', '♠8']);
  });

  it('Trumpf muss mit Trumpf bedient werden, auch mit einem Buben', () => {
    expect(legalCards(hand, cards('♥K'), herz).map(cardKey)).toEqual(['♣B', '♥A', '♥7']);
    expect(legalCards(hand, cards('♠B'), herz).map(cardKey)).toEqual(['♣B', '♥A', '♥7']);
  });

  it('ein Bube darf eine Fehlfarbe nicht bedienen', () => {
    const h = cards('♣B ♥A ♦K');
    // Kreuz wird angespielt: ♣B ist Trumpf, also keine Kreuzkarte vorhanden → alles erlaubt
    expect(legalCards(h, cards('♣A'), herz)).toHaveLength(3);
  });

  it('wer nicht bedienen kann, darf beliebig abwerfen oder stechen', () => {
    expect(legalCards(hand, cards('♣A'), herz)).toHaveLength(6);
  });

  it('Grand: Bube angespielt verlangt Buben', () => {
    expect(legalCards(hand, cards('♦B'), grand).map(cardKey)).toEqual(['♣B']);
    expect(legalCards(hand, cards('♥K'), grand).map(cardKey)).toEqual(['♥A', '♥7']);
  });

  it('Null: Bube zählt zu seiner Farbe', () => {
    expect(legalCards(hand, cards('♣7'), nullGame).map(cardKey)).toEqual(['♣B']);
  });
});
