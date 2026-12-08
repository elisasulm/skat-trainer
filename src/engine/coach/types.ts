/** Gemeinsame Typen des Trainers. */
import type { GameAction } from '../game';
import type { Card } from '../types';

/** Namen der drei Sitze, z. B. ['Du', 'Jo', 'Hilde']. Sitz 0 bist immer du. */
export type Names = readonly [string, string, string];

/** Ein Tipp in einfacher Sprache. */
export interface Tip {
  /** Was du tun solltest, als kurzer Satz. */
  headline: string;
  /** Begründungen, je ein Satz. */
  why: string[];
  /** Die empfohlene Aktion. */
  action?: GameAction;
  /** Betroffene Karten (zum Hervorheben). */
  cards?: Card[];
  /** Fachbegriffe, die im Lexikon erklärt werden. */
  terms?: string[];
}

export interface Judgement {
  verdict: 'gut' | 'ok' | 'schwach';
  text: string;
  better?: Card;
  why?: string[];
}
