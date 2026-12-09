import { describe, expect, it } from 'vitest';
import { cards } from './cards';
import {
  BASE_VALUE,
  canDeclare,
  declaration,
  evaluateGame,
  spitzen,
  validateDeclaration,
} from './gameValue';
import type { Declaration, GameType } from './types';

const kreuz: GameType = { kind: 'farbe', trump: 'kreuz' };
const pik: GameType = { kind: 'farbe', trump: 'pik' };
const herz: GameType = { kind: 'farbe', trump: 'herz' };
const karo: GameType = { kind: 'farbe', trump: 'karo' };
const grand: GameType = { kind: 'grand' };
const nul: GameType = { kind: 'null' };

// Zwölf Karten des Alleinspielers (Hand + Skat). Für die Spitzen zählt der Skat mit.
const mit2 = cards('♣B ♠B ♦B ♣A ♣10 ♣7 ♥A ♥10 ♠7 ♠8 ♦9 ♦8');
const ohne3 = cards('♦B ♣A ♣10 ♣7 ♥A ♥10 ♠7 ♠8 ♦9 ♦8 ♥7 ♥8');
const mit4 = cards('♣B ♠B ♥B ♦B ♣A ♣10 ♥A ♥10 ♠A ♠10 ♦A ♦10');
const keinTrumpfHerz = cards('♣A ♣10 ♣K ♣D ♣9 ♠A ♠10 ♠K ♦A ♦10 ♦K ♦D');
const mit1 = cards('♣B ♣A ♣10 ♣7 ♥A ♥10 ♠7 ♠8 ♦9 ♦8 ♥7 ♥8');

describe('Grundwerte', () => {
  it('Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24', () => {
    expect(BASE_VALUE).toEqual({ karo: 9, herz: 10, pik: 11, kreuz: 12, grand: 24 });
  });
});

describe('Spitzen', () => {
  it('zählt "mit" lückenlos von oben', () => {
    expect(spitzen(mit2, kreuz)).toEqual({ mit: true, count: 2 });
    expect(spitzen(mit4, grand)).toEqual({ mit: true, count: 4 });
    expect(spitzen(mit1, kreuz)).toEqual({ mit: true, count: 1 });
  });

  it('zählt "ohne" bis zum ersten eigenen Trumpf', () => {
    expect(spitzen(ohne3, pik)).toEqual({ mit: false, count: 3 });
  });

  it('Farbspiel kann bis "ohne 11" gehen, Grand höchstens 4', () => {
    expect(spitzen(keinTrumpfHerz, herz)).toEqual({ mit: false, count: 11 });
    expect(spitzen(keinTrumpfHerz, grand)).toEqual({ mit: false, count: 4 });
  });

  it('mit allen Trümpfen im Farbspiel', () => {
    const alle = cards('♣B ♠B ♥B ♦B ♦A ♦10 ♦K ♦D ♦9 ♦8 ♦7 ♣A');
    expect(spitzen(alle, karo)).toEqual({ mit: true, count: 11 });
  });
});

describe('Ansagen prüfen', () => {
  it('Schneider ansagen nur im Handspiel', () => {
    const ohneHand: Declaration = { ...declaration(kreuz), schneiderAngesagt: true };
    expect(validateDeclaration(ohneHand)).not.toBeNull();
    // die Hilfsfunktion ergänzt "Hand" automatisch
    expect(declaration(kreuz, { schneiderAngesagt: true }).hand).toBe(true);
    expect(
      validateDeclaration(declaration(kreuz, { hand: true, schneiderAngesagt: true })),
    ).toBeNull();
  });

  it('Ouvert bei Farbe und Grand schließt Hand und Schwarz angesagt ein', () => {
    const d = declaration(grand, { ouvert: true });
    expect(d).toMatchObject({ hand: true, schneiderAngesagt: true, schwarzAngesagt: true });
    expect(validateDeclaration(d)).toBeNull();
    const kaputt: Declaration = { ...d, schwarzAngesagt: false };
    expect(validateDeclaration(kaputt)).not.toBeNull();
  });

  it('Schwarz angesagt schließt Schneider angesagt ein', () => {
    expect(declaration(kreuz, { hand: true, schwarzAngesagt: true }).schneiderAngesagt).toBe(true);
  });

  it('Null kennt kein Schneider und kein Schwarz', () => {
    const d: Declaration = { ...declaration(nul, { hand: true }), schneiderAngesagt: true };
    expect(validateDeclaration(d)).not.toBeNull();
    expect(validateDeclaration(declaration(nul, { ouvert: true }))).toBeNull();
  });
});

