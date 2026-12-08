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

const byLow = (type: GameType) => (a: Card, b: Card) => strength(a, type) - strength(b, type);
const lowest = (list: readonly Card[], type: GameType) => [...list].sort(byLow(type))[0]!;
const highest = (list: readonly Card[], type: GameType) => [...list].sort(byLow(type)).at(-1)!;

/** Wenigste Augen, bei Gleichstand die schwächste Karte. */
function cheapest(list: readonly Card[], type: GameType): Card {
  return [...list].sort((a, b) => cardPoints(a) - cardPoints(b) || strength(a, type) - strength(b, type))[0]!;
}

/** Meiste Augen, bei Gleichstand die schwächste Karte (zum Schmieren). */
function richest(list: readonly Card[], type: GameType): Card {
  return [...list].sort((a, b) => cardPoints(b) - cardPoints(a) || strength(a, type) - strength(b, type))[0]!;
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
    if (possible.some((c) => effectiveSuit(c, type) === effectiveSuit(best, type) && beats(c))) return true;
    // Stechen mit Trumpf ist möglich, wenn der Spieler die Farbe nicht hat (oder haben könnte)
    if (leadSuit !== 'trumpf' && possible.some((c) => effectiveSuit(c, type) === 'trumpf' && beats(c))) {
      return true;
    }
  }
  return false;
}

export function choosePlayAdvanced(ctx: PlayContext): Card {
  const { view, type, legal } = ctx;
  if (legal.length === 1) return legal[0]!;
  if (view.ramsch) return playRamsch(ctx);
  if (type.kind === 'null') return view.declarer === view.seat ? playNullDeclarer(ctx) : playNullDefender(ctx);
  return view.declarer === view.seat ? playDeclarer(ctx) : playDefender(ctx);
}

// ---------------------------------------------------------------------------
// Farb- und Grandspiel
// ---------------------------------------------------------------------------

function playDeclarer(ctx: PlayContext): Card {
  const { view, type, legal, k } = ctx;
  const trick = view.currentTrick.cards;
  const trumps = legal.filter((c) => effectiveSuit(c, type) === 'trumpf');

  if (trick.length === 0) {
    // 1. Trumpf ziehen, solange Gegner Trümpfe haben und wir mehr haben
    const outstanding = ctx.hands
      ? ctx.hands.flatMap((h, s) => (s === view.seat ? [] : h)).filter((c) => effectiveSuit(c, type) === 'trumpf').length
      : k.trumpsOutstanding.length;
    if (outstanding > 0 && trumps.length > 0 && trumps.length >= outstanding) {
      const top = highest(trumps, type);
      if (!canBeBeaten(ctx, [top], seatsAfterMe(view))) return top;
      // Hohen Trumpf der Gegner herauslocken: kleinen Trumpf spielen
      return trumps.length >= 3 ? lowest(trumps, type) : top;
    }
    // 2. Sichere Stiche in Nebenfarben abziehen
    const sideWinners = legal.filter(
      (c) => effectiveSuit(c, type) !== 'trumpf' && !canBeBeaten(ctx, [c], seatsAfterMe(view)),
    );
    if (sideWinners.length > 0) return richest(sideWinners, type);
    // 3. Hohen Trumpf, falls er sicher steht
    if (trumps.length > 0) {
      const top = highest(trumps, type);
      if (!canBeBeaten(ctx, [top], seatsAfterMe(view))) return top;
    }
    // 4. Kleine Karte aus der längsten Nebenfarbe
    const side = legal.filter((c) => effectiveSuit(c, type) !== 'trumpf');
    if (side.length > 0) return lowFromLongestSuit(side, type);
    return lowest(legal, type);
  }
  return followGeneric(ctx, (seat) => seat === view.seat);
}

