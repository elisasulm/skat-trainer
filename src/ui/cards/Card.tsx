/**
 * Kartenbild als eigenes SVG (viewBox 0 0 100 150).
 * Zahlkarten mit klassischer Bildanordnung, Bildkarten als stilisierte,
 * doppelköpfige Figuren. Drei Blätter: französisch, Turnierbild, deutsch.
 */
import { memo } from 'react';
import type { Card as CardT, Rank } from '../../engine/types';
import { SUIT_COLOR, SUIT_NAME, SuitShape, type DeckStyle } from './suits';

const RANK_LABEL: Record<DeckStyle, Record<Rank, string>> = {
  franz: { A: 'A', '10': '10', K: 'K', D: 'D', B: 'B', '9': '9', '8': '8', '7': '7' },
  turnier: { A: 'A', '10': '10', K: 'K', D: 'D', B: 'B', '9': '9', '8': '8', '7': '7' },
  deutsch: { A: 'A', '10': '10', K: 'K', D: 'O', B: 'U', '9': '9', '8': '8', '7': '7' },
};

const RANK_NAME: Record<DeckStyle, Record<Rank, string>> = {
  franz: {
    A: 'Ass',
    '10': 'Zehn',
    K: 'König',
    D: 'Dame',
    B: 'Bube',
    '9': 'Neun',
    '8': 'Acht',
    '7': 'Sieben',
  },
  turnier: {
    A: 'Ass',
    '10': 'Zehn',
    K: 'König',
    D: 'Dame',
    B: 'Bube',
    '9': 'Neun',
    '8': 'Acht',
    '7': 'Sieben',
  },
  deutsch: {
    A: 'Daus',
    '10': 'Zehn',
    K: 'König',
    D: 'Ober',
    B: 'Unter',
    '9': 'Neun',
    '8': 'Acht',
    '7': 'Sieben',
  },
};

/** Barrierefreier Kartenname, z. B. "Herz Zehn" oder "Eichel Unter". */
export function cardLabel(card: CardT, deck: DeckStyle): string {
  return `${SUIT_NAME[deck][card.suit]} ${RANK_NAME[deck][card.rank]}`;
}

export function rankName(rank: Rank, deck: DeckStyle): string {
  return RANK_NAME[deck][rank];
}

export function rankLabel(rank: Rank, deck: DeckStyle): string {
  return RANK_LABEL[deck][rank];
}

// Bildpositionen [x, y] der Zahlkarten
const L = 31,
  M = 50,
  R = 69;
const PIPS: Partial<Record<Rank, [number, number][]>> = {
  '7': [
    [L, 36],
    [R, 36],
    [M, 56],
    [L, 75],
    [R, 75],
    [L, 114],
    [R, 114],
  ],
  '8': [
    [L, 36],
    [R, 36],
    [M, 56],
    [L, 75],
    [R, 75],
    [M, 94],
    [L, 114],
    [R, 114],
  ],
  '9': [
    [L, 34],
    [R, 34],
    [L, 61],
    [R, 61],
    [M, 75],
    [L, 89],
    [R, 89],
    [L, 116],
    [R, 116],
  ],
  '10': [
    [L, 34],
    [R, 34],
    [M, 49],
    [L, 61],
    [R, 61],
    [L, 89],
    [R, 89],
    [M, 101],
    [L, 116],
    [R, 116],
  ],
};

function Pip({
  x,
  y,
  size,
  card,
  deck,
}: {
  x: number;
  y: number;
  size: number;
  card: CardT;
  deck: DeckStyle;
}) {
  const flip = y > 75 && deck !== 'deutsch';
  const s = size / 100;
  return (
    <g
      transform={`translate(${x - size / 2} ${y - size / 2}) ${flip ? `rotate(180 ${size / 2} ${size / 2})` : ''} scale(${s})`}
    >
      <SuitShape suit={card.suit} deck={deck} />
    </g>
  );
}

