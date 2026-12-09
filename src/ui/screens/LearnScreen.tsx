/**
 * Lernbereich: Kapitel „Skat in kleinen Schritten“ und vorbereitete Lernspiele.
 */
import { CHAPTERS } from '../../lessons/chapters';
import { LEARNING_GAMES, type LearningGame } from '../../lessons/learningGames';
import type { LearnProgress } from '../../storage/db';
import { useState } from 'react';
import { GlossaryDialog } from '../game/GlossaryDialog';
import { CheatSheet } from '../game/CheatSheet';
import { Marble } from '../table/Decor';
import type { DeckStyle } from '../cards/suits';

interface Props {
  progress: LearnProgress;
  onOpenChapter: (index: number) => void;
  onPlay: (g: LearningGame) => void;
  onBack: () => void;
  deck?: DeckStyle;
}

export function LearnScreen({ progress, onOpenChapter, onPlay, onBack, deck }: Props) {
  const nextChapter = CHAPTERS.findIndex((c) => !progress.chapters.includes(c.id));
  const allDone = nextChapter === -1;
  const [lexikon, setLexikon] = useState(false);
  const [spick, setSpick] = useState(false);
  return (
    <div className="start-screen">
      <Marble calm />
      <div className="start-content">
        <header className="start-header">
          <h1>Skat lernen</h1>
          <p>In kleinen Schritten, ohne Vorwissen. Jedes Kapitel dauert nur ein paar Minuten.</p>
        </header>

        <section className="paper card-section">
          <h2>Skat in kleinen Schritten</h2>
          <ol className="chapter-list">
            {CHAPTERS.map((c, i) => {
              const done = progress.chapters.includes(c.id);
              return (
                <li key={c.id}>
                  <button
                    className={`chapter-item ${done ? 'done' : ''} ${i === nextChapter ? 'next' : ''}`}
                    onClick={() => onOpenChapter(i)}
                  >
                    <span className="chapter-num" aria-hidden>
                      {done ? '✓' : i + 1}
                    </span>
                    <span className="chapter-text">
                      <strong>{c.title}</strong>
                      <span className="muted small">{c.summary}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="paper card-section">
          <h2>Lernspiele</h2>
          <p className="muted small">
            {allDone
              ? 'Jetzt am Tisch ausprobieren. Der Trainer erklärt dir jeden Zug.'
              : 'Tipp: Lies zuerst die Kapitel. Du kannst aber auch gleich losspielen, der Trainer hilft dir.'}
          </p>
          <div className="learn-games">
            {LEARNING_GAMES.map((g) => (
              <button key={g.id} className="chapter-item" onClick={() => onPlay(g)}>
                <span className="chapter-num" aria-hidden>
                  {progress.games.includes(g.id) ? '✓' : '▶'}
                </span>
                <span className="chapter-text">
                  <strong>{g.title}</strong>
                  <span className="muted small">{g.description}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <button className="btn wide" onClick={() => setSpick(true)}>
          Spickzettel: Kartenwerte und Reizformel
        </button>

        <button className="btn wide" onClick={() => setLexikon(true)}>
          Lexikon: alle Begriffe und der Sinn des Spiels
        </button>

        <button className="btn ghost wide" onClick={onBack}>
          Zurück zum Start
        </button>
      </div>
      {spick && <CheatSheet onClose={() => setSpick(false)} deck={deck} />}
      {lexikon && <GlossaryDialog onClose={() => setLexikon(false)} />}
    </div>
  );
}
