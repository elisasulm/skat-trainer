/** Startseite: weiterspielen oder eine neue Liste mit zwei Gegnern beginnen. */
import { useState } from 'react';
import { createSheet } from '../../engine/sheet';
import { CHAPTERS } from '../../lessons/chapters';
import type { RuleOptions } from '../../engine/types';
import type { StoredSheet } from '../../storage/db';
import { LEVEL_NAME, PERSONAS } from '../personas';
import type { Settings } from '../settings';
import { Avatar } from '../table/Avatar';
import { Marble } from '../table/Decor';

interface Props {
  settings: Settings;
  canResume: boolean;
  onResume: () => void;
  onStart: (s: StoredSheet) => void;
  onSettings: () => void;
  onLearn: () => void;
  /** Anzahl abgeschlossener Kapitel. */
  learnedChapters: number;
}

export function StartScreen({
  settings,
  canResume,
  onResume,
  onStart,
  onSettings,
  onLearn,
  learnedChapters,
}: Props) {
  const [chosen, setChosen] = useState<string[]>(['jo', 'hilde']);
  const [length, setLength] = useState<number | null>(36);
  const [rules, setRules] = useState<RuleOptions>(settings.rules);
  const [practice, setPractice] = useState(true);

  const toggle = (id: string) =>
    setChosen((c) =>
      c.includes(id) ? c.filter((x) => x !== id) : c.length < 2 ? [...c, id] : [c[1]!, id],
    );

  const start = () => {
    if (chosen.length !== 2) return;
    onStart({ sheet: createSheet(rules, length), opponents: [chosen[0]!, chosen[1]!], practice });
  };

  return (
    <div className="start-screen">
      <Marble calm={settings.ruhigerTisch} />
      <div className="start-content">
        <header className="start-header">
          <h1>Skat-Trainer</h1>
          <p>Skat lernen, üben und spielen. Nach der Internationalen Skatordnung.</p>
        </header>

        <button className="learn-card paper" onClick={onLearn}>
          <span className="learn-card-icon" aria-hidden>
            🎓
          </span>
          <span className="chapter-text">
            <strong>
              {learnedChapters === 0 ? 'Neu bei Skat? Hier anfangen!' : 'Skat lernen'}
            </strong>
            <span className="muted small">
              {learnedChapters === 0
                ? 'Die Regeln in kleinen Schritten, dann Lernspiele mit Erklärungen zu jedem Zug.'
                : `${learnedChapters} von ${CHAPTERS.length} Kapiteln geschafft. Weiter geht's!`}
            </span>
          </span>
        </button>

        {canResume && (
          <button className="btn primary wide" onClick={onResume}>
            Laufende Liste fortsetzen
          </button>
        )}

        <section className="paper card-section">
          <h2>Neue Liste</h2>
          <h3>Wähle zwei Gegner</h3>
          <div className="persona-grid">
            {PERSONAS.map((p) => (
              <button
                key={p.id}
                className={`persona ${chosen.includes(p.id) ? 'chosen' : ''}`}
                onClick={() => toggle(p.id)}
                aria-pressed={chosen.includes(p.id)}
              >
                <Avatar look={p.look} size={52} label={`Porträt von ${p.name}`} />
                <span className="persona-name">
                  {p.name} <span className="tag">{LEVEL_NAME[p.level]}</span>
                </span>
                <span className="persona-desc">{p.description}</span>
              </button>
            ))}
          </div>

          <h3>Länge</h3>
          <div className="chips">
            <button
              className={`chip ${length === 36 ? 'active' : ''}`}
              onClick={() => setLength(36)}
            >
              36 Spiele
            </button>
            <button
              className={`chip ${length === 12 ? 'active' : ''}`}
              onClick={() => setLength(12)}
            >
              12 Spiele
            </button>
            <button
              className={`chip ${length === null ? 'active' : ''}`}
              onClick={() => setLength(null)}
            >
              Freies Spiel
            </button>
          </div>

          <h3>Regeln</h3>
          <div className="toggles">
            <label className="toggle">
              <input
                type="checkbox"
                checked={rules.kontraRe}
                onChange={(e) => setRules({ ...rules, kontraRe: e.target.checked })}
              />
              Kontra und Re
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                checked={rules.ramsch}
                onChange={(e) => setRules({ ...rules, ramsch: e.target.checked })}
              />
              Ramsch statt Einpassen
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                checked={rules.bock}
                onChange={(e) => setRules({ ...rules, bock: e.target.checked })}
              />
              Bock-Runden
            </label>
            <label className="toggle">
              <input
                type="checkbox"
                checked={practice}
                onChange={(e) => setPractice(e.target.checked)}
              />
              Übungsmodus (Rückgängig erlaubt)
            </label>
          </div>

          <button className="btn primary wide" disabled={chosen.length !== 2} onClick={start}>
            Liste starten
          </button>
        </section>

        <button className="btn ghost wide" onClick={onSettings}>
          Einstellungen
        </button>
      </div>
    </div>
  );
}
