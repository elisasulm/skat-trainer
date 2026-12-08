/**
 * Der Trainer: erklärt jeden Zug in einfacher Sprache.
 *
 * - tipFor: Tipp für deinen nächsten Zug, mit Begründung.
 * - judgeCard: Rückmeldung zu der Karte, die du gespielt hast.
 * - commentAction: Kommentar zu einem Zug eines Mitspielers.
 * - trickSummary: wer den Stich bekommt und wie viele Augen.
 */
import type { GameAction, GameState, PlayerView } from '../game';
import { playerView } from '../game';
import { bidTip, commentDecision, declarationTip, discardTip, handTip, kontraTip } from './decisions';
import type { Naming } from './naming';
import { commentPlay, judgeCard, playTip, trickSummary } from './play';
import type { Names, Tip } from './types';

export { judgeCard, trickSummary };
export { trumpExplanation, valueExplanation } from './decisions';
export { FRENCH_NAMING, GERMAN_NAMING, type Naming } from './naming';
export type { Judgement, Names, Tip } from './types';

export function tipFor(view: PlayerView, legal: readonly GameAction[], names: Names, naming: Naming): Tip | undefined {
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
export function commentAction(before: GameState, action: GameAction, names: Names, naming: Naming): string {
  if (action.type === 'karte') return commentPlay(before, action.seat, action.card, names, naming);
  return commentDecision(playerView(before, 0), action, names, naming);
}
