import { describe, expect, it } from 'vitest';
import { cards, cardKey, sumPoints } from './cards';
import { declaration } from './gameValue';
import {
  applyAction,
  createGame,
  currentActor,
  legalActions,
  playerView,
  type GameAction,
  type GameState,
} from './game';
import { createRng, randomInt } from './rng';
import type { RuleOptions } from './types';

const NO_RULES: RuleOptions = { kontraRe: false, ramsch: false, bock: false };

/**
 * Feste Verteilung für Ablauftests. Geber 2 → Vorhand 0, Mittelhand 1, Hinterhand 2.
 * Sitz 0 hat ein starkes Kreuzblatt.
 */
const HANDS = [
  cards('♣B ♠B ♥B ♣A ♣10 ♣K ♣D ♠A ♠10 ♥A'),
  cards('♦B ♣9 ♣8 ♠K ♠D ♠9 ♥10 ♥K ♥D ♦A'),
  cards('♣7 ♠8 ♠7 ♥9 ♥8 ♥7 ♦10 ♦K ♦D ♦9'),
];
const SKAT = cards('♦8 ♦7');

function fixedGame(rules: RuleOptions = NO_RULES): GameState {
  return createGame({ dealer: 2, rules, deal: { hands: HANDS, skat: SKAT } });
}

function play(s: GameState, actions: GameAction[]): GameState {
  return actions.reduce(applyAction, s);
}

/** Reizen: Mittelhand passt, Hinterhand passt, Vorhand spielt 18. */
const VORHAND_SPIELT: GameAction[] = [
  { type: 'reizen', bid: { type: 'passen', seat: 1 } },
  { type: 'reizen', bid: { type: 'passen', seat: 2 } },
  { type: 'reizen', bid: { type: 'sagen', seat: 0, value: 18 } },
];

describe('Geben', () => {
  it('verteilt 3 × 10 Karten und 2 in den Skat, wiederholbar per Startwert', () => {
    const a = createGame({ dealer: 0, rules: NO_RULES, seed: 7 });
    const b = createGame({ dealer: 0, rules: NO_RULES, seed: 7 });
    expect(a.hands.map((h) => h.length)).toEqual([10, 10, 10]);
    expect(a.skat).toHaveLength(2);
    const all = [...a.hands.flat(), ...a.skat].map(cardKey);
    expect(new Set(all).size).toBe(32);
    expect(a.hands).toEqual(b.hands);
  });

  it('beginnt mit dem Reizen, Mittelhand ist am Zug', () => {
    const s = fixedGame();
    expect(s.phase).toBe('reizen');
    expect(currentActor(s)).toBe(1);
  });
});

