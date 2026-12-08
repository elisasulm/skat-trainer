/**
 * Kartennamen mit richtigem Artikel, je nach Blatt (französisch oder deutsch).
 * Der Trainer formuliert damit Sätze wie „Leg den Kreuz-Buben“ oder „Leg den Eichel-Unter“.
 */
import type { Card, Rank, Suit } from '../types';

type Genus = 'm' | 'f' | 'n';

interface RankWord {
  nom: string;
  /** Akkusativ/Dativ-Form (schwache Substantive wie „Bube“ → „Buben“). */
  obl: string;
  genus: Genus;
}

export interface Naming {
  suit(s: Suit): string;
  /** Ohne Artikel: „Pik-Ass“. */
  card(c: Card): string;
  /** Nominativ mit Artikel: „das Pik-Ass“, „der Kreuz-Bube“. */
  nom(c: Card): string;
  /** Akkusativ mit Artikel: „das Pik-Ass“, „den Kreuz-Buben“. */
  akk(c: Card): string;
  /** Dativ mit Artikel: „dem Pik-Ass“, „der Herz-Zehn“. */
  dat(c: Card): string;
  /** Name des Buben/Unters in der Mehrzahl. */
  jacks: string;
}

const ART = {
  nom: { m: 'der', f: 'die', n: 'das' },
  akk: { m: 'den', f: 'die', n: 'das' },
  dat: { m: 'dem', f: 'der', n: 'dem' },
} as const;

function makeNaming(
  suits: Record<Suit, string>,
  ranks: Record<Rank, RankWord>,
  jacks: string,
): Naming {
  const word = (c: Card, form: 'nom' | 'obl') => `${suits[c.suit]}-${ranks[c.rank][form]}`;
  return {
    suit: (s) => suits[s],
    card: (c) => word(c, 'nom'),
    nom: (c) => `${ART.nom[ranks[c.rank].genus]} ${word(c, 'nom')}`,
    akk: (c) => `${ART.akk[ranks[c.rank].genus]} ${word(c, 'obl')}`,
    dat: (c) => `${ART.dat[ranks[c.rank].genus]} ${word(c, 'obl')}`,
    jacks,
  };
}

const NUMBERS: Pick<Record<Rank, RankWord>, '7' | '8' | '9' | '10'> = {
  '7': { nom: 'Sieben', obl: 'Sieben', genus: 'f' },
  '8': { nom: 'Acht', obl: 'Acht', genus: 'f' },
  '9': { nom: 'Neun', obl: 'Neun', genus: 'f' },
  '10': { nom: 'Zehn', obl: 'Zehn', genus: 'f' },
};

export const FRENCH_NAMING: Naming = makeNaming(
  { kreuz: 'Kreuz', pik: 'Pik', herz: 'Herz', karo: 'Karo' },
  {
    ...NUMBERS,
    A: { nom: 'Ass', obl: 'Ass', genus: 'n' },
    K: { nom: 'König', obl: 'König', genus: 'm' },
    D: { nom: 'Dame', obl: 'Dame', genus: 'f' },
    B: { nom: 'Bube', obl: 'Buben', genus: 'm' },
  },
  'Buben',
);

export const GERMAN_NAMING: Naming = makeNaming(
  { kreuz: 'Eichel', pik: 'Grün', herz: 'Rot', karo: 'Schellen' },
  {
    ...NUMBERS,
    A: { nom: 'Daus', obl: 'Daus', genus: 'n' },
    K: { nom: 'König', obl: 'König', genus: 'm' },
    D: { nom: 'Ober', obl: 'Ober', genus: 'm' },
    B: { nom: 'Unter', obl: 'Unter', genus: 'm' },
  },
  'Unter',
);

/** Erster Buchstabe groß, für Satzanfänge: „das Pik-Ass“ → „Das Pik-Ass“. */
export const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
