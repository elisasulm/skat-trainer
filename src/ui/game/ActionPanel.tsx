/**
 * Bedienleiste für deine Entscheidungen: Reizen, Hand oder Skat, Drücken, Ansage, Kontra.
 */
import { useState } from 'react';
import { REIZWERTE, whoseTurn } from '../../engine/bidding';
import { declarationName } from '../../engine/explain';
import {
  baseValue,
  canDeclare,
  declaration as makeDecl,
  nullValue,
  spitzen,
} from '../../engine/gameValue';
import type { GameAction, GameState } from '../../engine/game';
import type { Card, Declaration, GameType, Suit } from '../../engine/types';
import { SuitIcon, type DeckStyle, SUIT_NAME } from '../cards/suits';

interface Props {
  game: GameState;
  actions: GameAction[];
  act: (a: GameAction) => void;
  deck: DeckStyle;
  selected: Card[];
  clearSelection: () => void;
}

export function ActionPanel({ game, actions, act, deck, selected, clearSelection }: Props) {
  if (actions.length === 0) return null;
  switch (game.phase) {
    case 'reizen':
      return <BidPanel game={game} actions={actions} act={act} />;
    case 'handfrage':
      return <HandQuestion game={game} act={act} deck={deck} />;
    case 'druecken':
      return (
        <div className="panel">
          <p className="panel-text">Wähle zwei Karten zum Drücken. {selected.length}/2 gewählt.</p>
          <div className="panel-buttons">
            <button
              className="btn primary"
              disabled={selected.length !== 2}
              onClick={() => {
                act({ type: 'druecken', seat: 0, cards: selected });
                clearSelection();
              }}
            >
              Drücken
            </button>
          </div>
        </div>
      );
    case 'ansage':
      return <DeclarePanel game={game} act={act} deck={deck} hand={false} />;
    case 'kontra': {
      const isDeclarer = game.declarer === 0;
      return (
        <div className="panel">
          <p className="panel-text">
            {isDeclarer
              ? 'Kontra wurde gesagt. Möchtest du Re sagen?'
              : 'Möchtest du Kontra sagen? Das verdoppelt den Spielwert.'}
          </p>
          <div className="panel-buttons">
            <button className="btn" onClick={() => act({ type: 'kontra', seat: 0, sagt: false })}>
              {isDeclarer ? 'Kein Re' : 'Kein Kontra'}
            </button>
            <button
              className="btn primary"
              onClick={() => act({ type: 'kontra', seat: 0, sagt: true })}
            >
              {isDeclarer ? 'Re!' : 'Kontra!'}
            </button>
          </div>
        </div>
      );
    }
    default:
      return null;
  }
}

