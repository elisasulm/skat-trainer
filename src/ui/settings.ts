/** Einstellungen der App mit Standardwerten. */
import type { RuleOptions } from '../engine/types';
import type { DeckStyle } from './cards/suits';

export type Tempo = 'langsam' | 'normal' | 'schnell';
export type Theme = 'auto' | 'hell' | 'dunkel';

export interface Settings {
  deck: DeckStyle;
  tempo: Tempo;
  /** Deko am Tisch ausblenden, für konzentriertes Üben. */
  ruhigerTisch: boolean;
  theme: Theme;
  /** Vorgabe für neue Listen. */
  rules: RuleOptions;
  /** Name, der in der Liste für dich steht. */
  playerName: string;
}

export const DEFAULT_SETTINGS: Settings = {
  deck: 'franz',
  tempo: 'normal',
  ruhigerTisch: false,
  theme: 'auto',
  rules: { kontraRe: false, ramsch: false, bock: false },
  playerName: 'Du',
};

/** Pausen in Millisekunden: Computerzug und Anzeige eines fertigen Stichs. */
export const TEMPO_MS: Record<Tempo, { move: number; trick: number }> = {
  langsam: { move: 1100, trick: 1800 },
  normal: { move: 650, trick: 1200 },
  schnell: { move: 250, trick: 650 },
};
