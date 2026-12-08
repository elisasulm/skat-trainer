import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardKey, cards } from '../engine/cards';
import { chooseAction } from '../engine/ai';
import { FRENCH_NAMING, tipFor } from '../engine/coach';
import { applyAction, createGame, currentActor, legalActions, playerView } from '../engine/game';
import { createRng } from '../engine/rng';
import { personaById } from '../ui/personas';
import { CHAPTERS } from './chapters';
import { correctCards, winningCard } from './exercise';
import { LEARNING_GAMES } from './learningGames';

const keys = (s: string) => cards(s).map(cardKey).sort();

describe('Kapitel', () => {
  it('haben eindeutige IDs und keine Gedankenstriche im Text', () => {
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
    expect(JSON.stringify(CHAPTERS)).not.toMatch(/[—–]/);
  });

  for (const ch of CHAPTERS) {
    describe(ch.title, () => {
      ch.steps.forEach((step, i) => {
        if (step.kind === 'quiz') {
          it(`Quiz ${i + 1}: Antwort existiert`, () => {
            expect(step.options[step.answer]).toBeDefined();
          });
        }
        if (step.kind === 'karte') {
          it(`Kartenübung ${i + 1}: Lösung stimmt mit den Regeln überein`, () => {
            expect(correctCards(step).map(cardKey).sort()).toEqual(keys(step.solution));
          });
        }
        if (step.kind === 'stich') {
          it(`Stichübung ${i + 1}: Lösung stimmt mit den Regeln überein`, () => {
            expect(cardKey(winningCard(step))).toBe(step.solution);
          });
        }
      });
    });
  }
});

describe('Lernspiele', () => {
  /** Reizt mit Tipps für dich und KI für die Gegner, bis feststeht, wer spielt. */
  function biddingResult(id: string) {
    const lg = LEARNING_GAMES.find((g) => g.id === id)!;
    let s = createGame(lg.start);
    const names = ['Du', 'Jo', 'Mia'] as const;
    while (s.phase === 'reizen') {
      const seat = currentActor(s)!;
      const legal = legalActions(s);
      const view = playerView(s, seat);
      if (seat === 0) {
        s = applyAction(s, tipFor(view, legal, names, FRENCH_NAMING)!.action!);
      } else {
        const p = personaById(lg.opponents[seat - 1]!);
        s = applyAction(
          s,
          chooseAction(view, legal, { level: p.level, style: p.style, rng: createRng(1) }),
        );
      }
    }
    return s;
  }

  it('verteilen jeweils alle 32 Karten genau einmal', () => {
    for (const lg of LEARNING_GAMES) {
      const all = [...lg.start.deal!.hands.flat(), ...lg.start.deal!.skat].map(cardKey).sort();
      expect(all).toEqual(ALL_CARDS.map(cardKey).sort());
    }
  });

  it('im ersten Lernspiel wirst du Alleinspieler', () => {
    expect(biddingResult('allein').declarer).toBe(0);
  });

  it('im zweiten Lernspiel spielt Jo allein', () => {
    expect(biddingResult('gegen').declarer).toBe(1);
  });
});