describe('Spielwert gewonnener Spiele', () => {
  const won = { declarerPoints: 70, declarerTricks: 6 };

  it('Kreuz mit 2: (2 + 1) × 12 = 36', () => {
    const r = evaluateGame({
      declaration: declaration(kreuz),
      declarerCards: mit2,
      bid: 18,
      ...won,
    });
    expect(r).toMatchObject({ won: true, value: 36, multiplier: 3, ueberreizt: false });
  });

  it('Pik ohne 3: (3 + 1) × 11 = 44', () => {
    const r = evaluateGame({
      declaration: declaration(pik),
      declarerCards: ohne3,
      bid: 18,
      ...won,
    });
    expect(r.value).toBe(44);
  });

  it('Herz ohne 11: 12 × 10 = 120', () => {
    const r = evaluateGame({
      declaration: declaration(herz),
      declarerCards: keinTrumpfHerz,
      bid: 18,
      ...won,
    });
    expect(r.value).toBe(120);
  });

  it('Grand Hand mit 4: (4 + 1 + 1) × 24 = 144', () => {
    const r = evaluateGame({
      declaration: declaration(grand, { hand: true }),
      declarerCards: mit4,
      bid: 18,
      ...won,
    });
    expect(r.value).toBe(144);
  });

  it('Schneider zählt eine Stufe, wenn die Gegner 30 oder weniger haben', () => {
    const r = evaluateGame({
      declaration: declaration(karo),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 90,
      declarerTricks: 8,
    });
    expect(r).toMatchObject({ won: true, schneider: true, value: 27 });
    const knapp = evaluateGame({
      declaration: declaration(karo),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 89,
      declarerTricks: 8,
    });
    expect(knapp).toMatchObject({ schneider: false, value: 18 });
  });

  it('Schwarz zählt Schneider und Schwarz', () => {
    const r = evaluateGame({
      declaration: declaration(kreuz),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 120,
      declarerTricks: 10,
    });
    expect(r).toMatchObject({ won: true, schwarz: true, value: (1 + 1 + 1 + 1) * 12 });
  });

  it('Grand Hand ohne 1, Schneider angesagt und erreicht: 5 × 24 = 120', () => {
    const r = evaluateGame({
      declaration: declaration(grand, { hand: true, schneiderAngesagt: true }),
      declarerCards: cards('♠B ♥B ♦B ♣A ♣10 ♥A ♥10 ♠A ♠10 ♦A ♦10 ♦K'),
      bid: 18,
      declarerPoints: 95,
      declarerTricks: 8,
    });
    expect(r).toMatchObject({ won: true, value: 120 });
  });

  it('Kreuz Hand mit 1, Schwarz angesagt und erreicht: 7 × 12 = 84', () => {
    const r = evaluateGame({
      declaration: declaration(kreuz, { hand: true, schwarzAngesagt: true }),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 120,
      declarerTricks: 10,
    });
    expect(r).toMatchObject({ won: true, value: 84 });
  });

  it('Kreuz ouvert mit 1: 8 × 12 = 96', () => {
    const r = evaluateGame({
      declaration: declaration(kreuz, { ouvert: true }),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 120,
      declarerTricks: 10,
    });
    expect(r).toMatchObject({ won: true, value: 96 });
  });

  it('61 Augen gewinnen, 60 verlieren', () => {
    const base = {
      declaration: declaration(kreuz),
      declarerCards: mit1,
      bid: 18,
      declarerTricks: 5,
    };
    expect(evaluateGame({ ...base, declarerPoints: 61 }).won).toBe(true);
    expect(evaluateGame({ ...base, declarerPoints: 60 }).won).toBe(false);
  });
});

