/**
 * Profi-KI: Monte-Carlo-Simulation über mögliche Kartenverteilungen.
 *
 * Für jede erlaubte Karte werden viele zufällige, zum Wissensstand passende
 * Verteilungen gezogen und das Spiel mit der regelbasierten Politik (bei voller
 * Information) zu Ende gespielt. Gewählt wird die Karte mit dem besten Durchschnitt.
 * Das Verfahren heißt "Perfect Information Monte Carlo" und ist bei Kartenspielen
 * wie Skat ein bewährter Ansatz.
 */
import { sameCard, sumPoints } from '../../cards';
import {
  applyAction,
  currentActor,
  gameTypeOf,
  legalActions,
  playerView,
  trickPoints,
  type GameState,
  type PlayerView,
} from '../../game';
import type { Rng } from '../../rng';
import type { Card, GameType, Seat } from '../../types';
import { buildKnowledge } from '../knowledge';
import { choosePlayAdvanced } from '../play';
import { sampleDeal } from './sample';

export interface MonteCarloOptions {
  /** Anzahl simulierter Verteilungen pro Entscheidung. */
  samples: number;
  /** Optionales Zeitlimit in Millisekunden. */
  timeBudgetMs?: number;
}

export interface CardScore {
  card: Card;
  /** Durchschnittlicher Nutzen aus Sicht des Spielers (höher = besser). */
  score: number;
  samples: number;
}

/**
 * Bewertet alle erlaubten Karten. Wird auch für Hinweise und die Nachbesprechung genutzt.
 */
export function scoreCards(
  view: PlayerView,
  legal: readonly Card[],
  rng: Rng,
  opts: MonteCarloOptions,
): CardScore[] {
  const type = gameTypeOf(view)!;
  const k = buildKnowledge(view);
  const totals = legal.map(() => 0);
  const start = Date.now();
  let done = 0;
  for (let i = 0; i < opts.samples; i++) {
    if (opts.timeBudgetMs && i > 4 && Date.now() - start > opts.timeBudgetMs) break;
    const deal = sampleDeal(view, k, type, rng);
    const base = stateFromSample(view, deal.hands, deal.skat);
    legal.forEach((card, idx) => {
      const after = applyAction(base, { type: 'karte', seat: view.seat, card });
      const end = rollout(after, rng);
      totals[idx]! += utility(end, view.seat, type);
    });
    done++;
  }
  return legal.map((card, i) => ({ card, score: done ? totals[i]! / done : 0, samples: done }));
}

export function choosePlayMonteCarlo(
  view: PlayerView,
  legal: readonly Card[],
  rng: Rng,
  opts: MonteCarloOptions,
  fallback: Card,
): Card {
  if (legal.length === 1) return legal[0]!;
  const scores = scoreCards(view, legal, rng, opts);
  // Kleiner Bonus für die Regel-Empfehlung, damit Gleichstände sinnvoll entschieden werden
  let best = scores[0]!;
  for (const s of scores) {
    const bonus = sameCard(s.card, fallback) ? 0.5 : 0;
    const bestBonus = sameCard(best.card, fallback) ? 0.5 : 0;
    if (s.score + bonus > best.score + bestBonus) best = s;
  }
  return best.card;
}

/** Baut einen vollständigen Spielzustand aus der Sicht plus gezogener Verteilung. */
function stateFromSample(view: PlayerView, hands: Card[][], skat: Card[]): GameState {
  return {
    seed: 0,
    dealer: view.dealer,
    rules: { kontraRe: false, ramsch: false, bock: false },
    phase: 'spiel',
    hands,
    initialHands: hands,
    skat,
    bidding: view.bidding,
    declarer: view.declarer,
    bid: view.bid,
    skatTaken: true,
    pushed: view.ramsch ? undefined : skat,
    declaration: view.declaration,
    kontra: view.kontra,
    kontraQueue: [],
    ramsch: view.ramsch,
    tricks: view.tricks,
    currentTrick: view.currentTrick,
  };
}

/** Spielt mit der Regel-Politik bei voller Information zu Ende. */
function rollout(s: GameState, rng: Rng): GameState {
  let state = s;
  while (state.phase === 'spiel') {
    const seat = currentActor(state)!;
    const legal = legalActions(state).map((a) => (a as { card: Card }).card);
    const v = playerView(state, seat);
    const card = choosePlayAdvanced({
      view: v,
      k: buildKnowledge(v),
      type: gameTypeOf(state)!,
      legal,
      rng,
      hands: state.hands,
    });
    state = applyAction(state, { type: 'karte', seat, card });
  }
  return state;
}

/** Nutzen eines Spielendes aus Sicht von `seat`. */
function utility(end: GameState, seat: Seat, type: GameType): number {
  const points = trickPoints(end.tricks);
  if (end.ramsch) {
    const r = end.result;
    const own = r?.kind === 'ramsch' ? r.points[seat] : points[seat];
    return -own;
  }
  const declarer = end.declarer!;
  const sign = seat === declarer ? 1 : -1;
  if (type.kind === 'null') {
    const lost = end.tricks.some((t) => t.winner === declarer);
    return sign * (lost ? -100 : 100);
  }
  const dp = points[declarer] + sumPoints(end.pushed ?? []);
  let u = dp;
  if (dp >= 61) u += 40;
  if (dp >= 91) u += 15;
  if (dp <= 30) u -= 15;
  return sign * u;
}