function playDefender(ctx: PlayContext): Card {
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
    if (cashable.length > 0) return richest(cashable, type);
    // Kurzer Weg (Alleinspieler direkt nach mir): lange Farbe. Langer Weg: kurze Farbe.
    const declarerNext = ((view.seat + 1) % 3) === declarer;
    const bySuit = groupBySuit(pool, type);
    const suits = [...bySuit.entries()].sort((a, b) =>
      declarerNext ? b[1].length - a[1].length : a[1].length - b[1].length,
    );
    const chosen = suits[0]![1];
    // Aus der gewählten Farbe: nie eine blanke Zehn anspielen, sonst klein
    return cheapest(chosen, type);
  }

  return followGeneric(ctx, (seat) => seat !== declarer);
}

/**
 * Nachspielen im Farb-/Grandspiel. `isFriend` sagt, ob ein Sitz zur eigenen Partei gehört.
 */
function followGeneric(ctx: PlayContext, isFriend: (s: Seat) => boolean): Card {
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
    return richest(nonTrump.length > 0 ? nonTrump : legal, type);
  }

  const winning = legal.filter((c) => wouldWin(trick, c, type));
  if (winning.length > 0 && !friendWinning) {
    // Sichere Gewinnkarten, die danach nicht mehr geschlagen werden
    const safe = winning.filter((c) => !canBeBeaten(ctx, [...trick, c], enemiesAfter));
    if (safe.length > 0) {
      // Billig gewinnen, aber Augen mitnehmen: lieber die Zehn als das Ass, wenn beide sicher
      return [...safe].sort(
        (a, b) =>
          (effectiveSuit(a, type) === 'trumpf' ? 1 : 0) - (effectiveSuit(b, type) === 'trumpf' ? 1 : 0) ||
          (trickPoints > 0 ? cardPoints(b) - cardPoints(a) : cardPoints(a) - cardPoints(b)) ||
          strength(a, type) - strength(b, type),
      )[0]!;
    }
    // Nicht sicher: bei wertvollem Stich trotzdem hoch einsteigen
    if (trickPoints >= 10) return highest(winning, type);
  }
  // Kein Gewinn möglich oder nicht sinnvoll: wenig Augen abgeben, Trümpfe schonen
  const nonTrump = legal.filter((c) => effectiveSuit(c, type) !== 'trumpf');
  return cheapest(nonTrump.length > 0 ? nonTrump : legal, type);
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

function playNullDeclarer(ctx: PlayContext): Card {
  const { view, type, legal } = ctx;
  const trick = view.currentTrick.cards;
  if (trick.length === 0) return lowest(legal, type);
  // Höchste Karte, die unter dem aktuellen Stich bleibt
  const under = legal.filter((c) => !wouldWin(trick, c, type));
  if (under.length > 0) return highest(under, type);
  return highest(legal, type);
}

function playNullDefender(ctx: PlayContext): Card {
  const { view, type, legal } = ctx;
  const trick = view.currentTrick.cards;
  const declarer = view.declarer!;
  if (trick.length === 0) return lowest(legal, type);
  const winnerSeat = currentWinnerSeat(view, type)!;
  const declarerPlayed = trick.length > ((declarer - view.currentTrick.leader + 3) % 3);
  if (declarerPlayed) {
    // Alleinspieler liegt vorn: drunter bleiben, damit er den Stich behält
    if (winnerSeat === declarer) {
      const under = legal.filter((c) => !wouldWin(trick, c, type));
      if (under.length > 0) return highest(under, type);
    }
    return lowest(legal, type);
  }
  // Alleinspieler kommt noch: niedrig spielen, damit er drüber muss
  return lowest(legal, type);
}

// ---------------------------------------------------------------------------
// Ramsch
// ---------------------------------------------------------------------------

function playRamsch(ctx: PlayContext): Card {
  const { view, type, legal } = ctx;
  const trick = view.currentTrick.cards;
  if (trick.length === 0) return lowest(legal, type);
  const under = legal.filter((c) => !wouldWin(trick, c, type));
  if (under.length > 0) return richest(under, type); // Augen loswerden, ohne zu stechen
  // Muss stechen: als Letzter mit der höchsten Karte (sie wird man sonst später nicht los)
  if (trick.length === 2) return highest(legal, type);
  return cheapest(legal, type);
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

