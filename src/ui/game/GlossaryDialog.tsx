/** Lexikon: der Sinn des Spiels in fünf Sätzen und alle Begriffe von A bis Z. */
import { useState } from 'react';
import { GAME_IN_BRIEF, GLOSSARY } from '../../engine/coach';

export function GlossaryDialog({ onClose, focus }: { onClose: () => void; focus?: string }) {
  const [query, setQuery] = useState('');
  const terms = Object.keys(GLOSSARY)
    .sort((a, b) => a.localeCompare(b, 'de'))
    .filter((t) => (t + ' ' + GLOSSARY[t]).toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        className="dialog paper glossary"
        role="dialog"
        aria-modal="true"
        aria-labelledby="glossary-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="glossary-title">Skat-Lexikon</h2>
        <h3>Worum geht es beim Skat?</h3>
        <ol className="brief">
          {GAME_IN_BRIEF.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <h3>Begriffe</h3>
        <input
          className="text-input"
          placeholder="Begriff suchen …"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Begriff suchen"
        />
        <dl className="glossary-list">
          {terms.map((t) => (
            <div key={t} className={t === focus ? 'focus' : ''}>
              <dt>{t}</dt>
              <dd>{GLOSSARY[t]}</dd>
            </div>
          ))}
        </dl>
        <div className="panel-buttons">
          <button className="btn primary" onClick={onClose} autoFocus>
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
