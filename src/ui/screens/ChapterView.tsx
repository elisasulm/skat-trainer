/**
 * Ein Kapitel aus „Skat in kleinen Schritten“: Seite für Seite, mit Quiz und Kartenübungen.
 */
import { useState } from 'react';
import { cardKey, cards, containsCard, sameCard } from '../../engine/cards';
import type { Card } from '../../engine/types';
import type { Chapter, Step } from '../../lessons/chapters';
import { correctCards, winningCard } from '../../lessons/exercise';
import { GLOSSARY } from '../../engine/coach';
import { LinkedText } from '../game/LinkedText';
import { CardFace } from '../cards/Card';
import type { DeckStyle } from '../cards/suits';
import { Marble } from '../table/Decor';
import { Hand } from '../table/TableParts';

interface Props {
  chapter: Chapter;
  number: number;
  deck: DeckStyle;
  onDone: () => void;
  onBack: () => void;
}

/** Antwort auf die aktuelle Seite: gewählte Option oder Karte. */
type Answer = { option: number } | { card: Card } | null;

export function ChapterView({ chapter, number, deck, onDone, onBack }: Props) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<Answer>(null);
  const [term, setTerm] = useState<string | null>(null);
  const step = chapter.steps[index]!;
  const last = index === chapter.steps.length - 1;
  const needsAnswer = step.kind !== 'text';
  const correct = isCorrect(step, answer);

  const next = () => {
    setAnswer(null);
    setTerm(null);
    if (last) onDone();
    else setIndex(index + 1);
  };

  return (
    <div className="chapter-screen">
      <Marble calm />
      <div className="chapter-content paper">
        <header className="chapter-head">
          <button className="link-btn" onClick={onBack}>
            ← Übersicht
          </button>
          <span className="muted small">
            Kapitel {number}: {chapter.title}
          </span>
        </header>
        <div className="step-dots" aria-label={`Seite ${index + 1} von ${chapter.steps.length}`}>
          {chapter.steps.map((_, i) => (
            <span
              key={i}
              className={`dot ${i < index ? 'done' : ''} ${i === index ? 'now' : ''}`}
            />
          ))}
        </div>

        <h2>{step.title}</h2>
        <StepBody step={step} deck={deck} answer={answer} setAnswer={setAnswer} onTerm={setTerm} />
        {term && (
          <p className="term-text" role="status">
            <strong>{term}:</strong> {GLOSSARY[term]}{' '}
            <button className="link-btn" onClick={() => setTerm(null)}>
              schließen
            </button>
          </p>
        )}

        {needsAnswer && answer && (
          <div className={`feedback ${correct ? 'right' : 'wrong'}`} role="status">
            <strong>{correct ? 'Richtig!' : 'Nicht ganz.'}</strong> {explainOf(step)}
          </div>
        )}

        <div className="panel-buttons">
          {index > 0 && (
            <button
              className="btn"
              onClick={() => {
                setAnswer(null);
                setIndex(index - 1);
              }}
            >
              Zurück
            </button>
          )}
          {needsAnswer && answer && !correct && (
            <button className="btn" onClick={() => setAnswer(null)}>
              Nochmal
            </button>
          )}
          <button className="btn primary" disabled={needsAnswer && !answer} onClick={next}>
            {last ? 'Kapitel abschließen' : 'Weiter'}
          </button>
        </div>
      </div>
    </div>
  );
}

function isCorrect(step: Step, answer: Answer): boolean {
  if (!answer) return false;
  if (step.kind === 'quiz') return 'option' in answer && answer.option === step.answer;
  if (step.kind === 'karte')
    return 'card' in answer && containsCard(correctCards(step), answer.card);
  if (step.kind === 'stich') return 'card' in answer && sameCard(winningCard(step), answer.card);
  return true;
}

function explainOf(step: Step): string {
  return step.kind === 'text' ? '' : step.explain;
}

function CardRow({
  list,
  deck,
  label,
}: {
  list: readonly Card[];
  deck: DeckStyle;
  label?: string;
}) {
  return (
    <div className="lesson-cards" aria-label={label}>
      {list.map((c) => (
        <CardFace key={cardKey(c)} card={c} deck={deck} className="card lesson-card" />
      ))}
    </div>
  );
}

function StepBody({
  step,
  deck,
  answer,
  setAnswer,
  onTerm,
}: {
  step: Step;
  deck: DeckStyle;
  answer: Answer;
  setAnswer: (a: Answer) => void;
  onTerm: (t: string) => void;
}) {
  switch (step.kind) {
    case 'text':
      return (
        <>
          {step.cards && <CardRow list={cards(step.cards)} deck={deck} />}
          {step.body.map((p) => (
            <p key={p} className="lesson-text">
              <LinkedText text={p} onTerm={onTerm} />
            </p>
          ))}
        </>
      );
    case 'quiz':
      return (
        <>
          <p className="lesson-question">{step.question}</p>
          {step.cards && <CardRow list={cards(step.cards)} deck={deck} />}
          <div className="quiz-options">
            {step.options.map((o, i) => {
              const chosen = answer && 'option' in answer && answer.option === i;
              const state = answer ? (i === step.answer ? 'right' : chosen ? 'wrong' : '') : '';
              return (
                <button
                  key={o}
                  className={`quiz-option ${state}`}
                  disabled={Boolean(answer)}
                  onClick={() => setAnswer({ option: i })}
                >
                  {o}
                </button>
              );
            })}
          </div>
        </>
      );
    case 'karte': {
      const hand = cards(step.hand);
      const picked = answer && 'card' in answer ? answer.card : undefined;
      return (
        <>
          <p className="lesson-question">{step.question}</p>
          <p className="muted small">Im Stich:</p>
          <CardRow list={cards(step.trick)} deck={deck} label="Im Stich" />
          <p className="muted small">Deine Karten (tippe eine an):</p>
          <div className={`lesson-hand ${answer && !isCorrect(step, answer) ? 'wrong' : ''}`}>
            <Hand
              cards={hand}
              deck={deck}
              type={step.game}
              playable={answer ? undefined : hand}
              selected={picked ? [picked] : []}
              hint={answer ? correctCards(step) : []}
              onPick={(c) => setAnswer({ card: c })}
            />
          </div>
        </>
      );
    }
    case 'stich': {
      const trick = cards(step.trick);
      const picked = answer && 'card' in answer ? answer.card : undefined;
      const winner = winningCard(step);
      return (
        <>
          <p className="lesson-question">{step.question}</p>
          <div className="lesson-cards">
            {trick.map((c, i) => (
              <button
                key={cardKey(c)}
                className={`lesson-pick ${picked && sameCard(picked, c) ? 'chosen' : ''} ${answer && sameCard(winner, c) ? 'winner' : ''}`}
                disabled={Boolean(answer)}
                onClick={() => setAnswer({ card: c })}
              >
                {i === 0 && <span className="lead-tag">ausgespielt</span>}
                <CardFace card={c} deck={deck} className="card lesson-card" />
              </button>
            ))}
          </div>
        </>
      );
    }
  }
}
