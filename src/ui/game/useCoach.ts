/**
 * Lernmodus: Tipp für deinen Zug, Verlauf mit Kommentaren und Bewertung deiner Karten.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildLog,
  scoreLine,
  FRENCH_NAMING,
  GERMAN_NAMING,
  tipFor,
  type CoachMode,
  type Judgement,
  type LogEntry,
  type Names,
  type Naming,
  type Tip,
} from '../../engine/coach';
import { playerView } from '../../engine/game';
import type { Settings } from '../settings';
import { askJudgement } from './aiClient';
import type { SkatGame } from './useSkatGame';

export interface Coach {
  mode: CoachMode;
  tip?: Tip;
  log: LogEntry[];
  /** Bewertungen deiner Karten, Schlüssel: Index der Aktion. */
  judgements: Record<number, Judgement>;
  names: Names;
  naming: Naming;
  /** Laufender Augenstand während des Spiels. */
  score?: string;
}

export function useCoach(g: SkatGame, settings: Settings): Coach {
  const mode = settings.lernmodus;
  const german = settings.deck === 'deutsch';
  const naming = german ? GERMAN_NAMING : FRENCH_NAMING;
  const [n1, n2] = [g.opponents[0].name, g.opponents[1].name];
  const names = useMemo<Names>(() => ['Du', n1, n2], [n1, n2]);
  const myTurn = g.myActions.length > 0;

  const tip = useMemo(() => {
    if (mode === 'aus' || !myTurn) return undefined;
    return tipFor(playerView(g.game, 0), g.myActions, names, naming);
    // g.myActions hängt nur von g.game und myTurn ab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.game, myTurn, mode, names, naming]);

  const log = useMemo(
    () => buildLog(g.start, g.actions, names, naming, mode),
    [g.start, g.actions, names, naming, mode],
  );

  // Bewertungen gehören zu einem Spiel (Startobjekt); ein neues Spiel beginnt leer.
  const [judged, setJudged] = useState<{ start: object; byIndex: Record<number, Judgement> }>({
    start: g.start,
    byIndex: {},
  });
  const requested = useRef(new Map<object, Set<number>>());
  const judgements = judged.start === g.start ? judged.byIndex : {};

  useEffect(() => {
    const start = g.start;
    const asked = requested.current.get(start) ?? new Set<number>();
    requested.current = new Map([[start, asked]]);
    for (const e of log) {
      if (e.kind !== 'karte' || asked.has(e.index)) continue;
      asked.add(e.index);
      void askJudgement(e.view, e.legal, e.card, names, german).then((j) =>
        setJudged((prev) => ({
          start,
          byIndex: { ...(prev.start === start ? prev.byIndex : {}), [e.index]: j },
        })),
      );
    }
  }, [log, g.start, names, german]);

  const score = mode === 'aus' ? undefined : scoreLine(g.game, names);
  return { mode, tip, log, judgements, names, naming, score };
}
