/**
 * Vorbereitete Lernspiele: feste Karten, damit die ersten Spiele gut ausgehen
 * und typische Situationen vorkommen. Der Trainer erklärt dabei jeden Zug.
 */
import { cards } from '../engine/cards';
import type { CreateGameOptions } from '../engine/game';
import type { Card, RuleOptions } from '../engine/types';

export interface LearningGame {
  id: string;
  title: string;
  description: string;
  /** Gegner (Persona-IDs) für Sitz 1 und 2. */
  opponents: [string, string];
  start: CreateGameOptions;
}

const RULES: RuleOptions = { kontraRe: false, ramsch: false, bock: false };

function deal(dealer: 0 | 1 | 2, hands: [string, string, string], skat: string): CreateGameOptions {
  const h = hands.map((x) => cards(x)) as Card[][];
  return { dealer, rules: RULES, seed: 1, deal: { hands: h, skat: cards(skat) } };
}

export const LEARNING_GAMES: LearningGame[] = [
  {
    id: 'allein',
    title: 'Dein erstes Spiel',
    description:
      'Du hast ein starkes Blatt und spielst allein gegen Jo und Mia. Der Trainer führt dich durch Reizen, Skat, Drücken und Ansagen.',
    opponents: ['jo', 'mia'],
    start: deal(
      2,
      [
        '♣B ♠B ♣A ♣10 ♣K ♣9 ♣7 ♥A ♠10 ♦7',
        '♠A ♠D ♠9 ♥10 ♥D ♥9 ♦A ♦9 ♦8 ♣8',
        '♥B ♦B ♠K ♠8 ♠7 ♥8 ♥7 ♦10 ♦K ♦D',
      ],
      '♣D ♥K',
    ),
  },
  {
    id: 'gegen',
    title: 'Im Team gegen Jo',
    description:
      'Jo spielt allein, du hältst mit Mia zusammen. Ein knappes Spiel: Mit Schmieren und der richtigen Farbe könnt ihr es gewinnen.',
    opponents: ['jo', 'mia'],
    start: deal(
      2,
      [
        '♠A ♠10 ♠K ♥10 ♥K ♦10 ♦K ♣7 ♥7 ♦7',
        '♣B ♥B ♣A ♣10 ♣K ♣9 ♣8 ♥9 ♠7 ♦8',
        '♠B ♦B ♣D ♠D ♠9 ♠8 ♥D ♥A ♦A ♦9',
      ],
      '♥8 ♦D',
    ),
  },
];
