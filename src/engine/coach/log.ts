/**
 * Verlauf eines Spiels für den Lernmodus: Kommentare zu den Mitspielern, Stich-Zusammenfassungen
 * und Rückmeldungen zu deinen Entscheidungen. Rein abgeleitet aus Start und Aktionen,
 * dadurch funktioniert auch „Rückgängig“ ohne Sonderfälle.
 */
import { cardKey } from '../cards';
import { declarationName } from '../explain';
import {
  applyAction,
  createGame,
  legalActions,
  playerView,
  type CreateGameOptions,
  type GameAction,
  type GameState,
  type PlayerView,
} from '../game';
import type { Card, Seat } from '../types';
import type { Naming } from './naming';
import { trickSummary } from './play';
import { commentAction, tipFor } from './tips';
import type { Names } from './types';

/** alles: Tipps, Rückmeldungen und Kommentare. tipps: nur Tipps und Rückmeldungen. aus: nichts. */
export type CoachMode = 'alles' | 'tipps' | 'aus';

export type LogEntry =
  | { index: number; kind: 'kommentar'; seat: Seat; text: string }
  | { index: number; kind: 'stich'; text: string; mine: boolean }
  /** Deine Entscheidung (Reizen, Skat, Ansage …), wie empfohlen oder davon abweichend. */
  | { index: number; kind: 'eigene'; text: string; followedTip: boolean }
  /** Deine Karte: wird asynchron bewertet (Simulation), daher nur die Anfrage. */
  | { index: number; kind: 'karte'; view: PlayerView; legal: Card[]; card: Card };

export function actionSeat(a: GameAction): Seat {
  return a.type === 'reizen' ? a.bid.seat : a.seat;
}

/** Vergleicht zwei Aktionen inhaltlich (Reihenfolge der gedrückten Karten egal). */
export function sameAction(a: GameAction, b: GameAction): boolean {
  const norm = (x: GameAction) =>
    x.type === 'druecken' ? { ...x, cards: x.cards.map(cardKey).sort() } : x;
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}

/** Deine eigene Entscheidung in einem kurzen Satz. */
function describeOwn(
  s: GameState,
  a: Exclude<GameAction, { type: 'karte' }>,
  naming: Naming,
): string {
  switch (a.type) {
    case 'reizen':
      if (a.bid.type === 'sagen') return `Du sagst ${a.bid.value}.`;
      if (a.bid.type === 'hoeren') return `Du sagst „Ja“ zu ${s.bidding.highest}.`;
      return 'Du passt.';
    case 'skatAufnehmen':
      return 'Du nimmst den Skat auf.';
    case 'druecken':
      return `Du drückst ${naming.akk(a.cards[0]!)} und ${naming.akk(a.cards[1]!)}.`;
    case 'ansagen':
      return `Du spielst ${declarationName(a.declaration, naming.suit)}.`;
    case 'kontra': {
      const word = s.declarer === 0 ? 'Re' : 'Kontra';
      return a.sagt ? `Du sagst ${word}.` : `Du sagst kein ${word}.`;
    }
  }
}

export function buildLog(
  start: CreateGameOptions,
  actions: readonly GameAction[],
  names: Names,
  naming: Naming,
  mode: CoachMode,
): LogEntry[] {
  if (mode === 'aus') return [];
  const log: LogEntry[] = [];
  let s = createGame(start);
  actions.forEach((a, index) => {
    const seat = actionSeat(a);
    if (seat === 0) {
      const legal = legalActions(s);
      if (a.type === 'karte') {
        log.push({
          index,
          kind: 'karte',
          view: playerView(s, 0),
          legal: legal.flatMap((x) => (x.type === 'karte' ? [x.card] : [])),
          card: a.card,
        });
      } else {
        const tip = legal.length > 1 ? tipFor(playerView(s, 0), legal, names, naming) : undefined;
        const followedTip = !tip?.action || sameAction(tip.action, a);
        const own = describeOwn(s, a, naming);
        log.push({
          index,
          kind: 'eigene',
          text: followedTip ? own : `${own} Der Tipp war: ${tip!.headline}`,
          followedTip,
        });
      }
    } else if (mode === 'alles') {
      log.push({ index, kind: 'kommentar', seat, text: commentAction(s, a, names, naming) });
    }
    const before = s.tricks.length;
    s = applyAction(s, a);
    if (mode === 'alles' && s.tricks.length > before) {
      const t = s.tricks.at(-1)!;
      log.push({ index, kind: 'stich', text: trickSummary(t, names), mine: t.winner === 0 });
    }
  });
  return log;
}
