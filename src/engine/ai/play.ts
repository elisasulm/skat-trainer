/**
 * Regelbasierte Kartenwahl (Anfänger und Fortgeschritten).
 * Die Profi-KI nutzt diese Regeln als Ausspiel-Politik in ihren Simulationen.
 *
 * Bekannte Faustregeln, die hier umgesetzt sind:
 * - Alleinspieler: Trumpf ziehen, wenn er mehr Trümpfe hat; danach sichere Asse abziehen.
 * - Gegenspieler: Schmieren, wenn der Partner den Stich sicher hat.
 * - Gegenspieler: "Kurzer Weg, lange Farbe; langer Weg, kurze Farbe".
 * - Stiche billig gewinnen, sonst möglichst wenig Augen abgeben.
 * - Null: drunter bleiben (Alleinspieler), Alleinspieler zum Stich zwingen (Gegner).
 * - Ramsch: Stiche und Augen vermeiden.
 */
import { cardPoints, sumPoints } from '../cards';
import type { PlayerView } from '../game';
import { effectiveSuit, strength } from '../rules/order';
import { trickWinner } from '../rules/trick';
import { legalCards } from '../rules/legal';
import type { Card, GameType, Seat } from '../types';
import type { Knowledge } from './knowledge';
import type { Rng } from '../rng';

export interface PlayContext {
  view: PlayerView;
  k: Knowledge;
  type: GameType;
  legal: readonly Card[];
  rng: Rng;
  /**
   * Bei vollständiger Information (Simulationen der Profi-KI) die echten Hände;
   * dann sind "sichere" Stiche exakt bestimmbar.
   */
  hands?: readonly (readonly Card[])[];
}

/**
 * Grund für eine Kartenwahl. Der Trainer (engine/coach) macht daraus eine Erklärung.
 */
export type PlayReason =
  | 'einzige-karte'
  | 'trumpf-ziehen-sicher'
  | 'trumpf-ziehen-locken'
  | 'trumpf-ziehen'
  | 'ass-abziehen'
  | 'trumpf-hoch-sicher'
  | 'lange-farbe-klein'
  | 'niedrig-ausspielen'
  | 'gegner-ass-abziehen'
  | 'kurzer-weg-lange-farbe'
  | 'langer-weg-kurze-farbe'
  | 'schmieren'
  | 'stich-sicher'
  | 'stich-hoch'
  | 'abwerfen'
  | 'null-unten-bleiben'
  | 'null-muss-drueber'
  | 'null-niedrig-ausspielen'
  | 'null-gegner-drunter'
  | 'null-gegner-niedrig'
  | 'ramsch-niedrig'
  | 'ramsch-drunter'
  | 'ramsch-hoch-letzter'
  | 'ramsch-billig';

export interface PlayDecision {
  card: Card;
  reason: PlayReason;
}

const d = (card: Card, reason: PlayReason): PlayDecision => ({ card, reason });

const byLow = (type: GameType) => (a: Card, b: Card) => strength(a, type) - strength(b, type);
const lowest = (list: readonly Card[], type: GameType) => [...list].sort(byLow(type))[0]!;
const highest = (list: readonly Card[], type: GameType) => [...list].sort(byLow(type)).at(-1)!;

/** Wenigste Augen, bei Gleichstand die schwächste Karte. */
function cheapest(list: readonly Card[], type: GameType): Card {
  return [...list].sort(
    (a, b) => cardPoints(a) - cardPoints(b) || strength(a, type) - strength(b, type),
  )[0]!;
}

/** Meiste Augen, bei Gleichstand die schwächste Karte (zum Schmieren). */
function richest(list: readonly Card[], type: GameType): Card {
  return [...list].sort(
    (a, b) => cardPoints(b) - cardPoints(a) || strength(a, type) - strength(b, type),
  )[0]!;
}

/** Würde `card` den bisherigen Stich gewinnen? */
function wouldWin(trick: readonly Card[], card: Card, type: GameType): boolean {
  if (trick.length === 0) return true;
  return trickWinner([...trick, card], type) === trick.length;
}