/** Stilisierte Halbfigur für Bildkarten (obere Hälfte, wird gespiegelt). */
function FigureHalf({ card, deck }: { card: CardT; deck: DeckStyle }) {
  const color = SUIT_COLOR[deck][card.suit];
  const gold = '#d4a72c';
  const r = card.rank;
  return (
    <g>
      {/* Gewand */}
      <path d="M24 75 Q27 57 50 56 Q73 57 76 75Z" fill={color} />
      <path d="M42 58 L50 66 L58 58" fill="none" stroke="#fffaf0" strokeWidth="2.5" />
      <path
        d="M24 75 Q27 57 50 56 Q73 57 76 75"
        fill="none"
        stroke="#2b2b2b"
        strokeWidth="1"
        opacity="0.5"
      />
      {/* Kopf */}
      <circle cx="50" cy="44" r="9.5" fill="#f3d6b6" stroke="#2b2b2b" strokeWidth="0.8" />
      <circle cx="46.5" cy="43" r="1" fill="#2b2b2b" />
      <circle cx="53.5" cy="43" r="1" fill="#2b2b2b" />
      <path d="M47 48 Q50 50 53 48" stroke="#9c4a3a" strokeWidth="1" fill="none" />
      {r === 'K' && (
        <>
          <path
            d="M39 36 L41 24 L46 31 L50 21 L54 31 L59 24 L61 36Z"
            fill={gold}
            stroke="#8a6a12"
            strokeWidth="0.8"
          />
          <path d="M42 50 Q50 60 58 50 Q56 56 50 57 Q44 56 42 50Z" fill="#7a5230" />
        </>
      )}
      {r === 'D' && deck !== 'deutsch' && (
        <>
          <path
            d="M40 46 Q38 30 50 31 Q62 30 60 46 Q63 56 66 60 L60 58 Q58 42 50 38 Q42 42 40 58 L34 60 Q37 56 40 46Z"
            fill="#6b3b22"
          />
          <path
            d="M42 33 L46 28 L50 32 L54 28 L58 33"
            fill="none"
            stroke={gold}
            strokeWidth="2.5"
          />
          <circle cx="50" cy="29" r="2" fill={color} />
        </>
      )}
      {r === 'D' && deck === 'deutsch' && (
        <>
          {/* Ober: breiter Hut mit Feder, Farbzeichen oben */}
          <ellipse cx="50" cy="35" rx="15" ry="4" fill="#3b3b3b" />
          <path d="M42 35 Q43 26 50 26 Q57 26 58 35Z" fill="#3b3b3b" />
          <path d="M57 30 Q70 18 74 24 Q66 26 59 33" fill={color} />
        </>
      )}
      {r === 'B' && (
        <>
          {/* Bube / Unter: Barett mit Feder */}
          <path
            d="M39 38 Q40 28 52 29 Q63 30 61 38Z"
            fill={deck === 'deutsch' ? '#3b3b3b' : color}
          />
          <path d="M58 31 Q66 20 72 24 Q64 27 60 34" fill={gold} />
          <path
            d="M41 44 Q40 52 44 54 M59 44 Q60 52 56 54"
            stroke="#6b3b22"
            strokeWidth="2"
            fill="none"
          />
        </>
      )}
      {/* Kleines Farbzeichen neben der Figur */}
      <g
        transform={`translate(${deck === 'deutsch' && r === 'B' ? 64 : 20} ${deck === 'deutsch' && r === 'B' ? 58 : 22}) scale(0.13)`}
      >
        <SuitShape suit={card.suit} deck={deck} />
      </g>
    </g>
  );
}

interface CardProps {
  card: CardT;
  deck: DeckStyle;
  className?: string;
}

export const CardFace = memo(function CardFace({ card, deck, className }: CardProps) {
  const color = SUIT_COLOR[deck][card.suit];
  const label = RANK_LABEL[deck][card.rank];
  const isFace = card.rank === 'K' || card.rank === 'D' || card.rank === 'B';
  const pips = PIPS[card.rank];
  const small = label.length > 1 ? 15 : 18;
  return (
    <svg className={className} viewBox="0 0 100 150" role="img" aria-label={cardLabel(card, deck)}>
      <rect
        x="1"
        y="1"
        width="98"
        height="148"
        rx="8"
        fill="#fffdf8"
        stroke="#cfc8b8"
        strokeWidth="1.2"
      />
      {/* Eckzeichen oben links und unten rechts (gedreht) */}
      {[0, 180].map((rot) => (
        <g key={rot} transform={`rotate(${rot} 50 75)`}>
          <text
            x="10"
            y="21"
            fontSize={small}
            fontWeight="700"
            fill={color}
            textAnchor="middle"
            fontFamily="Georgia, 'Times New Roman', serif"
          >
            {label}
          </text>
          <g transform="translate(3.5 25) scale(0.13)">
            <SuitShape suit={card.suit} deck={deck} />
          </g>
        </g>
      ))}
      {card.rank === 'A' && (
        <g transform="translate(25 50) scale(0.5)">
          <SuitShape suit={card.suit} deck={deck} />
        </g>
      )}
      {pips?.map(([x, y], i) => (
        <Pip key={i} x={x} y={y} size={19} card={card} deck={deck} />
      ))}
      {isFace && (
        <g>
          <rect
            x="18"
            y="16"
            width="64"
            height="118"
            rx="4"
            fill={color}
            fillOpacity="0.07"
            stroke={color}
            strokeOpacity="0.5"
            strokeWidth="1"
          />
          <FigureHalf card={card} deck={deck} />
          <g transform="rotate(180 50 75)">
            <FigureHalf card={card} deck={deck} />
          </g>
          <line
            x1="18"
            y1="75"
            x2="82"
            y2="75"
            stroke={color}
            strokeOpacity="0.4"
            strokeWidth="0.8"
          />
        </g>
      )}
    </svg>
  );
});

/** Rückseite: dunkelgrün mit feinem Rautenmuster und eigenem Schriftzug. */
export const CardBack = memo(function CardBack({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 150" role="img" aria-label="verdeckte Karte">
      <defs>
        <pattern
          id="rauten"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="10" height="10" fill="#1f4d3a" />
          <path d="M0 0 L10 0 M0 0 L0 10" stroke="#2c6650" strokeWidth="1" />
        </pattern>
      </defs>
      <rect
        x="1"
        y="1"
        width="98"
        height="148"
        rx="8"
        fill="#fffdf8"
        stroke="#cfc8b8"
        strokeWidth="1.2"
      />
      <rect x="6" y="6" width="88" height="138" rx="5" fill="url(#rauten)" />
      <rect
        x="11"
        y="11"
        width="78"
        height="128"
        rx="3"
        fill="none"
        stroke="#e8dcc0"
        strokeOpacity="0.6"
        strokeWidth="0.8"
      />
      <g transform="rotate(-62 50 75)">
        <text
          x="50"
          y="79"
          textAnchor="middle"
          fontSize="13"
          fill="#f2ead6"
          fontFamily="Georgia, serif"
          letterSpacing="2"
          fontStyle="italic"
        >
          Skat
        </text>
      </g>
    </svg>
  );
});
