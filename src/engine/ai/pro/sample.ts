/**
 * Zieht eine zufällige Kartenverteilung, die zu allem passt, was ein Spieler weiß:
 * eigene Hand, gespielte Karten, offene Hände, gedrückte Karten und erkannte Fehlfarben.
 */
import { containsCard } from '../../cards';
import type { PlayerView } from '../../game';
import { effectiveSuit } from '../../rules/order';
import { shuffle, type Rng } from '../../rng';
import type { Card, GameType, Seat } from '../../types';
import type { Knowledge } from '../knowledge';

export interface SampledDeal {
  hands: Card[][];
  /** Skat bzw. gedrückte Karten. */
  skat: Card[];
}

/** Wie viele Karten hält ein Sitz noch? */
export function handSize(view: PlayerView, seat: Seat): number {
  let played = view.tricks.length;
  const t = view.currentTrick;
  t.cards.forEach((_, i) => {
    if ((t.leader + i) % 3 === seat) played++;
  });
  return 10 - played;
}

export function sampleDeal(view: PlayerView, k: Knowledge, type: GameType, rng: Rng): SampledDeal {
  const seats = ([0, 1, 2] as Seat[]).filter((s) => s !== view.seat);
  const hands: Card[][] = [[], [], []];
  hands[view.seat] = [...view.hand];

  // Bekannte offene Hände übernehmen
  const needs: Record<number, number> = {};
  for (const s of seats) {
    const open = k.knownHands[s];
    if (open) hands[s] = [...open];
    needs[s] = open ? 0 : handSize(view, s);
  }
  const skatKnown = view.pushed;
  const skatNeed = skatKnown ? 0 : 2;

  const unknown = k.unknown.filter(
    (c) => !seats.some((s) => k.knownHands[s] && containsCard(k.knownHands[s]!, c)),
  );

  for (let attempt = 0; attempt < 40; attempt++) {
    const result = tryAssign(unknown, seats, needs, skatNeed, k, type, rng, attempt < 30);
    if (result) {
      for (const s of seats) if (!k.knownHands[s]) hands[s] = result.hands[s]!;
      return { hands, skat: skatKnown ? [...skatKnown] : result.skat };
    }
  }
  throw new Error('Keine passende Kartenverteilung gefunden');
}

function tryAssign(
  unknown: readonly Card[],
  seats: readonly Seat[],
  needs: Record<number, number>,
  skatNeed: number,
  k: Knowledge,
  type: GameType,
  rng: Rng,
  respectVoids: boolean,
): { hands: Card[][]; skat: Card[] } | null {
  const hands: Card[][] = [[], [], []];
  const skat: Card[] = [];
  const left: Record<number, number> = { ...needs };
  let skatLeft = skatNeed;
  // Karten mit den wenigsten möglichen Besitzern zuerst verteilen
  const options = (c: Card) => {
    const suit = effectiveSuit(c, type);
    const holders: (Seat | 'skat')[] = seats.filter(
      (s) => left[s]! > 0 && (!respectVoids || !k.voids[s].has(suit)),
    );
    if (skatLeft > 0) holders.push('skat');
    return holders;
  };
  const cards = shuffle(unknown, rng).sort((a, b) => options(a).length - options(b).length);
  for (const c of cards) {
    const o = options(c);
    if (o.length === 0) return null;
    const pick = o[Math.floor(rng() * o.length)]!;
    if (pick === 'skat') {
      skat.push(c);
      skatLeft--;
    } else {
      hands[pick]!.push(c);
      left[pick]!--;
    }
  }
  return { hands, skat };
}
