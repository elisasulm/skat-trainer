import { describe, expect, it } from 'vitest';
import { cards } from '../cards';
import { applyAction, createGame, currentActor, legalActions, playerView } from '../game';
import { LEARNING_GAMES } from '../../lessons/learningGames';
import { findTerms } from './glossary';
import { FRENCH_NAMING } from './naming';
import { gameStartText, resultExplanation, scoreLine, trickExplanation } from './narrate';
import { tipFor } from './tips';

const NAMES = ['Du', 'Jo', 'Mia'] as const;

describe('Stich erklären', () => {
  it('nennt Gewinner, Grund und Rechnung', () => {
    const text = trickExplanation(
      { leader: 1, cards: cards('♠A ♠10 ♥7'), winner: 0 },
      { kind: 'farbe', trump: 'herz' },
      NAMES,
      FRENCH_NAMING,
    );
    expect(text).toBe(
      'Du bekommst den Stich. Die Herz-Sieben ist Trumpf und sticht die ausgespielte Farbe. Pik-Ass 11 + Pik-Zehn 10 + Herz-Sieben 0 = 21 Augen.',
    );
  });
});

describe('Spielverlauf', () => {
  /** Spielt das erste Lernspiel ganz mit den Tipps des Trainers (alle Sitze). */
  function playThrough() {
    const lg = LEARNING_GAMES[0]!;
    let s = createGame(lg.start);
    while (s.phase !== 'ende') {
      const seat = currentActor(s)!;
      s = applyAction(
        s,
        tipFor(playerView(s, seat), legalActions(s), NAMES, FRENCH_NAMING)!.action!,
      );
    }
    return s;
  }

  it('erklärt zu Beginn den Sinn des Spiels', () => {
    const text = gameStartText(createGame(LEARNING_GAMES[0]!.start), NAMES);
    expect(text).toMatch(/61 von 120 Augen/);
    expect(text).toMatch(/Vorhand/);
  });

  it('zeigt den Augenstand und rechnet die Abrechnung vor', () => {
    const s = playThrough();
    expect(scoreLine(s, NAMES)).toMatch(/^Endstand: Du \(allein\) \d+ \(davon \d+ aus dem Skat\)/);
    const lines = resultExplanation(s, NAMES, FRENCH_NAMING).join(' ');
    expect(lines).toMatch(/Grundwert von Kreuz ist 12/);
    expect(lines).toMatch(/× 12 =/);
    expect(lines).toMatch(/Punkte für die Liste/);
  });
});

describe('Begriffe im Text', () => {
  it('findet gebeugte Formen und verlinkt jeden Begriff nur einmal', () => {
    const parts = findTerms('Du hast 4 Trümpfe. Ein Trumpf sticht. Jo hat gereizt.');
    expect(parts.filter((p) => p.term).map((p) => [p.text, p.term])).toEqual([
      ['Trümpfe', 'Trumpf'],
      ['sticht', 'Stechen'],
      ['gereizt', 'Reizen'],
    ]);
    expect(parts.map((p) => p.text).join('')).toBe(
      'Du hast 4 Trümpfe. Ein Trumpf sticht. Jo hat gereizt.',
    );
  });

  it('verwechselt „auf der Hand“ nicht mit einem Handspiel', () => {
    expect(findTerms('Du hast 4 Trümpfe auf der Hand.').some((p) => p.term === 'Hand')).toBe(false);
    expect(findTerms('Jo spielt Kreuz Hand.').some((p) => p.term === 'Hand')).toBe(true);
  });
});
