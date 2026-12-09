/**
 * Verständliche Erklärungen für Ansagen und Spielergebnisse.
 */
import { BASE_VALUE, baseValue, evaluateGame, nullValue, type GameEndInput } from './gameValue';
import type { Declaration, GameType, Suit } from './types';

const SUIT_TITLE = { kreuz: 'Kreuz', pik: 'Pik', herz: 'Herz', karo: 'Karo' } as const;

export function gameTypeName(
  t: GameType,
  suitName: (s: Suit) => string = (s) => SUIT_TITLE[s],
): string {
  if (t.kind === 'farbe') return suitName(t.trump);
  return t.kind === 'grand' ? 'Grand' : 'Null';
}

export function declarationName(d: Declaration, suitName?: (s: Suit) => string): string {
  let name = gameTypeName(d.type, suitName);
  if (d.type.kind === 'null') {
    if (d.ouvert) name += ' ouvert';
    if (d.hand) name += ' Hand';
    return name;
  }
  if (d.hand) name += ' Hand';
  if (d.ouvert) return `${name} ouvert`;
  if (d.schwarzAngesagt) return `${name}, Schwarz angesagt`;
  if (d.schneiderAngesagt) return `${name}, Schneider angesagt`;
  return name;
}

export interface ResultExplanation {
  won: boolean;
  value: number;
  /** Stufen in Reihenfolge, z. B. ["mit 2", "Spiel", "Hand"]. */
  steps: string[];
  /** Rechnung, z. B. "(2 + 1 + 1) × 12 = 48". */
  formula: string;
  /** Weitere Hinweise (Überreizen, Schneider, Schwarz ...). */
  notes: string[];
}

export function explainResult(input: GameEndInput): ResultExplanation {
  const d = input.declaration;
  const ev = evaluateGame(input);
  const notes: string[] = [];
  const opp = 120 - input.declarerPoints;

  if (d.type.kind === 'null') {
    const v = nullValue(d);
    if (!ev.won) notes.push('Der Alleinspieler hat einen Stich bekommen.');
    return { won: ev.won, value: v, steps: [declarationName(d)], formula: `Festwert ${v}`, notes };
  }

  const sp = ev.spitzen!;
  const steps = [`${sp.mit ? 'mit' : 'ohne'} ${sp.count}`, 'Spiel'];
  const parts = [sp.count, 1];
  const add = (label: string) => {
    steps.push(label);
    parts.push(1);
  };
  if (d.hand) add('Hand');
  if (ev.schneider || d.schneiderAngesagt) add('Schneider');
  if (d.schneiderAngesagt) add('Schneider angesagt');
  if (ev.schwarz || d.schwarzAngesagt) add('Schwarz');
  if (d.schwarzAngesagt) add('Schwarz angesagt');
  if (d.ouvert) add('Ouvert');

  const base = baseValue(d.type);
  const raw = ev.multiplier * base;
  let formula = `(${parts.join(' + ')}) × ${base} = ${raw}`;

  if (ev.ueberreizt) {
    notes.push(
      `Überreizt: Gereizt wurde bis ${input.bid}, das Spiel ist aber nur ${raw} wert. ` +
        `Gewertet wird das nächste Vielfache von ${base}, das ${input.bid} erreicht.`,
    );
    formula += ` → überreizt, gewertet ${ev.value}`;
  } else if (!ev.won) {
    if (d.schwarzAngesagt && input.declarerTricks < 10)
      notes.push('Schwarz war angesagt, aber die Gegner haben einen Stich.');
    else if (d.schneiderAngesagt && opp > 30)
      notes.push(`Schneider war angesagt, aber die Gegner haben ${opp} Augen.`);
    else notes.push(`Der Alleinspieler hat nur ${input.declarerPoints} Augen (nötig sind 61).`);
  }
  if (ev.schneider && !d.schneiderAngesagt) {
    notes.push(
      input.declarerPoints <= 30
        ? 'Der Alleinspieler ist Schneider.'
        : 'Die Gegner sind Schneider.',
    );
  }
  return { won: ev.won, value: ev.value, steps, formula, notes };
}

export { BASE_VALUE };
