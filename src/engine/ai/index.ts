/**
 * Einstiegspunkt der KI: wählt für jede Phase eine regelkonforme Aktion.
 *
 * Stufen:
 * - Anfänger: vorsichtiges Reizen, einfache Kartenwahl mit gelegentlichen Fehlern.
 * - Fortgeschritten: Faustregeln, Mitzählen, Schmieren, Fehlfarben merken.
 * - Profi: wie Fortgeschritten, aber Kartenwahl per Monte-Carlo-Simulation.
 */
import { sameCard } from '../cards';
import { whoseTurn } from '../bidding';
import { baseValue, declaration as makeDeclaration } from '../gameValue';
import { gameTypeOf, type GameAction, type PlayerView } from '../game';
import type { Rng } from '../rng';
import { isTrump } from '../rules/order';
import type { Card, Declaration, GameType } from '../types';
import {
  chooseDiscard,
  evaluateHand,
  maxBidFor,
  NEUTRAL_STYLE,
  scoreAfterDiscard,
  selectionScore,
  valueWith12,
  type AiLevel,
  type AiStyle,
} from './evaluate';
import { buildKnowledge } from './knowledge';
import { choosePlayAdvanced, choosePlayBeginner } from './play';
import { choosePlayMonteCarlo } from './pro/montecarlo';

export type { AiLevel, AiStyle } from './evaluate';

export interface AiOptions {
  level: AiLevel;
  rng: Rng;
  style?: AiStyle;
  /** Anzahl Simulationen der Profi-KI (Standard 40). */
  samples?: number;
  timeBudgetMs?: number;
}

const sameType = (a: GameType, b: GameType) =>
  a.kind === b.kind && (a.kind !== 'farbe' || (b.kind === 'farbe' && a.trump === b.trump));

const sameDecl = (a: Declaration, b: Declaration) =>
  sameType(a.type, b.type) &&
  a.hand === b.hand &&
  a.ouvert === b.ouvert &&
  a.schneiderAngesagt === b.schneiderAngesagt &&
  a.schwarzAngesagt === b.schwarzAngesagt;

export function chooseAction(
  view: PlayerView,
  legal: readonly GameAction[],
  opts: AiOptions,
): GameAction {
  if (legal.length === 0) throw new Error('Keine Aktion möglich');
  if (legal.length === 1) return legal[0]!;
  const style = opts.style ?? NEUTRAL_STYLE;
  switch (view.phase) {
    case 'reizen':
      return chooseBid(view, legal, opts.level, style);
    case 'handfrage':
      return chooseHandOrSkat(view, legal, opts.level);
    case 'druecken':
      return chooseDiscardAction(view, legal);
    case 'ansage':
      return chooseDeclaration(view, legal);
    case 'kontra':
      return chooseKontra(view, legal, opts.level);
    case 'spiel':
      return { type: 'karte', seat: view.seat, card: chooseCard(view, legal, opts) };
    default:
      return legal[0]!;
  }
}

function chooseBid(
  view: PlayerView,
  legal: readonly GameAction[],
  level: AiLevel,
  style: AiStyle,
): GameAction {
  const turn = whoseTurn(view.bidding)!;
  const max = maxBidFor(view.hand, level, style);
  const pass = legal.find((a) => a.type === 'reizen' && a.bid.type === 'passen')!;
  if (turn.role === 'hoeren') {
    return turn.value <= max
      ? legal.find((a) => a.type === 'reizen' && a.bid.type === 'hoeren')!
      : pass;
  }
  const say = legal.find((a) => a.type === 'reizen' && a.bid.type === 'sagen');
  return say && say.type === 'reizen' && say.bid.type === 'sagen' && say.bid.value <= max
    ? say
    : pass;
}

