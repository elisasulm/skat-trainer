/** Auswertung der Kartenübungen mit der Engine: Was ist hier richtig? */
import { cards } from '../engine/cards';
import { legalCards } from '../engine/rules/legal';
import { trickWinner } from '../engine/rules/trick';
import type { Card } from '../engine/types';
import type { Step } from './chapters';

type CardStep = Extract<Step, { kind: 'karte' }>;
type TrickStep = Extract<Step, { kind: 'stich' }>;

/** Alle richtigen Karten einer Hand-Übung. */
export function correctCards(step: CardStep): Card[] {
  const hand = cards(step.hand);
  const trick = cards(step.trick);
  const legal = legalCards(hand, trick, step.game);
  if (step.goal === 'erlaubt') return legal;
  return legal.filter((c) => trickWinner([...trick, c], step.game) === trick.length);
}

/** Die Karte, die den Stich gewinnt. */
export function winningCard(step: TrickStep): Card {
  const trick = cards(step.trick);
  return trick[trickWinner(trick, step.game)]!;
}