/** Sitz, der aktuell den Stich hält. */
function currentWinnerSeat(view: PlayerView, type: GameType): Seat | undefined {
  const t = view.currentTrick;
  if (t.cards.length === 0) return undefined;
  return ((t.leader + trickWinner(t.cards, type)) % 3) as Seat;
}

/** Sitze, die nach mir in diesem Stich noch spielen. */
function seatsAfterMe(view: PlayerView): Seat[] {
  const remaining = 2 - view.currentTrick.cards.length;
  const out: Seat[] = [];
  for (let i = 1; i <= remaining; i++) out.push(((view.seat + i) % 3) as Seat);
  return out;
}

/**
 * Kann die aktuell beste Karte im Stich von einem der nachfolgenden Gegner noch
 * geschlagen werden? Mit voller Information (Simulation) oder offener Hand exakt,
 * sonst vorsichtig anhand der unbekannten Karten und erkannten Fehlfarben.
 */
function canBeBeaten(ctx: PlayContext, trick: readonly Card[], after: readonly Seat[]): boolean {
  const { type, k } = ctx;
  const best = trick[trickWinner(trick, type)]!;
  const beats = (c: Card) => trickWinner([...trick, c], type) === trick.length;
  for (const seat of after) {
    const exact = ctx.hands?.[seat] ?? k.knownHands[seat];
    if (exact) {
      if (legalCards(exact, trick, type).some(beats)) return true;
      continue;
    }
    const leadSuit = effectiveSuit(trick[0]!, type);
    const voids = k.voids[seat];
    const possible = k.unknown.filter((c) => !voids.has(effectiveSuit(c, type)));
    if (possible.some((c) => effectiveSuit(c, type) === effectiveSuit(best, type) && beats(c)))
      return true;
    // Stechen mit Trumpf ist möglich, wenn der Spieler die Farbe nicht hat (oder haben könnte)
    if (
      leadSuit !== 'trumpf' &&
      possible.some((c) => effectiveSuit(c, type) === 'trumpf' && beats(c))
    ) {
      return true;
    }
  }
  return false;
}

export function choosePlayAdvanced(ctx: PlayContext): Card {
  return decidePlay(ctx).card;
}

/** Kartenwahl mit Begründung. */
export function decidePlay(ctx: PlayContext): PlayDecision {
  const { view, type, legal } = ctx;
  if (legal.length === 1) return d(legal[0]!, 'einzige-karte');
  if (view.ramsch) return playRamsch(ctx);
  if (type.kind === 'null')
    return view.declarer === view.seat ? playNullDeclarer(ctx) : playNullDefender(ctx);
  return view.declarer === view.seat ? playDeclarer(ctx) : playDefender(ctx);
}

// ---------------------------------------------------------------------------
// Farb- und Grandspiel
// ---------------------------------------------------------------------------

function playDeclarer(ctx: PlayContext): PlayDecision {
  const { view, type, legal, k } = ctx;
  const trick = view.currentTrick.cards;
  const trumps = legal.filter((c) => effectiveSuit(c, type) === 'trumpf');

  if (trick.length === 0) {
    // 1. Trumpf ziehen, solange Gegner Trümpfe haben und wir mehr haben
    const outstanding = ctx.hands
      ? ctx.hands
          .flatMap((h, s) => (s === view.seat ? [] : h))
          .filter((c) => effectiveSuit(c, type) === 'trumpf').length
      : k.trumpsOutstanding.length;
    if (outstanding > 0 && trumps.length > 0 && trumps.length >= outstanding) {
      const top = highest(trumps, type);
      if (!canBeBeaten(ctx, [top], seatsAfterMe(view))) return d(top, 'trumpf-ziehen-sicher');
      // Hohen Trumpf der Gegner herauslocken: kleinen Trumpf spielen
      return trumps.length >= 3
        ? d(lowest(trumps, type), 'trumpf-ziehen-locken')
        : d(top, 'trumpf-ziehen');
    }
    // 2. Sichere Stiche in Nebenfarben abziehen
    const sideWinners = legal.filter(
      (c) => effectiveSuit(c, type) !== 'trumpf' && !canBeBeaten(ctx, [c], seatsAfterMe(view)),
    );
    if (sideWinners.length > 0) return d(richest(sideWinners, type), 'ass-abziehen');
    // 3. Hohen Trumpf, falls er sicher steht
    if (trumps.length > 0) {
      const top = highest(trumps, type);
      if (!canBeBeaten(ctx, [top], seatsAfterMe(view))) return d(top, 'trumpf-hoch-sicher');
    }
    // 4. Kleine Karte aus der längsten Nebenfarbe
    const side = legal.filter((c) => effectiveSuit(c, type) !== 'trumpf');
    if (side.length > 0) return d(lowFromLongestSuit(side, type), 'lange-farbe-klein');
    return d(lowest(legal, type), 'niedrig-ausspielen');
  }
  return followGeneric(ctx, (seat) => seat === view.seat);
}

