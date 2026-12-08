/**
 * Fragt die KI nach einem Zug: im Web Worker, wenn verfügbar, sonst direkt.
 */
import { chooseAction, type AiLevel, type AiStyle } from '../../engine/ai';
import type { GameAction, PlayerView } from '../../engine/game';
import { createRng } from '../../engine/rng';
import type { AiRequest } from '../../workers/ai.worker';

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, (a: GameAction) => void>();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!worker) {
    worker = new Worker(new URL('../../workers/ai.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; action: GameAction }>) => {
      pending.get(e.data.id)?.(e.data.action);
      pending.delete(e.data.id);
    };
  }
  return worker;
}

export function askAi(
  view: PlayerView,
  legal: GameAction[],
  level: AiLevel,
  style: AiStyle,
  seed: number,
): Promise<GameAction> {
  const w = getWorker();
  if (!w) return Promise.resolve(chooseAction(view, legal, { level, style, rng: createRng(seed) }));
  const id = nextId++;
  const req: AiRequest = { id, view, legal, level, style, seed };
  return new Promise((resolve) => {
    pending.set(id, resolve);
    w.postMessage(req);
  });
}
