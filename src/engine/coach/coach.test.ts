import { describe, expect, it } from 'vitest';
import { cards, cardKey } from '../cards';
import { declaration } from '../gameValue';
import {
  applyAction,
  createGame,
  legalActions,
  playerView,
  type GameAction,
  type GameState,
} from '../game';
import type { RuleOptions } from '../types';
import { FRENCH_NAMING } from './naming';
import { buildLog, commentAction, GLOSSARY, judgeCard, tipFor, trickSummary } from './index';

const RULES: RuleOptions = { kontraRe: false, ramsch: false, bock: false };
const NAMES: [string, string, string] = ['Du', 'Jo', 'Hilde'];

function play(s: GameState, actions: readonly GameAction[]): GameState {
  return actions.reduce(applyAction, s);
}

/** Herz-Spiel: Sitz 1 (Jo) ist Alleinspieler. Du (Sitz 0) und Hilde (Sitz 2) spielen zusammen. */
function schmierSituation(): GameState {
  const hands = [
    cards('♦A ♦10 ♦K ♦D ♣10 ♣9 ♣8 ♠D ♠9 ♠8'),
    cards('♦B ♥A ♥10 ♥K ♥D ♥9 ♠A ♠10 ♠K ♣7'),
    cards('♣B ♠B ♥B ♥8 ♣A ♣K ♣D ♦7 ♦8 ♦9'),
  ];
  // Geber 1: Vorhand 2 (Hilde), Mittelhand 0 (du), Hinterhand 1 (Jo)
  let s = createGame({ dealer: 1, rules: RULES, deal: { hands, skat: cards('♥7 ♠7') } });
  s = play(s, [
    { type: 'reizen', bid: { type: 'passen', seat: 0 } },
    { type: 'reizen', bid: { type: 'sagen', seat: 1, value: 18 } },
    { type: 'reizen', bid: { type: 'passen', seat: 2 } },
    {
      type: 'ansagen',
      seat: 1,
      declaration: declaration({ kind: 'farbe', trump: 'herz' }, { hand: true }),
    },
    { type: 'karte', seat: 2, card: cards('♣B')[0]! },
  ]);
  return s;
}

describe('Tipps beim Kartenspielen', () => {
  it('empfiehlt zu schmieren und erklärt, warum', () => {
    const s = schmierSituation();
    const tip = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!;
    expect(tip.action?.type).toBe('karte');
    expect(['♦A', '♣10', '♦10']).toContain(cardKey(tip.cards![0]!));
    const text = [tip.headline, ...tip.why].join(' ');
    expect(text).toMatch(/Hilde/);
    expect(text).toMatch(/Schmieren/);
    expect(tip.terms).toContain('Schmieren');
  });

  it('erklärt die Bedienpflicht, wenn nur eine Karte erlaubt ist', () => {
    const hands = [
      cards('♣B ♠A ♥A ♥10 ♥K ♥D ♥9 ♥8 ♥7 ♦7'),
      cards('♦B ♣A ♣10 ♣K ♣D ♣9 ♣8 ♣7 ♠10 ♠K'),
      cards('♠B ♥B ♦A ♦10 ♦K ♦D ♦9 ♦8 ♠D ♠9'),
    ];
    let s = createGame({ dealer: 2, rules: RULES, deal: { hands, skat: cards('♠8 ♠7') } });
    s = play(s, [
      { type: 'reizen', bid: { type: 'passen', seat: 1 } },
      { type: 'reizen', bid: { type: 'passen', seat: 2 } },
      { type: 'reizen', bid: { type: 'sagen', seat: 0, value: 18 } },
      { type: 'ansagen', seat: 0, declaration: declaration({ kind: 'grand' }, { hand: true }) },
      { type: 'karte', seat: 0, card: cards('♦7')[0]! },
      { type: 'karte', seat: 1, card: cards('♣7')[0]! },
      { type: 'karte', seat: 2, card: cards('♦A')[0]! },
      // Hilde (Sitz 2) hat gestochen und spielt ♠9 aus; du hast nur noch ♠A in Pik
      { type: 'karte', seat: 2, card: cards('♠9')[0]! },
    ]);
    const tip = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!;
    expect(cardKey(tip.cards![0]!)).toBe('♠A');
    expect(tip.why.join(' ')).toMatch(/bedienen/);
  });
});

