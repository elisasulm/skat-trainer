/**
 * Spickzettel: welche Karte wie viel zählt, welche Spielart welchen Grundwert hat
 * und wie man beim Reizen auf seine Zahl kommt. Mit einem kleinen Rechner zum Ausprobieren.
 */
import { useEffect, useRef, useState } from 'react';
import {
  CARD_VALUE_ROWS,
  GAME_LABEL,
  NULL_ROWS,
  calcValue,
  highestBidFor,
  maxSpitzen,
  reizwertRows,
  type CalcGame,
  type CalcInput,
} from '../../engine/coach';
import { BASE_VALUE } from '../../engine/gameValue';
import type { Card } from '../../engine/types';
import { CardFace, rankName } from '../cards/Card';
import type { DeckStyle } from '../cards/suits';

const GAMES: readonly CalcGame[] = ['karo', 'herz', 'pik', 'kreuz', 'grand'];

const KREUZ_TRUMPS: readonly Card[] = [
  { suit: 'kreuz', rank: 'B' },
  { suit: 'pik', rank: 'B' },
  { suit: 'herz', rank: 'B' },
  { suit: 'karo', rank: 'B' },
  { suit: 'kreuz', rank: 'A' },
  { suit: 'kreuz', rank: '10' },
  { suit: 'kreuz', rank: 'K' },
  { suit: 'kreuz', rank: 'D' },
  { suit: 'kreuz', rank: '9' },
  { suit: 'kreuz', rank: '8' },
  { suit: 'kreuz', rank: '7' },
];

const START: CalcInput = {
  game: 'kreuz',
  mit: true,
  spitzen: 2,
  hand: false,
  schneider: false,
  schneiderAngesagt: false,
  schwarz: false,
  schwarzAngesagt: false,
  ouvert: false,
};

type Flag = 'hand' | 'schneider' | 'schneiderAngesagt' | 'schwarz' | 'schwarzAngesagt' | 'ouvert';
const FLAGS: readonly { key: Flag; label: string }[] = [
  { key: 'hand', label: 'Hand' },
  { key: 'schneider', label: 'Schneider' },
  { key: 'schneiderAngesagt', label: 'Schneider angesagt' },
  { key: 'schwarz', label: 'Schwarz' },
  { key: 'schwarzAngesagt', label: 'Schwarz angesagt' },
  { key: 'ouvert', label: 'Ouvert' },
];