function playDefender(ctx: PlayContext): PlayDecision {
  const { view, type, legal, k } = ctx;
  const trick = view.currentTrick.cards;
  const declarer = view.declarer!;

  if (trick.length === 0) {
    const side = legal.filter((c) => effectiveSuit(c, type) !== 'trumpf');
    const pool = side.length > 0 ? side : legal;
    // Sichere Asse/Zehnen abziehen, wenn der Alleinspieler die Farbe (vermutlich) hat
    const cashable = pool.filter(
      (c) =>
        effectiveSuit(c, type) !== 'trumpf' &&
        !k.voids[declarer].has(effectiveSuit(c, type)) &&
        !canBeBeaten(ctx, [c], [declarer]),
    );
    if (cashable.length > 0) return d(richest(cashable, type), 'gegner-ass-abziehen');
    // Kurzer Weg (Alleinspieler direkt nach mir): lange Farbe. Langer Weg: kurze Farbe.
    const declarerNext = (view.seat + 1) % 3 === declarer;
    const bySuit = groupBySuit(pool, type);
    const suits = [...bySuit.entries()].sort((a, b) =>
      declarerNext ? b[1].length - a[1].length : a[1].length - b[1].length,
    );
    const chosen = suits[0]![1];
    // Aus der gewählten Farbe: nie eine blanke Zehn anspielen, sonst klein
    return d(
      cheapest(chosen, type),
      declarerNext ? 'kurzer-weg-lange-farbe' : 'langer-weg-kurze-farbe',
    );
  }

  return followGeneric(ctx, (seat) => seat !== declarer);
}

/**
 * Nachspielen im Farb-/Grandspiel. `isFriend` sagt, ob ein Sitz zur eigenen Partei gehört.
 */
function followGeneric(ctx: PlayContext, isFriend: (s: Seat) => boolean): PlayDecision {
  const { view, type, legal } = ctx;
  const trick = view.currentTrick.cards;
  const after = seatsAfterMe(view);
  const winnerSeat = currentWinnerSeat(view, type)!;
  const trickPoints = sumPoints(trick);

  const friendWinning = isFriend(winnerSeat);
  const enemiesAfter = after.filter((s) => !isFriend(s));

  // Partner hält den Stich und kann nicht mehr überstochen werden → schmieren
  if (friendWinning && (enemiesAfter.length === 0 || !canBeBeaten(ctx, trick, enemiesAfter))) {
    const nonTrump = legal.filter((c) => effectiveSuit(c, type) !== 'trumpf');
    return d(richest(nonTrump.length > 0 ? nonTrump : legal, type), 'schmieren');
  }

  const winning = legal.filter((c) => wouldWin(trick, c, type));
  if (winning.length > 0 && !friendWinning) {
    // Sichere Gewinnkarten, die danach nicht mehr geschlagen werden
    const safe = winning.filter((c) => !canBeBeaten(ctx, [...trick, c], enemiesAfter));
    if (safe.length > 0) {
      // Billig gewinnen, aber Augen mitnehmen: lieber die Zehn als das Ass, wenn beide sicher
      const best = [...safe].sort(
        (a, b) =>
          (effectiveSuit(a, type) === 'trumpf' ? 1 : 0) -
            (effectiveSuit(b, type) === 'trumpf' ? 1 : 0) ||
          (trickPoints > 0 ? cardPoints(b) - cardPoints(a) : cardPoints(a) - cardPoints(b)) ||
          strength(a, type) - strength(b, type),
      )[0]!;
      return d(best, 'stich-sicher');
    }
    // Nicht sicher: bei wertvollem Stich trotzdem hoch einsteigen
    if (trickPoints >= 10) return d(highest(winning, type), 'stich-hoch');
  }
  // Kein Gewinn möglich oder nicht sinnvoll: wenig Augen abgeben, Trümpfe schonen
  const nonTrump = legal.filter((c) => effectiveSuit(c, type) !== 'trumpf');
  return d(cheapest(nonTrump.length > 0 ? nonTrump : legal, type), 'abwerfen');
}