describe('Rückmeldung zu deinem Zug', () => {
  it('lobt den empfohlenen Zug', () => {
    const s = schmierSituation();
    const tip = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!;
    const j = judgeCard(s, 0, tip.cards![0]!, NAMES, FRENCH_NAMING);
    expect(j.verdict).toBe('gut');
  });

  it('erkennt einen schwachen Zug und nennt eine bessere Karte', () => {
    const s = schmierSituation();
    // ♣8 statt einer Karte mit vielen Augen: verschenkt Augen
    const j = judgeCard(s, 0, cards('♣8')[0]!, NAMES, FRENCH_NAMING);
    expect(j.verdict).toBe('schwach');
    expect(j.better).toBeDefined();
    expect(j.text).toMatch(/Besser/);
  });
});

describe('Tipps beim Reizen', () => {
  it('rät bei einem schwachen Blatt zum Passen und erklärt die Rolle als Gegenspieler', () => {
    const hands = [
      cards('♣7 ♣8 ♠9 ♠D ♥8 ♥K ♦7 ♦9 ♦D ♠7'),
      cards('♣B ♠B ♥B ♦B ♣A ♣10 ♥A ♥10 ♠A ♦A'),
      cards('♣K ♣D ♣9 ♠A ♠10 ♠K ♠8 ♥9 ♥7 ♦8'),
    ];
    // Geber 1 → Mittelhand ist Sitz 0: du sagst zuerst
    const s = createGame({ dealer: 1, rules: RULES, deal: { hands, skat: cards('♥A ♦10') } });
    const tip = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!;
    expect(tip.action).toEqual({ type: 'reizen', bid: { type: 'passen', seat: 0 } });
    expect(tip.why.join(' ')).toMatch(/Gegenspieler/);
  });

  it('rät bei einem guten Blatt zum Reizen und nennt den Spielwert', () => {
    const hands = [
      cards('♣B ♠B ♣A ♣10 ♣K ♣9 ♣7 ♥A ♥10 ♦7'),
      cards('♣8 ♠9 ♠D ♥8 ♥K ♦9 ♦D ♠7 ♦B ♥B'),
      cards('♣D ♠A ♠10 ♠K ♠8 ♥9 ♥7 ♦8 ♦A ♦10'),
    ];
    const s = createGame({ dealer: 1, rules: RULES, deal: { hands, skat: cards('♥D ♦K') } });
    const tip = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!;
    expect(tip.action).toEqual({ type: 'reizen', bid: { type: 'sagen', seat: 0, value: 18 } });
    const text = tip.why.join(' ');
    expect(text).toMatch(/Kreuz/);
    expect(text).toMatch(/36/);
  });
});

describe('Tipps zu Skat, Drücken und Ansage', () => {
  function asDeclarer(): GameState {
    const hands = [
      cards('♣B ♠B ♣A ♣10 ♣K ♣9 ♣7 ♥A ♠10 ♦7'),
      cards('♣8 ♠9 ♠D ♥8 ♥K ♦9 ♦D ♠7 ♦B ♥B'),
      cards('♣D ♠A ♠K ♠8 ♥9 ♥7 ♦8 ♦A ♦10 ♥10'),
    ];
    let s = createGame({ dealer: 2, rules: RULES, deal: { hands, skat: cards('♥D ♦K') } });
    s = play(s, [
      { type: 'reizen', bid: { type: 'passen', seat: 1 } },
      { type: 'reizen', bid: { type: 'passen', seat: 2 } },
      { type: 'reizen', bid: { type: 'sagen', seat: 0, value: 18 } },
    ]);
    return s;
  }

  it('rät zum Skataufnehmen und begründet es', () => {
    const s = asDeclarer();
    const tip = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!;
    expect(tip.action?.type).toBe('skatAufnehmen');
    expect(tip.why.join(' ')).toMatch(/Skat/);
  });

  it('schlägt zwei Karten zum Drücken vor, ohne Trümpfe', () => {
    let s = asDeclarer();
    s = applyAction(s, { type: 'skatAufnehmen', seat: 0 });
    const tip = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!;
    expect(tip.action?.type).toBe('druecken');
    expect(tip.cards).toHaveLength(2);
    expect(tip.cards!.some((c) => c.rank === 'B' || c.suit === 'kreuz')).toBe(false);
    expect(tip.why.length).toBeGreaterThan(0);
  });

  it('empfiehlt eine Ansage und erklärt, was dann Trumpf ist', () => {
    let s = asDeclarer();
    s = applyAction(s, { type: 'skatAufnehmen', seat: 0 });
    const discard = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!.action!;
    s = applyAction(s, discard);
    const tip = tipFor(playerView(s, 0), legalActions(s), NAMES, FRENCH_NAMING)!;
    expect(tip.action?.type).toBe('ansagen');
    expect(tip.headline).toMatch(/Kreuz/);
    expect(tip.why.join(' ')).toMatch(/Trumpf/);
  });
});

