/** Einstellungen: Lernmodus, Blatt, Tempo, Tisch, Farbschema, Name. */
import { parseCard } from '../../engine/cards';
import { CardFace } from '../cards/Card';
import type { DeckStyle } from '../cards/suits';
import type { CoachMode } from '../../engine/coach';
import type { Settings, Tempo, Theme } from '../settings';

const DECKS: { id: DeckStyle; name: string; hint: string }[] = [
  { id: 'franz', name: 'Französisch', hint: 'Kreuz, Pik, Herz, Karo in Schwarz und Rot' },
  { id: 'turnier', name: 'Turnierbild', hint: 'Französische Symbole, deutsche Farben' },
  { id: 'deutsch', name: 'Deutsch', hint: 'Eichel, Grün, Rot, Schellen' },
];

const LEARN_MODES: [CoachMode, string, string][] = [
  [
    'alles',
    'Alles erklären',
    'Tipp vor jedem deiner Züge, Rückmeldung danach und Kommentare zu den Zügen der anderen.',
  ],
  [
    'tipps',
    'Nur Tipps',
    'Tipp vor jedem deiner Züge und Rückmeldung danach, ohne Kommentare zu den anderen.',
  ],
  ['aus', 'Aus', 'Du spielst ganz ohne Hilfe.'],
];

const SAMPLE = ['♣B', '♠A', '♥10', '♦K'].map(parseCard);

export function SettingsScreen({
  settings,
  onChange,
  onBack,
}: {
  settings: Settings;
  onChange: (s: Settings) => void;
  onBack: () => void;
}) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...settings, [k]: v });
  return (
    <div className="settings-screen">
      <div className="paper card-section">
        <h2>Einstellungen</h2>

        <h3>Lernmodus</h3>
        <div className="chips">
          {LEARN_MODES.map(([m, label]) => (
            <button
              key={m}
              className={`chip ${settings.lernmodus === m ? 'active' : ''}`}
              onClick={() => set('lernmodus', m)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="muted small">{LEARN_MODES.find(([m]) => m === settings.lernmodus)?.[2]}</p>

        <h3>Kartenblatt</h3>
        <div className="deck-grid">
          {DECKS.map((d) => (
            <button
              key={d.id}
              className={`deck-option ${settings.deck === d.id ? 'chosen' : ''}`}
              onClick={() => set('deck', d.id)}
            >
              <span className="deck-sample">
                {SAMPLE.map((c) => (
                  <CardFace key={c.suit + c.rank} card={c} deck={d.id} className="card card-mini" />
                ))}
              </span>
              <strong>{d.name}</strong>
              <span className="muted small">{d.hint}</span>
            </button>
          ))}
        </div>

        <h3>Tempo der Computergegner</h3>
        <div className="chips">
          {(['langsam', 'normal', 'schnell'] as Tempo[]).map((t) => (
            <button
              key={t}
              className={`chip ${settings.tempo === t ? 'active' : ''}`}
              onClick={() => set('tempo', t)}
            >
              {t[0]!.toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        <h3>Tisch</h3>
        <label className="toggle">
          <input
            type="checkbox"
            checked={settings.ruhigerTisch}
            onChange={(e) => set('ruhigerTisch', e.target.checked)}
          />
          Ruhiger Tisch (ohne Gläser und Snacks)
        </label>

        <h3>Farbschema</h3>
        <div className="chips">
          {(
            [
              ['auto', 'Wie das Gerät'],
              ['hell', 'Sonnig'],
              ['dunkel', 'Abend'],
            ] as [Theme, string][]
          ).map(([t, label]) => (
            <button
              key={t}
              className={`chip ${settings.theme === t ? 'active' : ''}`}
              onClick={() => set('theme', t)}
            >
              {label}
            </button>
          ))}
        </div>

        <h3>Dein Name in der Liste</h3>
        <input
          className="text-input"
          value={settings.playerName}
          maxLength={14}
          onChange={(e) => set('playerName', e.target.value || 'Du')}
        />

        <div className="panel-buttons">
          <button className="btn primary" onClick={onBack}>
            Fertig
          </button>
        </div>
      </div>
    </div>
  );
}
