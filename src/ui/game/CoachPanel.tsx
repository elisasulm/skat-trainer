/**
 * Trainer-Box: Tipp mit Begründung, Lexikon zum Antippen und der Verlauf des Spiels.
 * Am Laptop als Seitenleiste, am Handy als kompakte Karte über deiner Hand.
 */
import { useEffect, useRef, useState } from 'react';
import { GLOSSARY, type LogEntry } from '../../engine/coach';
import type { GameAction } from '../../engine/game';
import { GlossaryDialog } from './GlossaryDialog';
import { CheatSheet } from './CheatSheet';
import { LinkedText } from './LinkedText';
import type { Coach } from './useCoach';
import type { DeckStyle } from '../cards/suits';

interface Props {
  coach: Coach;
  /** Tipp ausführen (nur, wenn du gerade dran bist). */
  onApply?: (a: GameAction) => void;
  deck?: DeckStyle;
}

export function CoachPanel({ coach, onApply, deck }: Props) {
  const { tip, log, judgements, naming } = coach;
  // Am Handy ist wenig Platz: Begründung zuerst eingeklappt.
  const [whyOpen, setWhyOpen] = useState(
    () => typeof window === 'undefined' || !window.matchMedia?.('(max-width: 700px)').matches,
  );
  const [term, setTerm] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [lexikon, setLexikon] = useState(false);
  const [spick, setSpick] = useState(false);
  const showTerm = (t: string) => setTerm((cur) => (cur === t ? null : t));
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
    if (e.kind === 'phase') return 'log-phase';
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
            <strong className="coach-headline">
              <LinkedText text={tip.headline} onTerm={showTerm} />
            </strong>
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
                <li key={w}>
                  <LinkedText text={w} onTerm={showTerm} />
                </li>
              ))}
            </ul>
          )}
          <div className="coach-actions">
            {tip.terms?.map((t) =>
              GLOSSARY[t] ? (
                <button
                  key={t}
                  className={`term-chip ${term === t ? 'on' : ''}`}
                  onClick={() => showTerm(t)}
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
        </div>
      )}

      {term && (
        <p className="term-text" role="status">
          <strong>{term}:</strong> {GLOSSARY[term]}{' '}
          <button className="link-btn" onClick={() => setTerm(null)}>
            schließen
          </button>
        </p>
      )}

      {coach.score && <p className="coach-score">{coach.score}</p>}

      {log.length > 0 && (
        <div className="coach-log-wrap">
          <div className="coach-log-head">
            <span>Verlauf</span>
            <span className="coach-log-tools">
              <button className="link-btn" onClick={() => setSpick(true)}>
                Spickzettel
              </button>
              <button className="link-btn" onClick={() => setLexikon(true)}>
                Lexikon
              </button>
              <button className="link-btn coach-expand" onClick={() => setExpanded((v) => !v)}>
                {expanded ? 'kleiner' : 'alles zeigen'}
              </button>
            </span>
          </div>
          <ol className="coach-log" ref={logRef} aria-live="polite">
            {log.map((e) => (
              <li key={`${e.index}-${e.kind}`} className={entryClass(e)}>
                <LinkedText text={entryText(e)} onTerm={showTerm} />
              </li>
            ))}
          </ol>
        </div>
      )}
      {spick && <CheatSheet onClose={() => setSpick(false)} deck={deck} />}
      {lexikon && <GlossaryDialog onClose={() => setLexikon(false)} focus={term ?? undefined} />}
    </aside>
  );
}
