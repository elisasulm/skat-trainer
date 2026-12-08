/**
 * Eigene Farbsymbole als SVG (viewBox 0 0 100 100).
 * Französisch: Kreuz, Pik, Herz, Karo. Deutsch: Eichel, Grün (Blatt), Herz (Rot), Schellen.
 */
import type { Suit } from '../../engine/types';

export type DeckStyle = 'franz' | 'turnier' | 'deutsch';

/** Farben je Blatt. Turnierbild: französische Symbole mit deutschen Farben. */
export const SUIT_COLOR: Record<DeckStyle, Record<Suit, string>> = {
  franz: { kreuz: '#1d1d1f', pik: '#1d1d1f', herz: '#c62839', karo: '#c62839' },
  turnier: { kreuz: '#1d1d1f', pik: '#2e7d32', herz: '#c62839', karo: '#e39414' },
  deutsch: { kreuz: '#8a5a1c', pik: '#3c8a36', herz: '#c62839', karo: '#d99a16' },
};

export const SUIT_NAME: Record<DeckStyle, Record<Suit, string>> = {
  franz: { kreuz: 'Kreuz', pik: 'Pik', herz: 'Herz', karo: 'Karo' },
  turnier: { kreuz: 'Kreuz', pik: 'Pik', herz: 'Herz', karo: 'Karo' },
  deutsch: { kreuz: 'Eichel', pik: 'Grün', herz: 'Rot', karo: 'Schellen' },
};

const HEART =
  'M50 90 C22 68 5 50 5 31 C5 16 16 6 29 6 C39 6 46 12 50 20 C54 12 61 6 71 6 C84 6 95 16 95 31 C95 50 78 68 50 90Z';
const DIAMOND = 'M50 3 Q66 28 90 50 Q66 72 50 97 Q34 72 10 50 Q34 28 50 3Z';
const SPADE =
  'M50 4 C40 22 6 40 6 62 C6 76 17 85 29 85 C38 85 44 80 47 74 C46 84 42 91 34 96 L66 96 C58 91 54 84 53 74 C56 80 62 85 71 85 C83 85 94 76 94 62 C94 40 60 22 50 4Z';
const LEAF =
  'M50 97 L50 82 C22 74 8 50 12 18 C28 28 40 18 50 4 C60 18 72 28 88 18 C92 50 78 74 50 82Z';

/** Ein Farbsymbol, gezeichnet in einer 100×100-Box. */
export function SuitShape({ suit, deck, color }: { suit: Suit; deck: DeckStyle; color?: string }) {
  const c = color ?? SUIT_COLOR[deck][suit];
  if (deck === 'deutsch') {
    switch (suit) {
      case 'kreuz': // Eichel
        return (
          <g>
            <rect x="46" y="2" width="8" height="14" rx="3" fill="#5b3a14" />
            <ellipse cx="50" cy="64" rx="23" ry="31" fill={c} />
            <ellipse cx="43" cy="58" rx="6" ry="12" fill="#ffffff" opacity="0.25" />
            <path d="M22 46 Q50 10 78 46 Q50 56 22 46Z" fill="#5b3a14" />
            <path d="M30 40 L70 40 M34 32 L66 32" stroke="#8a6334" strokeWidth="3" />
          </g>
        );
      case 'pik': // Grün
        return (
          <g>
            <path d={LEAF} fill={c} />
            <path
              d="M50 92 L50 14 M50 40 L30 26 M50 40 L70 26 M50 58 L26 44 M50 58 L74 44"
              stroke="#ffffff"
              strokeOpacity="0.55"
              strokeWidth="3"
              fill="none"
            />
          </g>
        );
      case 'herz':
        return <path d={HEART} fill={c} />;
      case 'karo': // Schellen
        return (
          <g>
            <circle cx="50" cy="56" r="36" fill={c} />
            <circle cx="50" cy="56" r="36" fill="none" stroke="#9a6a08" strokeWidth="3" />
            <path d="M16 50 Q50 40 84 50" stroke="#b02a2a" strokeWidth="7" fill="none" />
            <circle cx="50" cy="74" r="6" fill="#5b3a14" />
            <rect x="48" y="74" width="4" height="16" fill="#5b3a14" />
            <circle cx="50" cy="14" r="6" fill={c} stroke="#9a6a08" strokeWidth="3" />
            <ellipse cx="38" cy="38" rx="8" ry="5" fill="#ffffff" opacity="0.35" />
          </g>
        );
    }
  }
  switch (suit) {
    case 'kreuz':
      return (
        <g fill={c}>
          <circle cx="50" cy="27" r="21" />
          <circle cx="26" cy="58" r="21" />
          <circle cx="74" cy="58" r="21" />
          <path d="M45 50 Q46 84 34 96 L66 96 Q54 84 55 50Z" />
        </g>
      );
    case 'pik':
      return <path d={SPADE} fill={c} />;
    case 'herz':
      return <path d={HEART} fill={c} />;
    case 'karo':
      return <path d={DIAMOND} fill={c} />;
  }
}

/** Kleines eigenständiges Symbol, z. B. in Buttons und Texten. */
export function SuitIcon({
  suit,
  deck,
  size = 18,
}: {
  suit: Suit;
  deck: DeckStyle;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ verticalAlign: '-0.15em' }}
    >
      <SuitShape suit={suit} deck={deck} />
    </svg>
  );
}
