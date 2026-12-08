/**
 * KI im Hintergrund: Die Monte-Carlo-Simulation der Profi-KI blockiert so nie die Oberfläche.
 */
import { chooseAction, type AiLevel, type AiStyle } from '../engine/ai';
import type { GameAction, PlayerView } from '../engine/game';
import { createRng } from '../engine/rng';

export interface AiRequest {
  id: number;
  view: PlayerView;
  legal: GameAction[];
  level: AiLevel;
  style: AiStyle;
  seed: number;
}

self.onmessage = (e: MessageEvent<AiRequest>) => {
  const { id, view, legal, level, style, seed } = e.data;
  const action = chooseAction(view, legal, {
    level,
    style,
    rng: createRng(seed),
    samples: 60,
    timeBudgetMs: 900,
  });
  (self as unknown as Worker).postMessage({ id, action });
};