describe('Spielwert verlorener Spiele', () => {
  it('normal verloren: einfacher Spielwert (die Verdopplung macht die Abrechnung)', () => {
    const r = evaluateGame({
      declaration: declaration(herz),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 59,
      declarerTricks: 4,
    });
    expect(r).toMatchObject({ won: false, value: 20, ueberreizt: false });
  });

  it('Alleinspieler selbst Schneider: Stufe zählt mit', () => {
    const r = evaluateGame({
      declaration: declaration(herz),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 30,
      declarerTricks: 2,
    });
    expect(r).toMatchObject({ won: false, schneider: true, value: 30 });
  });

  it('Alleinspieler schwarz: Schneider und Schwarz zählen', () => {
    const r = evaluateGame({
      declaration: declaration(herz),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 4,
      declarerTricks: 0,
    });
    expect(r).toMatchObject({ won: false, schwarz: true, value: 40 });
  });

  it('Schneider angesagt, aber nicht erreicht: verloren, angesagte Stufen zählen', () => {
    const r = evaluateGame({
      declaration: declaration(herz, { hand: true, schneiderAngesagt: true }),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 80,
      declarerTricks: 7,
    });
    expect(r).toMatchObject({ won: false, value: (1 + 1 + 1 + 1 + 1) * 10 });
  });

  it('Schwarz angesagt, aber ein Stich abgegeben: verloren', () => {
    const r = evaluateGame({
      declaration: declaration(kreuz, { hand: true, schwarzAngesagt: true }),
      declarerCards: mit1,
      bid: 18,
      declarerPoints: 110,
      declarerTricks: 9,
    });
    expect(r).toMatchObject({ won: false, value: 7 * 12 });
  });
});

describe('Überreizen', () => {
  it('Spielwert unter dem Reizwert: verloren mit dem nächsten Vielfachen des Grundwerts', () => {
    // Kreuz mit 1 = 24, gereizt bis 30 → verloren mit 36
    const r = evaluateGame({
      declaration: declaration(kreuz),
      declarerCards: mit1,
      bid: 30,
      declarerPoints: 75,
      declarerTricks: 6,
    });
    expect(r).toMatchObject({ won: false, ueberreizt: true, value: 36 });
  });

  it('ein Schneider kann das Überreizen noch retten', () => {
    const r = evaluateGame({
      declaration: declaration(kreuz),
      declarerCards: mit1,
      bid: 30,
      declarerPoints: 95,
      declarerTricks: 8,
    });
    expect(r).toMatchObject({ won: true, ueberreizt: false, value: 36 });
  });

  it('verloren und überreizt: der höhere Wert gilt', () => {
    // Herz mit 1 als Schneider verloren = 30, gereizt bis 33 → nächstes Vielfaches 40
    const r = evaluateGame({
      declaration: declaration(herz),
      declarerCards: mit1,
      bid: 33,
      declarerPoints: 20,
      declarerTricks: 2,
    });
    expect(r).toMatchObject({ won: false, ueberreizt: true, value: 40 });
  });
});

describe('Nullspiele', () => {
  const any12 = mit1;
  it('feste Werte: 23, 35, 46, 59', () => {
    const v = (d: Declaration) =>
      evaluateGame({
        declaration: d,
        declarerCards: any12,
        bid: 18,
        declarerPoints: 0,
        declarerTricks: 0,
      }).value;
    expect(v(declaration(nul))).toBe(23);
    expect(v(declaration(nul, { hand: true }))).toBe(35);
    expect(v(declaration(nul, { ouvert: true }))).toBe(46);
    expect(v(declaration(nul, { ouvert: true, hand: true }))).toBe(59);
  });

  it('gewonnen ohne Stich, verloren mit dem ersten Stich', () => {
    const base = {
      declaration: declaration(nul),
      declarerCards: any12,
      bid: 23,
      declarerPoints: 0,
    };
    expect(evaluateGame({ ...base, declarerTricks: 0 }).won).toBe(true);
    expect(evaluateGame({ ...base, declarerTricks: 1 })).toMatchObject({ won: false, value: 23 });
  });

  it('Nullspiele unter dem Reizwert sind nicht ansagbar, Farbspiele immer', () => {
    expect(canDeclare(declaration(nul), 24)).toBe(false);
    expect(canDeclare(declaration(nul), 23)).toBe(true);
    expect(canDeclare(declaration(nul, { hand: true }), 24)).toBe(true);
    expect(canDeclare(declaration(karo), 60)).toBe(true);
  });
});
