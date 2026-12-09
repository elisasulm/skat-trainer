/** Der Spieltisch: Gegner, Stichmitte, deine Hand und die Bedienleiste. */
import { useState } from 'react';
import { sameCard } from '../../engine/cards';
import { declarationName } from '../../engine/explain';
import { currentActor, gameTypeOf, type GameAction } from '../../engine/game';
import { totals } from '../../engine/sheet';
import type { Card, Seat } from '../../engine/types';
import { ActionPanel } from '../game/ActionPanel';
import { resultExplanation, trumpLegend } from '../../engine/coach';
import { CoachPanel } from '../game/CoachPanel';
import { useCoach } from '../game/useCoach';
import { ResultDialog } from '../game/ResultDialog';
import type { SkatGame } from '../game/useSkatGame';
import type { Settings } from '../settings';
import { DecorLayer, Marble } from '../table/Decor';
import { bidBubble, Hand, OpponentSeat, positionName, TrickArea } from '../table/TableParts';
import { SheetView } from './SheetView';

interface Props {
  g: SkatGame;
  settings: Settings;
  onMenu: () => void;
}

export function GameScreen({ g, settings, onMenu }: Props) {
  const { game, opponents } = g;
  const [selected, setSelected] = useState<Card[]>([]);
  const [showSheet, setShowSheet] = useState(false);
  const [showLast, setShowLast] = useState(false);
  const deck = settings.deck;
  const type = gameTypeOf(game);
  const names: [string, string, string] = [
    settings.playerName,
    opponents[0].name,
    opponents[1].name,
  ];
  const actor = currentActor(game);
  const coach = useCoach(g, settings);
  // Lernhilfe: Trümpfe in der eigenen Hand markieren, sobald das Spiel feststeht.
  const markTrumps =
    coach.mode !== 'aus' &&
    type !== undefined &&
    (game.phase === 'spiel' || game.phase === 'kontra');
  const hint =
    coach.tip && (game.phase === 'spiel' || game.phase === 'druecken')
      ? coach.tip.cards
      : undefined;
  const applyTip = (a: GameAction) => {
    if (a.type === 'druecken') setSelected([...a.cards]);
    else g.act(a);
  };

  // Sprechblasen: letzte Reizaktion je Sitz, später Kontra/Re
  const bubbles: Record<Seat, string | null> = { 0: null, 1: null, 2: null };
  if (game.phase === 'reizen' || game.phase === 'handfrage') {
    for (const a of game.bidding.history) bubbles[a.seat] = bidBubble(a);
  }

  // Welche Karten darfst du gerade antippen?
  const playable: Card[] | undefined =
    game.phase === 'spiel' && g.myActions.length > 0
      ? g.myActions.flatMap((a) => (a.type === 'karte' ? [a.card] : []))
      : game.phase === 'druecken' && g.myActions.length > 0
        ? [...game.hands[0]!]
        : undefined;

  const pick = (c: Card) => {
    if (game.phase === 'spiel') {
      const a = g.myActions.find(
        (x): x is Extract<GameAction, { type: 'karte' }> =>
          x.type === 'karte' && sameCard(x.card, c),
      );
      if (a) g.act(a);
      return;
    }
    if (game.phase === 'druecken') {
      setSelected((s) =>
        s.some((x) => sameCard(x, c))
          ? s.filter((x) => !sameCard(x, c))
          : s.length < 2
            ? [...s, c]
            : [s[1]!, c],
      );
    }
  };

  const trickToShow =
    g.shownTrick ?? (game.phase === 'spiel' || game.phase === 'ende' ? game.currentTrick : null);
  const lastTrick = game.tricks.at(-1) ?? null;
  const fresh = game.phase === 'druecken' && game.declarer === 0 ? game.skat : [];
  const lastEntry = g.stored.sheet.entries.at(-1);
  const sum = totals(g.stored.sheet);

  const status = (() => {
    if (game.phase === 'reizen')
      return actor === 0 ? 'Du bist mit Reizen dran.' : 'Es wird gereizt …';
    if (game.declarer === undefined && game.ramsch)
      return 'Ramsch: Möglichst wenige Augen sammeln!';
    if (game.declarer === undefined) return '';
    const who = game.declarer === 0 ? 'Du spielst' : `${names[game.declarer]} spielt`;
    if (!game.declaration) return `${who} für ${game.bid}.`;
    return `${who} ${declarationName(game.declaration, coach.naming.suit)} (gereizt ${game.bid}).`;
  })();

  return (
    <div
      className={`game-screen ${settings.ruhigerTisch ? 'calm' : ''} ${coach.mode !== 'aus' ? 'with-coach' : ''}`}
    >
      <Marble calm={settings.ruhigerTisch} />
      {!settings.ruhigerTisch && <DecorLayer />}

      <header className="topbar">
        <button className="icon-btn" onClick={onMenu} aria-label="Menü">
          ☰
        </button>
        <button
          className="score-note"
          onClick={() => setShowSheet(true)}
          aria-label="Spielliste öffnen"
        >
          <span className="score-note-title">Liste</span>
          {names.map((n, i) => (
            <span key={n} className="score-note-row">
              <span>{n}</span>
              <strong>{sum[i]}</strong>
            </span>
          ))}
        </button>
        <div className="topbar-right">
          {g.bock && <span className="tag bock-tag">Bock</span>}
          {g.canUndo && (
            <button
              className="icon-btn"
              onClick={g.undo}
              aria-label="Rückgängig"
              title="Rückgängig (Übungsmodus)"
            >
              ↶
            </button>
          )}
          <button
            className="icon-btn"
            disabled={!lastTrick}
            onClick={() => setShowLast((v) => !v)}
            aria-label="Letzten Stich zeigen"
            title="Letzter Stich"
          >
            ⧉
          </button>
        </div>
      </header>

      <div className="opponents">
        {([1, 2] as const).map((seat) => (
          <OpponentSeat
            key={seat}
            seat={seat}
            side={seat === 1 ? 'left' : 'right'}
            persona={seat === 1 ? opponents[0] : opponents[1]}
            cardCount={game.hands[seat]!.length}
            position={positionName(seat, game.dealer)}
            isDeclarer={game.declarer === seat}
            active={actor === seat && !g.shownTrick}
            bubble={bubbles[seat]}
            openHand={
              game.declaration?.ouvert && game.declarer === seat && game.phase === 'spiel'
                ? game.hands[seat]
                : undefined
            }
            deck={deck}
            type={type}
          />
        ))}
      </div>

      <main className="center">
        <p className="status" aria-live="polite">
          {status}
          {g.thinking && <span className="thinking"> · überlegt</span>}
        </p>
        <TrickArea
          trick={showLast ? lastTrick : trickToShow}
          deck={deck}
          skatBacks={game.phase === 'reizen' || game.phase === 'handfrage' ? 2 : 0}
          winner={g.shownTrick && !showLast ? g.shownTrick.winner : undefined}
          onTap={g.shownTrick ? g.dismissTrick : showLast ? () => setShowLast(false) : undefined}
        />
        {showLast && <p className="status small">Letzter Stich. Tippen zum Schließen.</p>}
      </main>

      <CoachPanel
        coach={coach}
        deck={deck}
        onApply={g.myActions.length > 0 ? applyTip : undefined}
      />

      <section className="bottom">
        <div className="me-line">
          <span className="pos">
            {settings.playerName} · {positionName(0, game.dealer)}
            {game.declarer === 0 && ' · du spielst'}
          </span>
          {bubbles[0] && <span className="bubble-inline">{bubbles[0]}</span>}
          {actor === 0 && game.phase === 'spiel' && !g.shownTrick && (
            <span className="your-turn">Du bist dran</span>
          )}
        </div>
        <ActionPanel
          game={game}
          actions={g.myActions}
          act={g.act}
          deck={deck}
          selected={selected}
          clearSelection={() => setSelected([])}
        />
        {markTrumps && type && (
          <p className="trump-legend">
            <span className="trump-dot" aria-hidden="true">
              T
            </span>
            {trumpLegend(type, game.hands[0]!, coach.naming)}
          </p>
        )}
        <Hand
          cards={game.hands[0]!}
          deck={deck}
          type={type}
          markTrumps={markTrumps}
          playable={playable}
          selected={selected}
          fresh={fresh}
          hint={hint}
          onPick={pick}
        />
      </section>

      {g.recorded && !g.shownTrick && lastEntry && !showSheet && (
        <ResultDialog
          game={game}
          entry={lastEntry}
          names={names}
          deck={deck}
          finished={g.sheetFinished}
          onNext={g.nextGame}
          onShowSheet={() => setShowSheet(true)}
          explanation={
            coach.mode === 'aus'
              ? undefined
              : resultExplanation(game, coach.names, coach.naming, lastEntry.bock)
          }
        />
      )}
      {showSheet && (
        <SheetView sheet={g.stored.sheet} names={names} onClose={() => setShowSheet(false)} />
      )}
    </div>
  );
}