function BidPanel({
  game,
  actions,
  act,
}: {
  game: GameState;
  actions: GameAction[];
  act: (a: GameAction) => void;
}) {
  const turn = whoseTurn(game.bidding)!;
  const pass = actions.find((a) => a.type === 'reizen' && a.bid.type === 'passen')!;
  const [jump, setJump] = useState<number | null>(null);

  if (turn.role === 'hoeren') {
    return (
      <div className="panel">
        <p className="panel-text">
          Gereizt wird <strong>{turn.value}</strong>. Hältst du mit?
        </p>
        <div className="panel-buttons">
          <button className="btn" onClick={() => act(pass)}>
            Passe
          </button>
          <button
            className="btn primary"
            onClick={() => act({ type: 'reizen', bid: { type: 'hoeren', seat: 0 } })}
          >
            Ja
          </button>
        </div>
      </div>
    );
  }

  const vorhand18 = game.bidding.stage === 'vorhand18';
  const options = vorhand18 ? [18] : REIZWERTE.filter((v) => v >= turn.minimum).slice(0, 14);
  const value = jump ?? options[0]!;
  return (
    <div className="panel">
      <p className="panel-text">
        {vorhand18
          ? 'Niemand hat gereizt. Möchtest du für 18 spielen?'
          : game.bidding.highest === 0
            ? 'Du sagst zuerst.'
            : `Höchstes Gebot: ${game.bidding.highest}.`}
      </p>
      <div className="panel-buttons">
        <button className="btn" onClick={() => act(pass)}>
          {vorhand18 ? 'Einpassen' : 'Passe'}
        </button>
        {!vorhand18 && options.length > 1 && (
          <select
            className="bid-select"
            aria-label="Reizwert wählen"
            value={value}
            onChange={(e) => setJump(Number(e.target.value))}
          >
            {options.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        )}
        <button
          className="btn primary"
          onClick={() => {
            setJump(null);
            act({ type: 'reizen', bid: { type: 'sagen', seat: 0, value } });
          }}
        >
          {vorhand18 ? '18 spielen' : `${value} sagen`}
        </button>
      </div>
    </div>
  );
}

function HandQuestion({
  game,
  act,
  deck,
}: {
  game: GameState;
  act: (a: GameAction) => void;
  deck: DeckStyle;
}) {
  const [handMode, setHandMode] = useState(false);
  if (handMode)
    return (
      <DeclarePanel game={game} act={act} deck={deck} hand onBack={() => setHandMode(false)} />
    );
  return (
    <div className="panel">
      <p className="panel-text">
        Du spielst für <strong>{game.bid}</strong>. Nimmst du den Skat auf?
      </p>
      <div className="panel-buttons">
        <button className="btn" onClick={() => setHandMode(true)}>
          Hand spielen …
        </button>
        <button className="btn primary" onClick={() => act({ type: 'skatAufnehmen', seat: 0 })}>
          Skat aufnehmen
        </button>
      </div>
    </div>
  );
}

const SUITS: Suit[] = ['karo', 'herz', 'pik', 'kreuz'];

function DeclarePanel({
  game,
  act,
  deck,
  hand,
  onBack,
}: {
  game: GameState;
  act: (a: GameAction) => void;
  deck: DeckStyle;
  hand: boolean;
  onBack?: () => void;
}) {
  const [type, setType] = useState<GameType | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [schneider, setSchneider] = useState(false);
  const [schwarz, setSchwarz] = useState(false);
  const bid = game.bid!;

  const decl: Declaration | null = type
    ? makeDecl(type, { hand, ouvert, schneiderAngesagt: schneider, schwarzAngesagt: schwarz })
    : null;
  // Spitzen: bei Handspiel nur aus den eigenen zehn Karten (der Skat zählt am Ende mit)
  const known = hand ? game.hands[0]! : [...game.hands[0]!, ...(game.pushed ?? [])];
  const preview = decl ? previewValue(decl, known) : null;
  const allowed = decl ? canDeclare(decl, bid) : false;

  const typeButton = (t: GameType, label: React.ReactNode, key: string) => {
    const active =
      type?.kind === t.kind &&
      (t.kind !== 'farbe' || (type.kind === 'farbe' && type.trump === t.trump));
    return (
      <button key={key} className={`chip ${active ? 'active' : ''}`} onClick={() => setType(t)}>
        {label}
      </button>
    );
  };

  return (
    <div className="panel">
      <p className="panel-text">
        {hand ? 'Welches Handspiel sagst du an?' : 'Welches Spiel sagst du an?'}
      </p>
      <div className="chips">
        {SUITS.map((s) =>
          typeButton(
            { kind: 'farbe', trump: s },
            <>
              <SuitIcon suit={s} deck={deck} /> {SUIT_NAME[deck][s]}
            </>,
            s,
          ),
        )}
        {typeButton({ kind: 'grand' }, 'Grand', 'grand')}
        {typeButton({ kind: 'null' }, 'Null', 'null')}
      </div>
      {type && (
        <div className="chips small">
          {(type.kind === 'null' || hand) && (
            <label className="toggle">
              <input
                type="checkbox"
                checked={ouvert}
                onChange={(e) => setOuvert(e.target.checked)}
              />{' '}
              Ouvert
            </label>
          )}
          {hand && type.kind !== 'null' && !ouvert && (
            <>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={schneider || schwarz}
                  onChange={(e) => setSchneider(e.target.checked)}
                />{' '}
                Schneider angesagt
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={schwarz}
                  onChange={(e) => setSchwarz(e.target.checked)}
                />{' '}
                Schwarz angesagt
              </label>
            </>
          )}
        </div>
      )}
      {decl && preview && (
        <p className={`panel-text preview ${preview.value < bid ? 'warn' : ''}`}>
          {declarationName(decl)}: {preview.text}
          {!allowed &&
            type?.kind === 'null' &&
            ` · Nicht ansagbar, der Nullwert liegt unter deinem Reizwert ${bid}.`}
          {allowed &&
            preview.value < bid &&
            ` · Achtung: unter deinem Reizwert ${bid}. Ohne Schneider wäre das Spiel überreizt.`}
        </p>
      )}
      <div className="panel-buttons">
        {onBack && (
          <button className="btn" onClick={onBack}>
            Zurück
          </button>
        )}
        <button
          className="btn primary"
          disabled={!decl || !allowed}
          onClick={() => decl && act({ type: 'ansagen', seat: 0, declaration: decl })}
        >
          Ansagen
        </button>
      </div>
    </div>
  );
}

function previewValue(d: Declaration, known: readonly Card[]): { value: number; text: string } {
  if (d.type.kind === 'null') {
    const v = nullValue(d);
    return { value: v, text: `Wert ${v}` };
  }
  const sp = spitzen(known, d.type);
  let m = sp.count + 1;
  if (d.hand) m++;
  if (d.schneiderAngesagt) m += 2;
  if (d.schwarzAngesagt) m += 2;
  if (d.ouvert) m++;
  const v = m * baseValue(d.type);
  return {
    value: v,
    text: `${sp.mit ? 'mit' : 'ohne'} ${sp.count}, Wert ${d.hand ? 'voraussichtlich ' : ''}${v}`,
  };
}
