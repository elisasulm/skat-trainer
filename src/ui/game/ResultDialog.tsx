/** Ergebnis eines Spiels: wer hat gewonnen, wie setzt sich der Wert zusammen, Punkte der Liste. */
import { cardKey, sumPoints } from '../../engine/cards';
import { declarationName, explainResult } from '../../engine/explain';
import type { GameState } from '../../engine/game';
import type { SheetEntry } from '../../engine/sheet';
import { CardFace } from '../cards/Card';
import type { DeckStyle } from '../cards/suits';

interface Props {
  game: GameState;
  entry: SheetEntry;
  names: [string, string, string];
  deck: DeckStyle;
  finished: boolean;
  onNext: () => void;
  onShowSheet: () => void;
  /** Ausführliche Rechnung für Einsteiger (Lernmodus). */
  explanation?: string[];
}

export function ResultDialog({
  game,
  entry,
  names,
  deck,
  finished,
  onNext,
  onShowSheet,
  explanation,
}: Props) {
  const r = game.result!;
  let title: string;
  let body: React.ReactNode;

  if (r.kind === 'eingepasst') {
    title = 'Eingepasst';
    body = <p>Alle haben gepasst. Das Spiel wird nicht gewertet, der nächste gibt.</p>;
  } else if (r.kind === 'ramsch') {
    title = 'Ramsch';
    body = (
      <>
        <p>Wer die meisten Augen hat, bekommt sie als Minuspunkte.</p>
        <ul className="plain">
          {r.points.map((p, i) => (
            <li key={i}>
              {names[i]}: {p} Augen, {r.tricks[i]} Stiche{r.tricks[i] === 0 ? ' (Jungfrau)' : ''}
            </li>
          ))}
        </ul>
      </>
    );
  } else {
    const you = r.declarer === 0;
    const ex = explainResult({
      declaration: r.declaration,
      declarerCards: [...game.initialHands[r.declarer]!, ...game.skat],
      bid: r.bid,
      declarerPoints: r.declarerPoints,
      declarerTricks: game.tricks.filter((t) => t.winner === r.declarer).length,
      totalTricks: game.tricks.length,
    });
    const who = you ? 'Du' : names[r.declarer];
    title = r.won ? (you ? 'Gewonnen!' : `${who} gewinnt`) : you ? 'Verloren' : `${who} verliert`;
    const isNull = r.declaration.type.kind === 'null';
    body = (
      <>
        <p className="result-game">
          {declarationName(r.declaration)} · gereizt bis {r.bid}
          {r.kontra === 1 && ' · Kontra'}
          {r.kontra === 2 && ' · Kontra und Re'}
          {entry.bock && ' · Bock'}
        </p>
        {!isNull && (
          <p className="result-points">
            <span>
              {you ? 'Deine' : `${who}s`} Augen: <strong>{r.declarerPoints}</strong>
            </span>
            <span>Gegenspieler: {120 - r.declarerPoints}</span>
          </p>
        )}
        <p className="formula">{ex.formula}</p>
        {ex.notes.map((n) => (
          <p key={n} className="note">
            {n}
          </p>
        ))}
        <div className="result-skat">
          <span>{r.declaration.hand ? 'Skat' : 'Gedrückt'}:</span>
          {(game.pushed ?? game.skat).map((c) => (
            <CardFace key={cardKey(c)} card={c} deck={deck} className="card card-mini" />
          ))}
          <span className="muted">({sumPoints(game.pushed ?? game.skat)} Augen)</span>
        </div>
      </>
    );
  }

  return (
    <div className="dialog-backdrop">
      <div className="dialog paper" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <h2 id="result-title">{title}</h2>
        {body}
        {explanation && explanation.length > 0 && (
          <details className="result-explain" open>
            <summary>So wird gerechnet</summary>
            <ol>
              {explanation.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ol>
          </details>
        )}
        <table className="score-mini">
          <tbody>
            <tr>
              {names.map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
            <tr>
              {entry.scores.map((s, i) => (
                <td key={i} className={s > 0 ? 'plus' : s < 0 ? 'minus' : ''}>
                  {s > 0 ? `+${s}` : s}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <div className="panel-buttons">
          <button className="btn" onClick={onShowSheet}>
            Spielliste
          </button>
          {!finished && (
            <button className="btn primary" autoFocus onClick={onNext}>
              Nächstes Spiel
            </button>
          )}
        </div>
        {finished && (
          <p className="note">Die Liste ist zu Ende. In der Spielliste siehst du die Auswertung.</p>
        )}
      </div>
    </div>
  );
}
