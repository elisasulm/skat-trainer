/** Text, in dem Fachbegriffe antippbar sind (öffnen die Erklärung aus dem Lexikon). */
import { findTerms } from '../../engine/coach';

export function LinkedText({ text, onTerm }: { text: string; onTerm: (term: string) => void }) {
  return (
    <>
      {findTerms(text).map((p, i) =>
        p.term ? (
          <button
            key={i}
            type="button"
            className="term-link"
            onClick={() => onTerm(p.term!)}
            title={`Was heißt „${p.term}“?`}
          >
            {p.text}
          </button>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}
