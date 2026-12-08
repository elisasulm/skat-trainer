/** Verteilt Tipps und Kommentare auf die passenden Phasen. */
import type { GameAction, GameState, PlayerView } from '../game';
import { playerView } from '../game';
import {
  bidTip,
  commentDecision,
  declarationTip,
  discardTip,
  handTip,
  kontraTip,
} from './decisions';
import type { Naming } from './naming';
import { commentPlay, playTip } from './play';
import type { Names, Tip } from './types';

export function tipFor(
  view: PlayerView,
  legal: readonly GameAction[],
  names: Names,
  naming: Naming,
): Tip | undefined {
  if (legal.length === 0) return undefined;
  switch (view.phase) {
    case 'reizen':
      return bidTip(view, legal, names, naming);
    case 'handfrage':
      return handTip(view, legal, naming);
    case 'druecken':
      return discardTip(view, legal, naming);
    case 'ansage':
      return declarationTip(view, legal, naming);
    case 'kontra':
      return kontraTip(view, legal, names);
    case 'spiel':
      return playTip(
        view,
        legal.flatMap((a) => (a.type === 'karte' ? [a.card] : [])),
        names,
        naming,
      );
    default:
      return undefined;
  }
}

/** Kommentar zu einer Aktion. `before` ist der Spielstand vor der Aktion. */
export function commentAction(
  before: GameState,
  action: GameAction,
  names: Names,
  naming: Naming,
): string {
  if (action.type === 'karte') return commentPlay(before, action.seat, action.card, names, naming);
  return commentDecision(playerView(before, 0), action, names, naming);
}