describe('Spielablauf', () => {
  it('Skat aufnehmen, drücken, ansagen, spielen', () => {
    let s = play(fixedGame(), VORHAND_SPIELT);
    expect(s.phase).toBe('handfrage');
    expect(s.declarer).toBe(0);
    s = applyAction(s, { type: 'skatAufnehmen', seat: 0 });
    expect(s.phase).toBe('druecken');
    expect(s.hands[0]).toHaveLength(12);
    s = applyAction(s, { type: 'druecken', seat: 0, cards: cards('♦8 ♦7') });
    expect(s.hands[0]).toHaveLength(10);
    expect(s.phase).toBe('ansage');
    s = applyAction(s, {
      type: 'ansagen',
      seat: 0,
      declaration: declaration({ kind: 'farbe', trump: 'kreuz' }),
    });
    expect(s.phase).toBe('spiel');
    expect(currentActor(s)).toBe(0); // Vorhand spielt aus
  });

  it('Handspiel direkt ansagen, ohne Skat; Skat zählt trotzdem für den Alleinspieler', () => {
    let s = play(fixedGame(), VORHAND_SPIELT);
    s = applyAction(s, {
      type: 'ansagen',
      seat: 0,
      declaration: declaration({ kind: 'farbe', trump: 'kreuz' }, { hand: true }),
    });
    expect(s.phase).toBe('spiel');
    s = playOut(s, createRng(3));
    expect(s.result?.kind).toBe('normal');
    if (s.result?.kind !== 'normal') return;
    // Augen des Alleinspielers enthalten den Skat (♦8 ♦7 = 0 Augen hier)
    expect(s.result.declarerPoints).toBe(
      sumPoints(s.tricks.filter((t) => t.winner === 0).flatMap((t) => t.cards)),
    );
  });

  it('ohne Hand ansagen geht nur nach Aufnehmen des Skats', () => {
    const s = play(fixedGame(), VORHAND_SPIELT);
    expect(() =>
      applyAction(s, { type: 'ansagen', seat: 0, declaration: declaration({ kind: 'grand' }) }),
    ).toThrow();
  });

  it('nach dem Aufnehmen ist kein Handspiel mehr möglich', () => {
    let s = play(fixedGame(), VORHAND_SPIELT);
    s = applyAction(s, { type: 'skatAufnehmen', seat: 0 });
    s = applyAction(s, { type: 'druecken', seat: 0, cards: cards('♦8 ♦7') });
    expect(() =>
      applyAction(s, {
        type: 'ansagen',
        seat: 0,
        declaration: declaration({ kind: 'grand' }, { hand: true }),
      }),
    ).toThrow();
  });

  it('Drücken nur mit zwei eigenen Karten', () => {
    let s = play(fixedGame(), VORHAND_SPIELT);
    s = applyAction(s, { type: 'skatAufnehmen', seat: 0 });
    expect(() => applyAction(s, { type: 'druecken', seat: 0, cards: cards('♦9 ♦7') })).toThrow();
    expect(() => applyAction(s, { type: 'druecken', seat: 0, cards: cards('♦7') })).toThrow();
  });

  it('Nullspiel unter dem Reizwert wird abgelehnt', () => {
    let s = play(fixedGame(), [
      { type: 'reizen', bid: { type: 'sagen', seat: 1, value: 24 } },
      { type: 'reizen', bid: { type: 'hoeren', seat: 0 } },
      { type: 'reizen', bid: { type: 'passen', seat: 1 } },
      { type: 'reizen', bid: { type: 'passen', seat: 2 } },
    ]);
    s = applyAction(s, { type: 'skatAufnehmen', seat: 0 });
    s = applyAction(s, { type: 'druecken', seat: 0, cards: cards('♦8 ♦7') });
    expect(() =>
      applyAction(s, { type: 'ansagen', seat: 0, declaration: declaration({ kind: 'null' }) }),
    ).toThrow();
  });

  it('Bedienpflicht wird durchgesetzt, und nur wer am Zug ist, darf spielen', () => {
    let s = play(fixedGame(), VORHAND_SPIELT);
    s = applyAction(s, {
      type: 'ansagen',
      seat: 0,
      declaration: declaration({ kind: 'farbe', trump: 'kreuz' }, { hand: true }),
    });
    expect(() => applyAction(s, { type: 'karte', seat: 1, card: cards('♦A')[0]! })).toThrow();
    s = applyAction(s, { type: 'karte', seat: 0, card: cards('♠A')[0]! });
    // Sitz 1 hat Pik, darf nicht ♦A spielen
    expect(() => applyAction(s, { type: 'karte', seat: 1, card: cards('♦A')[0]! })).toThrow();
    s = applyAction(s, { type: 'karte', seat: 1, card: cards('♠9')[0]! });
    s = applyAction(s, { type: 'karte', seat: 2, card: cards('♠7')[0]! });
    expect(s.tricks).toHaveLength(1);
    expect(s.tricks[0]!.winner).toBe(0);
    expect(currentActor(s)).toBe(0); // Stichgewinner spielt aus
  });

  it('Nullspiel endet sofort, wenn der Alleinspieler einen Stich bekommt', () => {
    let s = play(fixedGame(), VORHAND_SPIELT);
    s = applyAction(s, {
      type: 'ansagen',
      seat: 0,
      declaration: declaration({ kind: 'null' }, { hand: true }),
    });
    s = play(s, [
      { type: 'karte', seat: 0, card: cards('♠A')[0]! },
      { type: 'karte', seat: 1, card: cards('♠9')[0]! },
      { type: 'karte', seat: 2, card: cards('♠7')[0]! },
    ]);
    expect(s.phase).toBe('ende');
    expect(s.result).toMatchObject({ kind: 'normal', won: false, value: 35 });
  });
});

