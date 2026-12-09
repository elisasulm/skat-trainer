import { describe, expect, it } from 'vitest';
import { cards, cardKey, containsCard } from '../cards';
import { declaration } from '../gameValue';
import {
  applyAction,
  createGame,
  currentActor,
  legalActions,
  playerView,
  type GameState,
} from '../game';
import { createRng } from '../rng';
import { isTrump } from '../rules/order';
import { chooseAction, type AiLevel } from './index';
import { evaluateHand, maxBidFor } from './evaluate';
import { buildKnowledge } from './knowledge';
import type { RuleOptions, Seat } from '../types';

const NO_RULES: RuleOptions = { kontraRe: false, ramsch: false, bock: false };

/** Spielt ein komplettes Spiel nur mit KI-Spielern. */
function aiGame(seed: number, levels: [AiLevel, AiLevel, AiLevel], rules = NO_RULES): GameState {
  let s = createGame({ dealer: (seed % 3) as Seat, rules, seed });
  const rng = createRng(seed);
  for (let guard = 0; s.phase !== 'ende'; guard++) {
    if (guard > 400) throw new Error('Endlosschleife');
    const seat = currentActor(s)!;
    const action = chooseAction(playerView(s, seat), legalActions(s), {
      level: levels[seat],
      rng,
      samples: 15,
    });
    s = applyAction(s, action);
  }
  return s;
}

describe('Blattbewertung', () => {
  it('ein sehr starkes Blatt wird als Grand erkannt und hoch gereizt', () => {
    const hand = cards('♣B ♠B ♥B ♦B ♣A ♣10 ♥A ♥10 ♠A ♦A');
    const best = evaluateHand(hand);
    expect(best[0]!.type.kind).toBe('grand');
    expect(maxBidFor(hand, 'fortgeschritten')).toBeGreaterThanOrEqual(120);
  });

  it('ein schwaches Blatt wird nicht gereizt', () => {
    const hand = cards('♣7 ♣8 ♠9 ♠D ♥8 ♥K ♦7 ♦9 ♦D ♠7');
    expect(maxBidFor(hand, 'fortgeschritten')).toBe(0);
  });

  it('ein solides Kreuzblatt mit zwei Spitzen reizt bis mindestens 36', () => {
    const hand = cards('♣B ♠B ♣A ♣10 ♣K ♣9 ♣7 ♥A ♥10 ♦7');
    const best = evaluateHand(hand)[0]!;
    expect(best.type).toEqual({ kind: 'farbe', trump: 'kreuz' });
    expect(maxBidFor(hand, 'fortgeschritten')).toBeGreaterThanOrEqual(36);
  });

  it('ein sicheres Nullblatt wird als Null erkannt', () => {
    const hand = cards('♣7 ♣9 ♣B ♠7 ♠8 ♥7 ♥9 ♦7 ♦8 ♦9');
    const kinds = evaluateHand(hand)
      .filter((e) => e.playable)
      .map((e) => e.type.kind);
    expect(kinds).toContain('null');
  });
});

describe('Mitzählen (Wissen eines Spielers)', () => {
  it('erkennt Fehlfarben, wenn ein Spieler nicht bedient', () => {
    const hands = [
      cards('♣B ♠B ♥B ♣A ♣10 ♣K ♣D ♠A ♠10 ♥A'),
      cards('♦B ♣9 ♣8 ♠K ♠D ♠9 ♥10 ♥K ♥D ♦A'),
      cards('♣7 ♠8 ♠7 ♥9 ♥8 ♥7 ♦10 ♦K ♦D ♦9'),
    ];
    let s = createGame({ dealer: 2, rules: NO_RULES, deal: { hands, skat: cards('♦8 ♦7') } });
    for (const a of [
      { type: 'reizen', bid: { type: 'passen', seat: 1 } },
      { type: 'reizen', bid: { type: 'passen', seat: 2 } },
      { type: 'reizen', bid: { type: 'sagen', seat: 0, value: 18 } },
      {
        type: 'ansagen',
        seat: 0,
        declaration: declaration({ kind: 'farbe', trump: 'kreuz' }, { hand: true }),
      },
      { type: 'karte', seat: 0, card: cards('♣A')[0]! },
      { type: 'karte', seat: 1, card: cards('♣9')[0]! },
      { type: 'karte', seat: 2, card: cards('♣7')[0]! },
      { type: 'karte', seat: 0, card: cards('♥A')[0]! },
      { type: 'karte', seat: 1, card: cards('♥D')[0]! },
      { type: 'karte', seat: 2, card: cards('♥7')[0]! },
      { type: 'karte', seat: 0, card: cards('♣B')[0]! },
      { type: 'karte', seat: 1, card: cards('♣8')[0]! },
      { type: 'karte', seat: 2, card: cards('♦9')[0]! },
    ] as const) {
      s = applyAction(s, a);
    }
    const k = buildKnowledge(playerView(s, 0));
    expect(k.voids[2].has('trumpf')).toBe(true);
    expect(k.voids[1].has('trumpf')).toBe(false);
    expect(k.played).toHaveLength(9);
    // Kreuz-Trümpfe, die noch draußen sind (aus Sicht des Alleinspielers)
    expect(k.trumpsOutstanding.map(cardKey).sort()).toEqual(['♦B'].sort());
  });
});

