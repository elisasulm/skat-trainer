/** Spielliste wie auf Papier: laufende Summen je Spieler, Spiel und Wert. */
import { declarationName } from '../../engine/explain';
import { sheetStats, totals, type ScoreSheet } from '../../engine/sheet';

export function gameLabel(e: ScoreSheet['entries'][number]): string {
  const r = e.result;
  if (r.kind === 'eingepasst') return 'eingepasst';
  if (r.kind === 'ramsch') return 'Ramsch';
  return `${declarationName(r.declaration)}${r.kontra === 2 ? ' (Re)' : r.kontra === 1 ? ' (Kontra)' : ''}`;
}

export function SheetView({
  sheet,
  names,
  onClose,
}: {
  sheet: ScoreSheet;
  names: [string, string, string];
  onClose: () => void;
}) {
  const running: [number, number, number] = [0, 0, 0];
  const stats = sheetStats(sheet);
  const sum = totals(sheet);
  const best = Math.max(...sum);
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        className="dialog paper sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Spielliste"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>Spielliste</h2>
        <p className="muted">
          Seeger-Fabian ·{' '}
          {sheet.length
            ? `${sheet.entries.length} von ${sheet.length} Spielen`
            : `${sheet.entries.length} Spiele, freies Spiel`}
          {sheet.bockQueue > 0 && ` · noch ${sheet.bockQueue} Bock-Spiele`}
        </p>
        <div className="sheet-scroll">
          <table className="sheet-table">
            <thead>
              <tr>
                <th>Nr.</th>
                <th>Spiel</th>
                {names.map((n) => (
                  <th key={n}>{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sheet.entries.map((e) => {
                e.scores.forEach((s, i) => (running[i as 0 | 1 | 2] += s));
                const r = e.result;
                const declarer = r.kind === 'normal' ? r.declarer : -1;
                return (
                  <tr key={e.number} className={e.bock ? 'bock' : ''}>
                    <td>{e.number}</td>
                    <td className="game-cell">
                      {gameLabel(e)}
                      {r.kind === 'normal' && (
                        <span className={r.won ? 'plus' : 'minus'}>
                          {' '}
                          {r.won ? r.value : `−${r.value}`}
                        </span>
                      )}
                      {e.bock && <span className="tag">Bock</span>}
                    </td>
                    {running.map((v, i) => (
                      <td
                        key={i}
                        className={i === declarer || e.scores[i] !== 0 ? 'changed' : 'unchanged'}
                      >
                        {e.scores[i] !== 0 ? v : '·'}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Summe</td>
                {sum.map((s, i) => (
                  <td key={i} className={s === best && sheet.entries.length > 0 ? 'leader' : ''}>
                    {s}
                  </td>
                ))}
              </tr>
              <tr className="muted">
                <td colSpan={2}>gewonnen / verloren</td>
                {stats.map((s, i) => (
                  <td key={i}>
                    {s.won} / {s.lost}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="note small">
          Gewonnen: Spielwert + 50. Verloren: −2 × Spielwert − 50, die Gegenspieler erhalten je 40.
        </p>
        <div className="panel-buttons">
          <button className="btn primary" onClick={onClose}>
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
