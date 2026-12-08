/**
 * Steuert eine laufende Liste: aktuelles Spiel, Computerzüge mit Pausen,
 * Stichanzeige, Rückgängig (nur Übungsmodus), Abrechnung und Speicherung.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyAction,
  createGame,
  currentActor,
  legalActions,
  playerView,
  type CreateGameOptions,
  type GameAction,
  type GameState,
} from '../../engine/game';
import { randomSeed } from '../../engine/rng';
import { dealerFor, isBockGame, isFinished, recordGame } from '../../engine/sheet';
import type { Trick } from '../../engine/types';
import { addGameRecord, saveCurrent, saveSheet, type StoredSheet } from '../../storage/db';
import { personaById, type Persona } from '../personas';

import { askAi } from './aiClient';

interface Snapshot {
  game: GameState;
  actions: GameAction[];
}

export interface SkatGame {
  game: GameState;
  stored: StoredSheet;
  opponents: [Persona, Persona];
  /** Fertiger Stich, der gerade noch angezeigt wird. */
  shownTrick: Trick | null;
  /** Ist der Computer gerade am Überlegen? */
  thinking: boolean;
  bock: boolean;
  /** Ist das Spiel abgerechnet (Ergebnisfenster zeigen)? */
  recorded: boolean;
  sheetFinished: boolean;
  act: (a: GameAction) => void;
  canUndo: boolean;
  undo: () => void;
  dismissTrick: () => void;
  nextGame: () => void;
  /** Für den Hinweis-Modus und Tests: alle erlaubten Aktionen von dir. */
  myActions: GameAction[];
  /** Start und Aktionen des laufenden Spiels (für den Verlauf im Lernmodus). */
  start: CreateGameOptions;
  actions: GameAction[];
}

function replay(start: CreateGameOptions, actions: readonly GameAction[]): GameState {
  return actions.reduce(applyAction, createGame(start));
}

export function useSkatGame(
  initial: StoredSheet,
  resume: { start: CreateGameOptions; actions: GameAction[] } | null,
  ms: { move: number; trick: number },
): SkatGame {
  const [stored, setStored] = useState<StoredSheet>(initial);
  const [start, setStart] = useState<CreateGameOptions>(
    () =>
      resume?.start ?? {
        dealer: dealerFor(initial.sheet),
        rules: initial.sheet.rules,
        seed: randomSeed(),
      },
  );
  const [actions, setActions] = useState<GameAction[]>(() => resume?.actions ?? []);
  const [game, setGame] = useState<GameState>(() => replay(start, actions));
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [shownTrick, setShownTrick] = useState<Trick | null>(null);
  const [thinking, setThinking] = useState(false);
  const [recorded, setRecorded] = useState(false);
  // Refs spiegeln den neuesten Stand für asynchrone Computerzüge.
  const gameRef = useRef(game);
  const actionsRef = useRef(actions);
  const storedRef = useRef(stored);
  const startRef = useRef(start);

  const opponents: [Persona, Persona] = [
    personaById(stored.opponents[0]),
    personaById(stored.opponents[1]),
  ];

  /** Abrechnung: Spiel in die Liste eintragen und alles speichern. */
  const settle = useCallback((end: GameState, endActions: GameAction[]) => {
    const st = storedRef.current;
    const sheet = recordGame(st.sheet, end.result!, end.seed);
    const next: StoredSheet = { ...st, sheet };
    storedRef.current = next;
    setStored(next);
    setRecorded(true);
    void saveSheet(next);
    void saveCurrent(null);
    void addGameRecord({
      sheetId: sheet.id,
      finishedAt: Date.now(),
      start: startRef.current,
      actions: endActions,
      result: end.result!,
      opponents: st.opponents,
    });
  }, []);

  /** Wendet eine Aktion an und zeigt einen gerade fertigen Stich an. */
  const apply = useCallback(
    (a: GameAction, fromUser: boolean) => {
      const before = gameRef.current;
      const after = applyAction(before, a);
      if (fromUser) setHistory((h) => [...h, { game: before, actions: actionsRef.current }]);
      const nextActions = [...actionsRef.current, a];
      actionsRef.current = nextActions;
      setActions(nextActions);
      gameRef.current = after;
      setGame(after);
      if (after.tricks.length > before.tricks.length) setShownTrick(after.tricks.at(-1)!);
      if (after.phase === 'ende') settle(after, nextActions);
    },
    [settle],
  );

  // Laufendes Spiel sichern, damit es nach einem Neuladen weitergeht.
  useEffect(() => {
    if (game.phase !== 'ende') void saveCurrent({ sheetId: stored.sheet.id, start, actions });
  }, [actions, game.phase, start, stored.sheet.id]);

  // Stichanzeige nach kurzer Pause beenden.
  useEffect(() => {
    if (!shownTrick) return;
    const t = setTimeout(() => setShownTrick(null), ms.trick);
    return () => clearTimeout(t);
  }, [shownTrick, ms.trick]);

  // Computerzüge
  useEffect(() => {
    if (game.phase === 'ende' || shownTrick) return;
    const actor = currentActor(game);
    if (actor === null || actor === 0) return;
    let cancelled = false;
    const persona = opponents[actor - 1]!;
    const timer = setTimeout(async () => {
      setThinking(true);
      const action = await askAi(
        playerView(game, actor),
        legalActions(game),
        persona.level,
        persona.style,
        randomSeed(),
      );
      setThinking(false);
      if (!cancelled && gameRef.current === game) apply(action, false);
    }, ms.move);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // opponents ist pro Liste stabil
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, shownTrick, ms.move, apply]);

  const nextGame = useCallback(() => {
    const s: CreateGameOptions = {
      dealer: dealerFor(stored.sheet),
      rules: stored.sheet.rules,
      seed: randomSeed(),
    };
    const g = createGame(s);
    startRef.current = s;
    setStart(s);
    actionsRef.current = [];
    setActions([]);
    gameRef.current = g;
    setGame(g);
    setHistory([]);
    setRecorded(false);
    setShownTrick(null);
  }, [stored.sheet]);

  const undo = useCallback(() => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    actionsRef.current = last.actions;
    setActions(last.actions);
    gameRef.current = last.game;
    setGame(last.game);
    setShownTrick(null);
  }, [history]);

  const myTurn = game.phase !== 'ende' && currentActor(game) === 0 && !shownTrick;

  return {
    game,
    stored,
    opponents,
    shownTrick,
    thinking,
    bock: isBockGame(stored.sheet) && !recorded,
    recorded,
    sheetFinished: isFinished(stored.sheet),
    act: (a) => apply(a, true),
    canUndo: stored.practice && history.length > 0 && game.phase !== 'ende',
    undo,
    dismissTrick: () => setShownTrick(null),
    nextGame,
    myActions: myTurn ? legalActions(game) : [],
    start,
    actions,
  };
}