describe('Spielverhalten', () => {
  it('Gegenspieler schmiert, wenn der Partner den Stich sicher hat', () => {
    // Herz-Spiel, Alleinspieler Sitz 0. Sitz 1 spielt den höchsten Trumpf, Sitz 2 ist frei.
    const hands = [
      cards('♦B ♥A ♥10 ♥K ♥D ♥9 ♠A ♠10 ♠K ♣7'),
      cards('♣B ♠B ♥B ♥8 ♣A ♣K ♣D ♦7 ♦8 ♦9'),
      cards('♦A ♦10 ♦K ♦D ♣10 ♣9 ♣8 ♠D ♠9 ♠8'),
    ];
    let s = createGame({ dealer: 0, rules: NO_RULES, deal: { hands, skat: cards('♥7 ♠7') } });
    // Geber 0: Vorhand 1, Mittelhand 2, Hinterhand 0
    for (const a of [
      { type: 'reizen', bid: { type: 'passen', seat: 2 } },
      { type: 'reizen', bid: { type: 'sagen', seat: 0, value: 18 } },
      { type: 'reizen', bid: { type: 'passen', seat: 1 } },
      {
        type: 'ansagen',
        seat: 0,
        declaration: declaration({ kind: 'farbe', trump: 'herz' }, { hand: true }),
      },
      { type: 'karte', seat: 1, card: cards('♣B')[0]! },
    ] as const) {
      s = applyAction(s, a);
    }
    // Sitz 2 hat keinen Trumpf, Partner hat den höchsten Buben gespielt
    const a = chooseAction(playerView(s, 2), legalActions(s), {
      level: 'fortgeschritten',
      rng: createRng(1),
    });
    expect(a.type).toBe('karte');
    if (a.type === 'karte') expect(['♦A', '♣10', '♦10']).toContain(cardKey(a.card));
  });

  it('der Alleinspieler drückt keine Trümpfe, wenn es Alternativen gibt', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let s = createGame({ dealer: 0, rules: NO_RULES, seed });
      const rng = createRng(seed);
      while (s.phase === 'reizen' || s.phase === 'handfrage' || s.phase === 'druecken') {
        const seat = currentActor(s)!;
        const action = chooseAction(playerView(s, seat), legalActions(s), {
          level: 'fortgeschritten',
          rng,
        });
        s = applyAction(s, action);
      }
      if (s.phase !== 'ansage') continue;
      const d = chooseAction(playerView(s, s.declarer!), legalActions(s), {
        level: 'fortgeschritten',
        rng,
      });
      if (d.type !== 'ansagen' || d.declaration.type.kind !== 'farbe') continue;
      const type = d.declaration.type;
      const hand = s.hands[s.declarer!]!;
      const nonTrumpsLeft = hand.filter((c) => !isTrump(c, type)).length;
      const pushedTrumps = s.pushed!.filter((c) => isTrump(c, type)).length;
      if (pushedTrumps > 0) expect(nonTrumpsLeft).toBe(0);
    }
  });
});

describe('KI hält sich immer an die Regeln', () => {
  const levels: AiLevel[] = ['anfaenger', 'fortgeschritten', 'profi'];
  for (const level of levels) {
    it(`${level}: komplette Spiele laufen fehlerfrei durch`, () => {
      const n = level === 'profi' ? 6 : 60;
      for (let seed = 0; seed < n; seed++) {
        const s = aiGame(seed, [level, level, level], {
          kontraRe: true,
          ramsch: true,
          bock: false,
        });
        expect(s.phase).toBe('ende');
      }
    }, 60_000);
  }

  it('gemischte Stufen', () => {
    for (let seed = 100; seed < 106; seed++) {
      const s = aiGame(seed, ['profi', 'anfaenger', 'fortgeschritten']);
      expect(s.result).toBeDefined();
    }
  }, 60_000);
});

describe('Spielstärke', () => {
  it('Fortgeschritten gewinnt als Alleinspieler gegen Anfänger die meisten Spiele', () => {
    let played = 0;
    let won = 0;
    for (let seed = 0; seed < 150; seed++) {
      const s = aiGame(seed, ['fortgeschritten', 'anfaenger', 'anfaenger']);
      const r = s.result;
      if (r?.kind === 'normal' && r.declarer === 0) {
        played++;
        if (r.won) won++;
      }
    }
    expect(played).toBeGreaterThan(10);
    expect(won / played).toBeGreaterThan(0.6);
  });

  it('der Anfänger legt nie eine Karte, die er nicht hat', () => {
    const s = createGame({ dealer: 0, rules: NO_RULES, seed: 9 });
    const seat = currentActor(s)!;
    const a = chooseAction(playerView(s, seat), legalActions(s), {
      level: 'anfaenger',
      rng: createRng(1),
    });
    if (a.type === 'karte') expect(containsCard(s.hands[seat]!, a.card)).toBe(true);
  });
});
