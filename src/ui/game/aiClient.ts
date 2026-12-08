/**
 * Fragt die KI nach einem Zug oder einer Bewertung: im Web Worker, wenn verfügbar, sonst direkt.
 */
import type { AiLevel, AiStyle } from '../../engine/ai';
import type { Judgement, Names } from '../../engine/coach';
import type { GameAction, PlayerView } from '../../engine/game';
import type { Card } from '../../engine/types';
import type { WorkerRequest, WorkerResponse } from '../../workers/ai.worker';

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, (r: WorkerResponse) => void>();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!worker) {
    worker = new Worker(new URL('../../workers/ai.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      pending.get(e.data.id)?.(e.data);
      pending.delete(e.data.id);
    };
  }
  return worker;
}

async function send(req: WorkerRequest): Promise<WorkerResponse> {
  const w = getWorker();
  if (!w) {
    // Ohne Worker (z. B. in Tests) direkt rechnen.
    const { handle } = await import('../../workers/ai.worker');
    return handle(req);
  }
  return new Promise((resolve) => {
    pending.set(req.id, resolve);
    w.postMessage(req);
  });
}

export async function askAi(
  view: PlayerView,
  legal: GameAction[],
  level: AiLevel,
  style: AiStyle,
  seed: number,
): Promise<GameAction> {
  const r = await send({ kind: 'zug', id: nextId++, view, legal, level, style, seed });
  return (r as { action: GameAction }).action;
}

export async function askJudgement(
  view: PlayerView,
  legal: Card[],
  card: Card,
  names: Names,
  german: boolean,
): Promise<Judgement> {
  const r = await send({ kind: 'urteil', id: nextId++, view, legal, card, names, german });
  return (r as { judgement: Judgement }).judgement;
}
