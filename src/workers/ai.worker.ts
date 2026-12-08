/**
 * KI im Hintergrund: Die Monte-Carlo-Simulation blockiert so nie die Oberfläche.
 * Zwei Aufträge: einen Zug wählen (Computergegner) oder deine Karte bewerten (Lernmodus).
 */
import { chooseAction, type AiLevel, type AiStyle } from '../engine/ai';
import {
  FRENCH_NAMING,
  GERMAN_NAMING,
  judgePlay,
  type Judgement,
  type Names,
} from '../engine/coach';
import type { GameAction, PlayerView } from '../engine/game';
import { createRng } from '../engine/rng';
import type { Card } from '../engine/types';

export interface AiRequest {
  kind: 'zug';
  id: number;
  view: PlayerView;
  legal: GameAction[];
  level: AiLevel;
  style: AiStyle;
  seed: number;
}

export interface JudgeRequest {
  kind: 'urteil';
  id: number;
  view: PlayerView;
  legal: Card[];
  card: Card;
  names: Names;
  /** Deutsches Blatt → Eichel, Grün, Rot, Schellen. */
  german: boolean;
}

export type WorkerRequest = AiRequest | JudgeRequest;
export type WorkerResponse =
  { id: number; action: GameAction } | { id: number; judgement: Judgement };

export function handle(req: WorkerRequest): WorkerResponse {
  if (req.kind === 'urteil') {
    const naming = req.german ? GERMAN_NAMING : FRENCH_NAMING;
    return {
      id: req.id,
      judgement: judgePlay(req.view, req.legal, req.card, req.names, naming, {
        samples: 40,
        timeBudgetMs: 700,
      }),
    };
  }
  const { id, view, legal, level, style, seed } = req;
  const action = chooseAction(view, legal, {
    level,
    style,
    rng: createRng(seed),
    samples: 60,
    timeBudgetMs: 900,
  });
  return { id, action };
}

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  (self as unknown as Worker).postMessage(handle(e.data));
};
