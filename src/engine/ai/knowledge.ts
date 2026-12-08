/**
 * Was ein Spieler aus seiner Sicht wissen kann: gespielte Karten, erkannte Fehlfarben,
 * noch ausstehende Trümpfe und unbekannte Karten. Grundlage für das Mitzählen der
 * fortgeschrittenen KI, die Kartenverteilungen der Profi-KI und den Mitzähl-Trainer.
 */
import { ALL_CARDS, containsCard, sumPoints } from '../cards';
import { gameTypeOf, type PlayerView } from '../game';
import { effectiveSuit, trumpOrder, type EffectiveSuit } from '../rules/order';
import type { Card, GameType, Seat } from '../types';

export interface Knowledge {
  seat: Seat;
  type?: GameType;
  /** Alle bereits gespielten Karten (inkl. laufender Stich). */
  played: Card[];
  /** Erkannte Fehlfarben je Sitz (Spieler hat nicht bedient). */
  voids: Record<Seat, Set<EffectiveSuit>>;
  /** Trümpfe, die weder gespielt noch in der eigenen Hand sind. */
  trumpsOutstanding: Card[];
  /** Karten, deren Ort der Spieler nicht kennt (bei anderen Spielern oder im Skat). */
  unknown: Card[];
  /** Sicher bekannte Karten anderer Spieler (Ouvert). */
  knownHands: Partial<Record<Seat, readonly Card[]>>;
  /** Augen je Partei aus vollständigen Stichen: [eigene Partei, Gegenpartei]. */
  pointsOwnTeam: number;
  pointsOtherTeam: number;
  /** Ist dieser Sitz in derselben Partei wie `other`? */
  isPartner: (other: Seat) => boolean;
}

export function buildKnowledge(view: PlayerView): Knowledge {
  const type = gameTypeOf(view);
  const voids: Record<Seat, Set<EffectiveSuit>> = { 0: new Set(), 1: new Set(), 2: new Set() };
  const played: Card[] = [];

  const allTricks = [...view.tricks, view.currentTrick];
  for (const t of allTricks) {
    const lead = t.cards[0];
    t.cards.forEach((c, i) => {
      played.push(c);
      if (!lead || i === 0 || !type) return;
      const seat = ((t.leader + i) % 3) as Seat;
      const leadSuit = effectiveSuit(lead, type);
      if (effectiveSuit(c, type) !== leadSuit) voids[seat].add(leadSuit);
    });
  }

  const known: Card[] = [...view.hand, ...played, ...(view.pushed ?? [])];
  if (view.skat && view.phase !== 'ende' && view.declarer === view.seat) known.push(...view.skat);
  for (const h of Object.values(view.openHands)) if (h) known.push(...h);
  const unknown = ALL_CARDS.filter((c) => !containsCard(known, c));

  const trumpsOutstanding = type
    ? trumpOrder(type).filter((c) => !containsCard(view.hand, c) && !containsCard(played, c))
    : [];

  const isPartner = (other: Seat) => {
    if (other === view.seat) return true;
    if (view.ramsch || view.declarer === undefined) return false;
    return view.declarer !== view.seat && other !== view.declarer;
  };

  let pointsOwnTeam = 0;
  let pointsOtherTeam = 0;
  for (const t of view.tricks) {
    if (t.winner === undefined) continue;
    if (isPartner(t.winner)) pointsOwnTeam += sumPoints(t.cards);
    else pointsOtherTeam += sumPoints(t.cards);
  }
  if (view.declarer === view.seat && view.pushed) pointsOwnTeam += sumPoints(view.pushed);

  return {
    seat: view.seat,
    type,
    played,
    voids,
    trumpsOutstanding,
    unknown,
    knownHands: view.openHands,
    pointsOwnTeam,
    pointsOtherTeam,
    isPartner,
  };
}
