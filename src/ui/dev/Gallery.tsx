/** Kartengalerie zur Sichtprüfung aller drei Blätter (erreichbar über ?galerie). */
import { ALL_CARDS } from '../../engine/cards';
import { CardBack, CardFace } from '../cards/Card';
import type { DeckStyle } from '../cards/suits';

export function Gallery() {
  const decks: DeckStyle[] = ['franz', 'turnier', 'deutsch'];
  return (
    <div style={{ padding: 16, background: '#e9e6df', minHeight: '100vh' }}>
      {decks.map((deck) => (
        <section key={deck}>
          <h2 style={{ fontFamily: 'Georgia, serif' }}>{deck}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 90px)', gap: 8 }}>
            {ALL_CARDS.map((c) => (
              <CardFace key={c.suit + c.rank} card={c} deck={deck} className="gallery-card" />
            ))}
          </div>
        </section>
      ))}
      <CardBack className="gallery-card" />
      <style>{`.gallery-card{width:90px;height:135px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))}`}</style>
    </div>
  );
}