export function CheatSheet({ onClose, deck = 'franz' }: { onClose: () => void; deck?: DeckStyle }) {
  const [raw, setRaw] = useState<CalcInput>(START);
  const calc = calcValue(raw);
  const i = calc.input;
  const max = maxSpitzen(i.game);
  const bid = highestBidFor(calc.value);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Fokus oben setzen, damit der Zettel am Anfang startet und nicht beim Schließen-Knopf.
  useEffect(() => dialogRef.current?.focus(), []);
  const set = (patch: Partial<CalcInput>) => setRaw((r) => ({ ...r, ...patch }));

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="dialog paper glossary cheatsheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cheat-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="cheat-title">Spickzettel: Werte und Reizen</h2>

        <section>
          <h3>1. Was jede Karte zählt (Augen)</h3>
          <p>
            Die Augen entscheiden, wer gewinnt: Der Alleinspieler braucht{' '}
            <strong>mindestens 61</strong> von 120 Augen. Jede Farbe hat dieselben Werte.
          </p>
          <table className="cheat-table">
            <thead>
              <tr>
                <th>Karte</th>
                <th></th>
                <th>Augen</th>
              </tr>
            </thead>
            <tbody>
              {CARD_VALUE_ROWS.map((r) => (
                <tr key={r.rank}>
                  <td className="cheat-card">
                    <CardFace
                      card={{ suit: 'herz', rank: r.rank }}
                      deck={deck}
                      className="card-mini"
                    />
                  </td>
                  <td>{rankName(r.rank, deck)}</td>
                  <td className="num">{r.points}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Eine Farbe zusammen</td>
                <td className="num">30</td>
              </tr>
              <tr>
                <td colSpan={2}>Alle vier Farben</td>
                <td className="num">120</td>
              </tr>
            </tfoot>
          </table>
          <p className="muted small">
            Merkhilfe: Ass 11, Zehn 10, König 4, Dame 3, Bube 2. Neun, Acht und Sieben zählen
            nichts. Die Zehn ist also mehr wert als der König!
          </p>
        </section>

        <section>
          <h3>2. Die Reihenfolge der Trümpfe</h3>
          <p>
            Die vier Buben sind immer die höchsten Trümpfe. Danach kommt die Trumpffarbe. Beispiel
            Kreuz als Trumpf, von hoch nach niedrig:
          </p>
          <div className="cheat-cards">
            {KREUZ_TRUMPS.map((c, n) => (
              <span key={n} className="cheat-trump">
                <CardFace card={c} deck={deck} className="card-mini" />
                <small>{n + 1}</small>
              </span>
            ))}
          </div>
          <p className="muted small">
            Im Grand sind nur die vier Buben Trumpf. Im Null gibt es keinen Trumpf.
          </p>
        </section>

        <section>
          <h3>3. Grundwerte der Spielarten</h3>
          <table className="cheat-table">
            <tbody>
              {GAMES.map((g) => (
                <tr key={g}>
                  <td>{GAME_LABEL[g]}</td>
                  <td className="num">{BASE_VALUE[g]}</td>
                </tr>
              ))}
              {NULL_ROWS.map((n) => (
                <tr key={n.label}>
                  <td>{n.label} (fester Wert)</td>
                  <td className="num">{n.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h3>4. So kommst du beim Reizen auf deine Zahl</h3>
          <p className="cheat-formula">Spielwert = Stufen × Grundwert</p>
          <ol className="brief">
            <li>
              <strong>Trumpf wählen:</strong> In welcher Farbe hast du die meisten und stärksten
              Karten? Das gibt den Grundwert (Kreuz 12, Pik 11, Herz 10, Karo 9, Grand 24).
            </li>
            <li>
              <strong>Spitzen zählen:</strong> Geh die Trumpf-Reihe von oben durch (Bild oben). Hast
              du den Kreuz-Buben, spielst du <em>mit</em>: zähle, wie viele Trümpfe du ohne Lücke
              von oben hast. Fehlt der Kreuz-Bube, spielst du <em>ohne</em>: zähle, wie viele von
              oben fehlen, bis dein erster Trumpf kommt.
            </li>
            <li>
              <strong>+1 für das Spiel.</strong> Diese Stufe gibt es immer.
            </li>
            <li>
              <strong>+1 für Hand</strong>, falls du den Skat nicht aufnimmst. Schneider, Schwarz
              und Ansagen kommen ebenfalls je +1 dazu, sind aber beim Reizen meist noch unsicher.
            </li>
            <li>
              <strong>Malnehmen:</strong> Stufen × Grundwert. Bis zu dieser Zahl darfst du reizen.
              Reizt jemand höher, passt du.
            </li>
          </ol>
          <div className="cheat-examples">
            <p>
              <strong>Beispiel 1:</strong> Du hast Kreuz-Bube und Pik-Bube, aber keinen Herz-Buben.
              Das ist „mit 2“. Mit Kreuz als Trumpf: (2 + 1) × 12 = <strong>36</strong>. Du kannst
              bis 36 mitgehen.
            </p>
            <p>
              <strong>Beispiel 2:</strong> Dein höchster Trumpf ist der Herz-Bube. Es fehlen Kreuz-
              und Pik-Bube, also „ohne 2“. Mit Herz als Trumpf: (2 + 1) × 10 = <strong>30</strong>.
            </p>
            <p>
              <strong>Beispiel 3:</strong> „mit 1“ in Karo: (1 + 1) × 9 = <strong>18</strong>. Das
              ist der kleinste Reizwert überhaupt.
            </p>
          </div>
          <p className="muted small">
            Vorsicht: Die Karten im Skat zählen bei den Spitzen mit. Liegt bei „ohne 2“ der
            Kreuz-Bube im Skat, wird daraus „mit 1“ und dein Spiel ist weniger wert. Hast du zu hoch
            gereizt, ist das Spiel <strong>überreizt</strong> und verloren. Reize darum lieber etwas
            vorsichtig.
          </p>
        </section>

        <section className="cheat-calc">
          <h3>5. Selbst ausrechnen</h3>
          <div className="chips small">
            {GAMES.map((g) => (
              <button
                key={g}
                className={'chip' + (i.game === g ? ' active' : '')}
                aria-pressed={i.game === g}
                onClick={() => set({ game: g, spitzen: Math.min(raw.spitzen, maxSpitzen(g)) })}
              >
                {GAME_LABEL[g]} ({BASE_VALUE[g]})
              </button>
            ))}
          </div>
          <div className="chips small">
            <button
              className={'chip' + (i.mit ? ' active' : '')}
              aria-pressed={i.mit}
              onClick={() => set({ mit: true })}
            >
              mit
            </button>
            <button
              className={'chip' + (!i.mit ? ' active' : '')}
              aria-pressed={!i.mit}
              onClick={() => set({ mit: false })}
            >
              ohne
            </button>
            <span className="cheat-stepper">
              <button
                className="chip"
                aria-label="eine Spitze weniger"
                disabled={i.spitzen <= 1}
                onClick={() => set({ spitzen: i.spitzen - 1 })}
              >
                −
              </button>
              <strong aria-live="polite">{i.spitzen}</strong>
              <button
                className="chip"
                aria-label="eine Spitze mehr"
                disabled={i.spitzen >= max}
                onClick={() => set({ spitzen: i.spitzen + 1 })}
              >
                +
              </button>
            </span>
          </div>
          <div className="chips small">
            {FLAGS.map((f) => (
              <label key={f.key} className="toggle">
                <input
                  type="checkbox"
                  checked={i[f.key]}
                  onChange={(e) => {
                    const on = e.target.checked;
                    // Ausschalten nimmt auch die Stufen weg, die diese voraussetzen.
                    if (on) set({ [f.key]: true });
                    else setRaw(() => turnOff({ ...i }, f.key));
                  }}
                />{' '}
                {f.label}
              </label>
            ))}
          </div>
          <ul className="cheat-steps">
            {calc.steps.map((s) => (
              <li key={s.label}>
                {s.label}: <strong>+{s.count}</strong>
              </li>
            ))}
          </ul>
          <p className="cheat-formula" aria-live="polite">
            {calc.formula}
          </p>
          <p>
            {GAME_LABEL[i.game]} {calc.steps[0]?.label} ist <strong>{calc.value}</strong> wert.{' '}
            {bid === calc.value
              ? `Du kannst bis ${bid} reizen.`
              : `Den Wert ${calc.value} gibt es nicht als Reizwert. Du kannst bis ${bid} reizen, das ist der nächstkleinere.`}
          </p>
        </section>

        <section>
          <h3>6. Alle Reizwerte und woher sie kommen</h3>
          <p className="muted small">
            Reizwerte sind genau die Zahlen, die ein Spiel wert sein kann. Darum gibt es zum
            Beispiel 18, 20, 22, 23, 24, aber keine 19 oder 21.
          </p>
          <table className="cheat-table cheat-bids">
            <tbody>
              {reizwertRows()
                .filter((r) => r.value <= 120)
                .map((r) => (
                  <tr key={r.value} className={r.value === bid ? 'focus' : ''}>
                    <td className="num">{r.value}</td>
                    <td>{r.ways.join(', ')}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="muted small">
            Die Reihe geht noch weiter (bis 264 für Grand ouvert mit 4). Solche Werte kommen beim
            Lernen kaum vor.
          </p>
        </section>

        <section>
          <h3>7. Was du am Ende bekommst</h3>
          <p>
            Gewinnst du als Alleinspieler, bekommst du den Spielwert plus 50 Punkte. Verlierst du,
            werden dir der doppelte Spielwert und 50 Punkte abgezogen, und jeder Gegenspieler
            bekommt 40 Punkte. So wird nach Seeger-Fabian gezählt. Beispiel: Kreuz mit 2 verloren
            ergibt −2 × 36 − 50 = −122.
          </p>
        </section>

        <div className="panel-buttons">
          <button className="btn primary" onClick={onClose}>
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}

/** Schaltet eine Stufe ab und alle, die sie voraussetzen. */
function turnOff(i: CalcInput, key: Flag): CalcInput {
  const needs: Record<Flag, Flag[]> = {
    hand: ['schneiderAngesagt', 'schwarzAngesagt', 'ouvert'],
    schneider: ['schneiderAngesagt', 'schwarz', 'schwarzAngesagt', 'ouvert'],
    schneiderAngesagt: ['schwarzAngesagt', 'ouvert'],
    schwarz: ['schwarzAngesagt', 'ouvert'],
    schwarzAngesagt: ['ouvert'],
    ouvert: [],
  };
  const out = { ...i, [key]: false };
  for (const k of needs[key]) out[k] = false;
  return out;
}