function chooseHandOrSkat(
  view: PlayerView,
  legal: readonly GameAction[],
  level: AiLevel,
): GameAction {
  const take = legal.find((a) => a.type === 'skatAufnehmen')!;
  const bid = view.bid ?? 18;
  const best = evaluateHand(view.hand)[0]!;
  const handMargin = level === 'anfaenger' ? 4 : 2.5;
  // Sicheres Null Hand
  if (best.type.kind === 'null' && best.strength >= 10 && bid <= 35) {
    const d = legal.find(
      (a) => a.type === 'ansagen' && a.declaration.type.kind === 'null' && !a.declaration.ouvert,
    );
    if (d) return d;
  }
  if (best.type.kind !== 'null' && best.strength >= best.threshold + handMargin) {
    const want = makeDeclaration(best.type, { hand: true });
    const value = best.value + baseValue(best.type); // Hand ist eine Stufe mehr
    const d = legal.find((a) => a.type === 'ansagen' && sameDecl(a.declaration, want));
    if (d && value >= bid) return d;
  }
  return take;
}

function chooseDiscardAction(view: PlayerView, legal: readonly GameAction[]): GameAction {
  const choice = chooseDiscard(view.hand, view.bid ?? 18);
  const found = legal.find(
    (a) =>
      a.type === 'druecken' && a.cards.every((c) => choice.discard.some((d) => sameCard(c, d))),
  );
  return found ?? legal[0]!;
}

function chooseDeclaration(view: PlayerView, legal: readonly GameAction[]): GameAction {
  const pushed = view.pushed ?? [];
  const bid = view.bid ?? 18;
  // Passen die gedrückten Karten zum Plan aus chooseDiscard, bleibt es bei der geplanten Spielart.
  const plan = chooseDiscard([...view.hand, ...pushed], bid);
  if (pushed.length === 2 && plan.discard.every((d) => pushed.some((p) => sameCard(p, d)))) {
    const planned = legal.find(
      (a) =>
        a.type === 'ansagen' &&
        sameType(a.declaration.type, plan.type) &&
        !a.declaration.ouvert &&
        !a.declaration.schneiderAngesagt,
    );
    if (planned) return planned;
  }
  let best: { a: GameAction; score: number } | undefined;
  for (const a of legal) {
    if (a.type !== 'ansagen') continue;
    const d = a.declaration;
    // Die KI sagt (noch) keine Zusatzstufen an und spielt Null nicht ouvert.
    if (d.ouvert || d.schneiderAngesagt) continue;
    const twelve = [...view.hand, ...pushed];
    const value = valueWith12(d.type, twelve);
    const score =
      selectionScore(scoreAfterDiscard(view.hand, pushed, d.type), value) - (value < bid ? 50 : 0);
    if (!best || score > best.score) best = { a, score };
  }
  return best?.a ?? legal[0]!;
}

function chooseKontra(view: PlayerView, legal: readonly GameAction[], level: AiLevel): GameAction {
  const no = legal.find((a) => a.type === 'kontra' && !a.sagt)!;
  const yes = legal.find((a) => a.type === 'kontra' && a.sagt)!;
  if (level === 'anfaenger') return no;
  const type = view.declaration!.type;
  if (type.kind === 'null') return no;
  if (view.seat === view.declarer) {
    // Re nur mit sehr starkem Blatt
    const e = evaluateHand(view.hand, [...view.hand, ...(view.pushed ?? [])]).find((x) =>
      sameType(x.type, type),
    );
    return e && e.strength >= e.threshold + 3 ? yes : no;
  }
  // Kontra: viele hohe Trümpfe und Asse gegen den Alleinspieler
  const trumps = view.hand.filter((c) => isTrump(c, type));
  const highJacks = view.hand.filter(
    (c) => c.rank === 'B' && (c.suit === 'kreuz' || c.suit === 'pik'),
  ).length;
  const aces = view.hand.filter((c) => c.rank === 'A' && !isTrump(c, type)).length;
  return trumps.length >= 4 && highJacks >= 1 && aces >= 2 ? yes : no;
}

function chooseCard(view: PlayerView, legal: readonly GameAction[], opts: AiOptions): Card {
  const cards = legal.map((a) => (a as { card: Card }).card);
  const type = gameTypeOf(view)!;
  const ctx = { view, k: buildKnowledge(view), type, legal: cards, rng: opts.rng };
  if (opts.level === 'anfaenger') return choosePlayBeginner(ctx);
  const rule = choosePlayAdvanced(ctx);
  if (opts.level === 'fortgeschritten') return rule;
  return choosePlayMonteCarlo(
    view,
    cards,
    opts.rng,
    { samples: opts.samples ?? 40, timeBudgetMs: opts.timeBudgetMs },
    rule,
  );
}
