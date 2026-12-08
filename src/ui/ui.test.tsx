// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cards } from '../engine/cards';
import {
  applyAction,
  createGame,
  legalActions,
  type GameAction,
  type GameState,
} from '../engine/game';
import { declaration } from '../engine/gameValue';
import { recordGame, createSheet } from '../engine/sheet';
import { ActionPanel } from './game/ActionPanel';
import { ResultDialog } from './game/ResultDialog';
import { Hand } from './table/TableParts';
import { CoachPanel } from './game/CoachPanel';
import { FRENCH_NAMING } from '../engine/coach';

beforeAll(() => {
  // jsdom kennt keinen ResizeObserver
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(cleanup);

const RULES = { kontraRe: false, ramsch: false, bock: false };
const HANDS = [
  cards('♣B ♠B ♥B ♣A ♣10 ♣K ♣D ♠A ♠10 ♥A'),
  cards('♦B ♣9 ♣8 ♠K ♠D ♠9 ♥10 ♥K ♥D ♦A'),
  cards('♣7 ♠8 ♠7 ♥9 ♥8 ♥7 ♦10 ♦K ♦D ♦9'),
];
const fixed = () =>
  createGame({ dealer: 0, rules: RULES, deal: { hands: HANDS, skat: cards('♦8 ♦7') } });

describe('Hand', () => {
  it('zeigt alle Karten, nur spielbare sind antippbar', () => {
    const onPick = vi.fn();
    render(<Hand cards={HANDS[0]!} deck="franz" playable={cards('♠A ♠10')} onPick={onPick} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(10);
    expect(buttons.filter((b) => !(b as HTMLButtonElement).disabled)).toHaveLength(2);
    fireEvent.click(screen.getByRole('img', { name: 'Pik Ass' }).closest('button')!);
    expect(onPick).toHaveBeenCalledWith({ suit: 'pik', rank: 'A' });
  });

  it('benennt Karten im deutschen Blatt richtig', () => {
    render(<Hand cards={cards('♣B ♠D ♦A')} deck="deutsch" />);
    expect(screen.getByRole('img', { name: 'Eichel Unter' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Grün Ober' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Schellen Daus' })).toBeTruthy();
  });
});

describe('Reizleiste', () => {
  it('Mittelhand kann 18 sagen oder passen', () => {
    // Geber 1 → Vorhand 2, Mittelhand 0: du sagst zuerst.
    const g = createGame({ dealer: 1, rules: RULES, deal: { hands: HANDS, skat: cards('♦8 ♦7') } });
    const act = vi.fn();
    render(
      <ActionPanel
        game={g}
        actions={legalActions(g)}
        act={act}
        deck="franz"
        selected={[]}
        clearSelection={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '18 sagen' }));
    expect(act).toHaveBeenCalledWith({
      type: 'reizen',
      bid: { type: 'sagen', seat: 0, value: 18 },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Passe' }));
    expect(act).toHaveBeenLastCalledWith({ type: 'reizen', bid: { type: 'passen', seat: 0 } });
  });
});

describe('Ergebnisfenster', () => {
  it('zeigt Gewinn, Rechnung und Listenpunkte', () => {
    // Geber 0: Vorhand 1, Mittelhand 2, Hinterhand 0. Sitz 0 spielt Grand Hand.
    let g: GameState = fixed();
    const steps: GameAction[] = [
      { type: 'reizen', bid: { type: 'passen', seat: 2 } },
      { type: 'reizen', bid: { type: 'sagen', seat: 0, value: 18 } },
      { type: 'reizen', bid: { type: 'passen', seat: 1 } },
      { type: 'ansagen', seat: 0, declaration: declaration({ kind: 'grand' }, { hand: true }) },
    ];
    g = steps.reduce(applyAction, g);
    // Zu Ende spielen: jeder legt seine erste erlaubte Karte
    while (g.phase !== 'ende') g = applyAction(g, legalActions(g)[0]!);
    const sheet = recordGame(createSheet(RULES, 36), g.result!, g.seed);
    render(
      <ResultDialog
        game={g}
        entry={sheet.entries[0]!}
        names={['Du', 'Jo', 'Hilde']}
        deck="franz"
        finished={false}
        onNext={() => {}}
        onShowSheet={() => {}}
      />,
    );
    expect(screen.getByRole('heading').textContent).toMatch(/Gewonnen|Verloren/);
    expect(screen.getByText(/× 24 =/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Nächstes Spiel' })).toBeTruthy();
  });
});

describe('Trainer-Box', () => {
  const coachBase = {
    mode: 'alles' as const,
    log: [],
    judgements: {},
    names: ['Du', 'Jo', 'Hilde'] as const,
    naming: FRENCH_NAMING,
  };

  it('zeigt Tipp, Begründung und erklärt Begriffe beim Antippen', () => {
    const onApply = vi.fn();
    const action: GameAction = { type: 'reizen', bid: { type: 'passen', seat: 0 } };
    render(
      <CoachPanel
        coach={{
          ...coachBase,
          tip: {
            headline: 'Pass lieber.',
            why: ['Dein Blatt ist zu schwach.'],
            action,
            terms: ['Gegenspieler'],
          },
        }}
        onApply={onApply}
      />,
    );
    expect(screen.getByText('Pass lieber.')).toBeTruthy();
    expect(screen.getByText('Dein Blatt ist zu schwach.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Gegenspieler' }));
    expect(screen.getByText(/brauchen gemeinsam 60 Augen/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'So machen' }));
    expect(onApply).toHaveBeenCalledWith(action);
  });

  it('zeigt nichts, wenn der Lernmodus aus ist', () => {
    const { container } = render(<CoachPanel coach={{ ...coachBase, mode: 'aus' }} />);
    expect(container.innerHTML).toBe('');
  });
});