describe('Kommentare zu den Mitspielern', () => {
  it('erklärt Reizgebote in einfachen Worten', () => {
    const s = createGame({ dealer: 0, rules: RULES, seed: 3 });
    const text = commentAction(
      s,
      { type: 'reizen', bid: { type: 'sagen', seat: 2, value: 18 } },
      NAMES,
      FRENCH_NAMING,
    );
    expect(text).toMatch(/Hilde sagt 18/);
  });

  it('erklärt nach einer Ansage, was Trumpf ist', () => {
    const before = schmierSituation();
    const text = commentAction(
      { ...before, phase: 'handfrage', declaration: undefined },
      {
        type: 'ansagen',
        seat: 1,
        declaration: declaration({ kind: 'farbe', trump: 'herz' }, { hand: true }),
      },
      NAMES,
      FRENCH_NAMING,
    );
    expect(text).toMatch(/Jo spielt Herz Hand/);
    expect(text).toMatch(/Trumpf/);
  });

  it('kommentiert Kartenzüge mit Namen', () => {
    const s = schmierSituation();
    const after = applyAction(s, { type: 'karte', seat: 0, card: cards('♦A')[0]! });
    const text = commentAction(
      after,
      { type: 'karte', seat: 1, card: cards('♥9')[0]! },
      NAMES,
      FRENCH_NAMING,
    );
    expect(text).toMatch(/^Jo/);
  });

  it('fasst einen Stich zusammen', () => {
    const t = { leader: 0 as const, cards: cards('♠A ♠10 ♠K'), winner: 0 as const };
    expect(trickSummary(t, NAMES)).toBe('Du bekommst den Stich: 25 Augen.');
  });
});

describe('Verlauf im Lernmodus', () => {
  const hands = [
    cards('♣B ♠B ♣A ♣10 ♣K ♣9 ♣7 ♥A ♥10 ♦7'),
    cards('♣8 ♠9 ♠D ♥8 ♥K ♦9 ♦D ♠7 ♦B ♥B'),
    cards('♣D ♠A ♠10 ♠K ♠8 ♥9 ♥7 ♦8 ♦A ♦10'),
  ];
  const start = { dealer: 1 as const, rules: RULES, deal: { hands, skat: cards('♥D ♦K') } };
  // Geber 1: du bist Mittelhand und passt trotz starkem Blatt (gegen den Tipp).
  const actions: GameAction[] = [
    { type: 'reizen', bid: { type: 'passen', seat: 0 } },
    { type: 'reizen', bid: { type: 'sagen', seat: 1, value: 18 } },
    { type: 'reizen', bid: { type: 'hoeren', seat: 2 } },
  ];

  it('kommentiert Mitspieler und meldet Abweichungen vom Tipp', () => {
    const log = buildLog(start, actions, NAMES, FRENCH_NAMING, 'alles');
    expect(log[0]).toMatchObject({ kind: 'phase' });
    const own = log.find((e) => e.kind === 'eigene')!;
    expect(own).toMatchObject({ kind: 'eigene', followedTip: false });
    expect(own.kind === 'eigene' && own.text).toMatch(/^Du passt\. Der Tipp war: Sag 18/);
    expect(log.filter((e) => e.kind === 'kommentar')).toHaveLength(2);
  });

  it('zeigt im Modus „nur Tipps“ keine Kommentare und im Modus „aus“ gar nichts', () => {
    expect(buildLog(start, actions, NAMES, FRENCH_NAMING, 'tipps').map((e) => e.kind)).toEqual([
      'eigene',
    ]);
    expect(buildLog(start, actions, NAMES, FRENCH_NAMING, 'aus')).toEqual([]);
  });

  it('erklärt alle Begriffe, auf die Tipps verweisen', () => {
    const terms = [
      'Schmieren',
      'Bedienen',
      'Trumpf',
      'Trumpf ziehen',
      'Abziehen',
      'Kurzer Weg, lange Farbe',
      'Null',
      'Ramsch',
      'Reizen',
      'Überreizen',
      'Gegenspieler',
      'Skat',
      'Hand',
      'Drücken',
      'Spielwert',
      'Kontra',
    ];
    for (const t of terms) expect(GLOSSARY[t], t).toBeDefined();
  });
});
