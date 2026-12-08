/**
 * Trainer-Box: Tipp mit Begründung, Lexikon zum Antippen und der Verlauf des Spiels.
 * Am Laptop als Seitenleiste, am Handy als kompakte Karte über deiner Hand.
 */
import { useEffect, useRef, useState } from 'react';
import { GLOSSARY, type LogEntry } from '../../engine/coach';
import type { GameAction } from '../../engine/game';
import type { Coach } from './useCoach';

interface Props {
  coach: Coach;
  /** Tipp ausführen (nur, wenn du gerade dran bist). */
  onApply?: (a: GameAction) => void;
}

export function CoachPanel({ coach, onApply }: Props) {
  const { tip, log, judgements, naming } = coach;
  // Am Handy ist wenig Platz: Begründung zuerst eingeklappt.
  const [whyOpen, setWhyOpen] = useState(
    () => typeof window === 'undefined' || !window.matchMedia?.('(max-width: 700px)').matches,
  );
  const [term, setTerm] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);

  // Neueste Einträge sichtbar halten
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log.length, judgements]);

  if (coach.mode === 'aus') return null;

  const entryText = (e: LogEntry) => {
    if (e.kind !== 'karte') return e.text;
    const j = judgements[e.index];
    const played = `Du spielst ${naming.akk(e.card)}.`;
    return j ? `${played} ${j.text}` : `${played} …`;
  };
  const entryClass = (e: LogEntry) => {
    if (e.kind === 'karte') return `log-mine verdict-${judgements[e.index]?.verdict ?? 'offen'}`;
    if (e.kind === 'eigene') return `log-mine ${e.followedTip ? 'verdict-gut' : 'verdict-ok'}`;
    if (e.kind === 'stich') return `log-trick ${e.mine ? 'mine' : ''}`;
    return 'log-comment';
  };

  return (
    <aside className={`coach ${expanded ? 'expanded' : ''}`} aria-label="Trainer">
      {tip && (
        <div className="coach-tip">
          <div className="coach-tip-head">
            <span className="coach-badge" aria-hidden>
              💡
            </span>
            <strong className="coach-headline">{tip.headline}</strong>
            <button
              className="link-btn"
              onClick={() => setWhyOpen((v) => !v)}
              aria-expanded={whyOpen}
            >
              {whyOpen ? 'weniger' : 'Warum?'}
            </button>
          </div>
          {whyOpen && tip.why.length > 0 && (
            <ul className="coach-why">
              {tip.why.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <div className="coach-actions">
            {tip.terms?.map((t) =>
              GLOSSARY[t] ? (
                <button
                  key={t}
                  className={`term-chip ${term === t ? 'on' : ''}`}
                  onClick={() => setTerm(term === t ? null : t)}
                >
                  {t}
                </button>
              ) : null,
            )}
            {tip.action && onApply && (
              <button
                className="btn small primary coach-apply"
                onClick={() => onApply(tip.action!)}
              >
                So machen
              </button>
            )}
          </div>
          {term && (
            <p className="term-text">
              <strong>{term}:</strong> {GLOSSARY[term]}
            </p>
          )}
        </div>
      )}

      {log.length > 0 && (
        <div className="coach-log-wrap">
          <div className="coach-log-head">
            <span>Verlauf</span>
            <button className="link-btn coach-expand" onClick={() => setExpanded((v) => !v)}>
              {expanded ? 'kleiner' : 'alles zeigen'}
            </button>
          </div>
          <ol className="coach-log" ref={logRef} aria-live="polite">
            {log.map((e) => (
              <li key={`${e.index}-${e.kind}`} className={entryClass(e)}>
                {entryText(e)}
              </li>
            ))}
          </ol>
        </div>
      )}
    </aside>
  );
}