function groupBySuit(list: readonly Card[], type: GameType): Map<string, Card[]> {
  const m = new Map<string, Card[]>();
  for (const c of list) {
    const s = effectiveSuit(c, type);
    m.set(s, [...(m.get(s) ?? []), c]);
  }
  return m;
}

function lowFromLongestSuit(list: readonly Card[], type: GameType): Card {
  const groups = [...groupBySuit(list, type).values()].sort((a, b) => b.length - a.length);
  return cheapest(groups[0]!, type);
}

// ---------------------------------------------------------------------------
// Nullspiel
// ---------------------------------------------------------------------------

function playNullDeclarer(ctx: PlayContext): PlayDecision {
  const { view, type, legal } = ctx;
  const trick = view.currentTrick.cards;
  if (trick.length === 0) return d(lowest(legal, type), 'null-niedrig-ausspielen');
  // Höchste Karte, die unter dem aktuellen Stich bleibt
  const under = legal.filter((c) => !wouldWin(trick, c, type));
  if (under.length > 0) return d(highest(under, type), 'null-unten-bleiben');
  return d(highest(legal, type), 'null-muss-drueber');
}

function playNullDefender(ctx: PlayContext): PlayDecision {
  const { view, type, legal } = ctx;
  const trick = view.currentTrick.cards;
  const declarer = view.declarer!;
  if (trick.length === 0) return d(lowest(legal, type), 'null-gegner-niedrig');
  const winnerSeat = currentWinnerSeat(view, type)!;
  const declarerPlayed = trick.length > (declarer - view.currentTrick.leader + 3) % 3;
  if (declarerPlayed) {
    // Alleinspieler liegt vorn: drunter bleiben, damit er den Stich behält
    if (winnerSeat === declarer) {
      const under = legal.filter((c) => !wouldWin(trick, c, type));
      if (under.length > 0) return d(highest(under, type), 'null-gegner-drunter');
    }
    return d(lowest(legal, type), 'null-gegner-niedrig');
  }
  // Alleinspieler kommt noch: niedrig spielen, damit er drüber muss
  return d(lowest(legal, type), 'null-gegner-niedrig');
}

// ---------------------------------------------------------------------------
// Ramsch
// ---------------------------------------------------------------------------

function playRamsch(ctx: PlayContext): PlayDecision {
  const { view, type, legal } = ctx;
  const trick = view.currentTrick.cards;
  if (trick.length === 0) return d(lowest(legal, type), 'ramsch-niedrig');
  const under = legal.filter((c) => !wouldWin(trick, c, type));
  if (under.length > 0) return d(richest(under, type), 'ramsch-drunter'); // Augen loswerden, ohne zu stechen
  // Muss stechen: als Letzter mit der höchsten Karte (sie wird man sonst später nicht los)
  if (trick.length === 2) return d(highest(legal, type), 'ramsch-hoch-letzter');
  return d(cheapest(legal, type), 'ramsch-billig');
}

// ---------------------------------------------------------------------------
// Anfänger
// ---------------------------------------------------------------------------

export function choosePlayBeginner(ctx: PlayContext): Card {
  const { view, type, legal, rng } = ctx;
  if (legal.length === 1 || rng() < 0.3) return legal[Math.floor(rng() * legal.length)]!;
  const trick = view.currentTrick.cards;
  if (trick.length === 0) return highest(legal, type);
  const winning = legal.filter((c) => wouldWin(trick, c, type));
  if (type.kind !== 'null' && !view.ramsch && winning.length > 0) return highest(winning, type);
  return lowest(legal, type);
}