describe('Eingepasst und Ramsch', () => {
  const ALLE_PASSEN: GameAction[] = [
    { type: 'reizen', bid: { type: 'passen', seat: 1 } },
    { type: 'reizen', bid: { type: 'passen', seat: 2 } },
    { type: 'reizen', bid: { type: 'passen', seat: 0 } },
  ];

  it('ohne Ramsch: eingepasst, Spiel endet ohne Wertung', () => {
    const s = play(fixedGame(), ALLE_PASSEN);
    expect(s.phase).toBe('ende');
    expect(s.result).toEqual({ kind: 'eingepasst' });
  });

  it('mit Ramsch: Ramsch wird gespielt, der letzte Stich bekommt den Skat', () => {
    let s = play(fixedGame({ ...NO_RULES, ramsch: true }), ALLE_PASSEN);
    expect(s.phase).toBe('spiel');
    expect(s.ramsch).toBe(true);
    s = playOut(s, createRng(5));
    expect(s.result?.kind).toBe('ramsch');
    if (s.result?.kind !== 'ramsch') return;
    expect(s.result.points.reduce((a, b) => a + b)).toBe(120);
  });
});

describe('Kontra und Re', () => {
  it('Gegenspieler dürfen vor dem ersten Stich Kontra sagen, der Alleinspieler Re', () => {
    let s = play(fixedGame({ ...NO_RULES, kontraRe: true }), VORHAND_SPIELT);
    s = applyAction(s, {
      type: 'ansagen',
      seat: 0,
      declaration: declaration({ kind: 'farbe', trump: 'kreuz' }, { hand: true }),
    });
    expect(s.phase).toBe('kontra');
    expect(currentActor(s)).toBe(1);
    s = applyAction(s, { type: 'kontra', seat: 1, sagt: true });
    expect(s.kontra).toBe(1);
    expect(currentActor(s)).toBe(0); // Alleinspieler darf Re sagen
    s = applyAction(s, { type: 'kontra', seat: 0, sagt: true });
    expect(s.kontra).toBe(2);
    expect(s.phase).toBe('spiel');
  });

  it('sagt niemand Kontra, geht es direkt los', () => {
    let s = play(fixedGame({ ...NO_RULES, kontraRe: true }), VORHAND_SPIELT);
    s = applyAction(s, {
      type: 'ansagen',
      seat: 0,
      declaration: declaration({ kind: 'grand' }, { hand: true }),
    });
    s = applyAction(s, { type: 'kontra', seat: 1, sagt: false });
    s = applyAction(s, { type: 'kontra', seat: 2, sagt: false });
    expect(s.phase).toBe('spiel');
    expect(s.kontra).toBe(0);
  });
});

describe('Spielersicht', () => {
  it('zeigt nur eigene Karten, beim Ouvert auch die des Alleinspielers', () => {
    let s = play(fixedGame(), VORHAND_SPIELT);
    const v1 = playerView(s, 1);
    expect(v1.hand).toHaveLength(10);
    expect(v1.openHands[0]).toBeUndefined();
    expect(v1.skat).toBeUndefined();
    s = applyAction(s, {
      type: 'ansagen',
      seat: 0,
      declaration: declaration({ kind: 'null' }, { hand: true, ouvert: true }),
    });
    expect(playerView(s, 1).openHands[0]).toHaveLength(10);
  });
});

/** Spielt mit zufälligen erlaubten Aktionen zu Ende. */
function playOut(s: GameState, rng: () => number): GameState {
  let state = s;
  for (let guard = 0; state.phase !== 'ende'; guard++) {
    if (guard > 500) throw new Error('Endlosschleife');
    const options = legalActions(state);
    state = applyAction(state, options[randomInt(rng, options.length)]!);
  }
  return state;
}

describe('Simulation: zufällige Spiele verletzen nie die Regeln', () => {
  it('2000 Spiele mit allen Optionen', () => {
    const rng = createRng(2026);
    const rules: RuleOptions = { kontraRe: true, ramsch: true, bock: true };
    for (let i = 0; i < 2000; i++) {
      const start = createGame({ dealer: (i % 3) as 0 | 1 | 2, rules, seed: i });
      const end = playOut(start, rng);
      const r = end.result!;
      if (r.kind === 'normal') {
        if (r.declaration.type.kind !== 'null') {
          expect(end.tricks).toHaveLength(10);
          const opp = sumPoints(
            end.tricks.filter((t) => t.winner !== r.declarer).flatMap((t) => t.cards),
          );
          expect(r.declarerPoints + opp).toBe(120);
        }
      } else if (r.kind === 'ramsch') {
        expect(r.points.reduce((a, b) => a + b)).toBe(120);
        expect(r.tricks.reduce((a, b) => a + b)).toBe(10);
      }
    }
  });
});
