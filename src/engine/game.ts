/**
 * Spielablauf eines einzelnen Skatspiels als Zustandsautomat.
 *
 * Phasen:
 *   reizen → handfrage → (druecken → ansage) → [kontra] → spiel → ende
 *   reizen → ende (eingepasst) oder → spiel (Ramsch, falls eingeschaltet)
 *
 * Alle Funktionen sind rein: `applyAction` liefert einen neuen Zustand und wirft
 * einen Fehler bei jeder regelwidrigen Aktion. UI, KI und Analyse nutzen denselben Code.
 */
import { ALL_CARDS, containsCard, removeCard, sameCard, sumPoints } from './cards';
import {
  applyBid,
  createBidding,
  positionsFor,
  whoseTurn,
  type BidAction,
  type BiddingState,
} from './bidding';
import { canDeclare, declaration as makeDeclaration, evaluateGame } from './gameValue';
import { legalCards } from './rules/legal';
import { trickWinner } from './rules/trick';
import { createRng, randomSeed, shuffle } from './rng';
import type { GameResult, SeatScores } from './scoring';
import type {
  Card,
  Declaration,
  GameType,
  KontraLevel,
  RuleOptions,
  Seat,
  Suit,
  Trick,
} from './types';

export type Phase = 'reizen' | 'handfrage' | 'druecken' | 'ansage' | 'kontra' | 'spiel' | 'ende';

export type GameAction =
  | { type: 'reizen'; bid: BidAction }
  | { type: 'skatAufnehmen'; seat: Seat }
  | { type: 'druecken'; seat: Seat; cards: readonly Card[] }
  | { type: 'ansagen'; seat: Seat; declaration: Declaration }
  | { type: 'kontra'; seat: Seat; sagt: boolean }
  | { type: 'karte'; seat: Seat; card: Card };

export interface GameState {
  readonly seed: number;
  readonly dealer: Seat;
  readonly rules: RuleOptions;
  readonly phase: Phase;
  /** Aktuelle Hände (während des Drückens hat der Alleinspieler 12 Karten). */
  readonly hands: readonly (readonly Card[])[];
  /** Hände direkt nach dem Geben, für Spielprotokoll und Analyse. */
  readonly initialHands: readonly (readonly Card[])[];
  /** Der ursprüngliche Skat. */
  readonly skat: readonly Card[];
  readonly bidding: BiddingState;
  readonly declarer?: Seat;
  readonly bid?: number;
  readonly skatTaken: boolean;
  /** Gedrückte Karten (bei Handspiel: der unberührte Skat). */
  readonly pushed?: readonly Card[];
  readonly declaration?: Declaration;
  readonly kontra: KontraLevel;
  /** Wer in der Kontra-Phase noch gefragt wird, in Reihenfolge. */
  readonly kontraQueue: readonly Seat[];
  readonly ramsch: boolean;
  readonly tricks: readonly Trick[];
  readonly currentTrick: Trick;
  readonly result?: GameResult;
}

export interface CreateGameOptions {
  dealer: Seat;
  rules: RuleOptions;
  seed?: number;
  /** Feste Verteilung, z. B. für Tests und Trainingsaufgaben. */
  deal?: { hands: readonly (readonly Card[])[]; skat: readonly Card[] };
}

/** Spielart des Ramsch: wie Grand, nur Buben sind Trumpf. */
const RAMSCH_TYPE: GameType = { kind: 'grand' };

export function createGame(opts: CreateGameOptions): GameState {
  const seed = opts.seed ?? randomSeed();
  let hands: Card[][];
  let skat: Card[];
  if (opts.deal) {
    hands = opts.deal.hands.map((h) => [...h]);
    skat = [...opts.deal.skat];
  } else {
    const deck = shuffle(ALL_CARDS, createRng(seed));
    // Vorhand bekommt die ersten zehn Karten, dann Mittelhand, dann Hinterhand.
    const p = positionsFor(opts.dealer);
    hands = [[], [], []];
    hands[p.vorhand] = deck.slice(0, 10);
    hands[p.mittelhand] = deck.slice(10, 20);
    hands[p.hinterhand] = deck.slice(20, 30);
    skat = deck.slice(30);
  }
  const vorhand = positionsFor(opts.dealer).vorhand;
  return {
    seed,
    dealer: opts.dealer,
    rules: opts.rules,
    phase: 'reizen',
    hands,
    initialHands: hands,
    skat,
    bidding: createBidding(opts.dealer),
    skatTaken: false,
    kontra: 0,
    kontraQueue: [],
    ramsch: false,
    tricks: [],
    currentTrick: { leader: vorhand, cards: [] },
  };
}

/** Spielart, die gerade gilt (Ramsch wie Grand). */
export function gameTypeOf(s: Pick<GameState, 'ramsch' | 'declaration'>): GameType | undefined {
  if (s.ramsch) return RAMSCH_TYPE;
  return s.declaration?.type;
}

export function nextSeat(seat: Seat): Seat {
  return ((seat + 1) % 3) as Seat;
}

/** Wer muss gerade entscheiden? null am Spielende. */
export function currentActor(s: GameState): Seat | null {
  switch (s.phase) {
    case 'reizen':
      return whoseTurn(s.bidding)?.seat ?? null;
    case 'handfrage':
    case 'druecken':
    case 'ansage':
      return s.declarer!;
    case 'kontra':
      return s.kontraQueue[0] ?? null;
    case 'spiel': {
      const t = s.currentTrick;
      return ((t.leader + t.cards.length) % 3) as Seat;
    }
    case 'ende':
      return null;
  }
}

function assertActor(s: GameState, seat: Seat) {
  if (currentActor(s) !== seat) throw new Error('Dieser Spieler ist nicht am Zug');
}

function setHand(hands: readonly (readonly Card[])[], seat: Seat, hand: readonly Card[]) {
  return hands.map((h, i) => (i === seat ? hand : h));
}

export function applyAction(s: GameState, a: GameAction): GameState {
  switch (a.type) {
    case 'reizen': {
      if (s.phase !== 'reizen') throw new Error('Das Reizen ist vorbei');
      const bidding = applyBid(s.bidding, a.bid);
      const r = bidding.result;
      if (!r) return { ...s, bidding };
      if (r.kind === 'spieler') {
        return { ...s, bidding, phase: 'handfrage', declarer: r.seat, bid: r.value };
      }
      // Eingepasst
      if (s.rules.ramsch) return { ...s, bidding, phase: 'spiel', ramsch: true };
      return { ...s, bidding, phase: 'ende', result: { kind: 'eingepasst' } };
    }

    case 'skatAufnehmen': {
      if (s.phase !== 'handfrage') throw new Error('Jetzt kann der Skat nicht aufgenommen werden');
      assertActor(s, a.seat);
      const hand = [...s.hands[a.seat]!, ...s.skat];
      return { ...s, phase: 'druecken', skatTaken: true, hands: setHand(s.hands, a.seat, hand) };
    }

    case 'druecken': {
      if (s.phase !== 'druecken') throw new Error('Jetzt wird nicht gedrückt');
      assertActor(s, a.seat);
      if (a.cards.length !== 2 || sameCard(a.cards[0]!, a.cards[1]!)) {
        throw new Error('Es müssen genau zwei Karten gedrückt werden');
      }
      let hand: readonly Card[] = s.hands[a.seat]!;
      for (const c of a.cards) hand = removeCard(hand, c);
      return { ...s, phase: 'ansage', pushed: a.cards, hands: setHand(s.hands, a.seat, hand) };
    }

    case 'ansagen': {
      if (s.phase !== 'handfrage' && s.phase !== 'ansage')
        throw new Error('Jetzt wird nicht angesagt');
      assertActor(s, a.seat);
      const d = a.declaration;
      if (s.phase === 'handfrage' && !d.hand) throw new Error('Ohne Skataufnahme nur Handspiel');
      if (s.phase === 'ansage' && d.hand) throw new Error('Nach Skataufnahme kein Handspiel');
      if (!canDeclare(d, s.bid!)) throw new Error('Diese Ansage ist nicht erlaubt');
      const pushed = s.phase === 'handfrage' ? s.skat : s.pushed;
      const next: GameState = { ...s, declaration: d, pushed };
      if (s.rules.kontraRe) {
        const first = nextSeat(a.seat);
        return { ...next, phase: 'kontra', kontraQueue: [first, nextSeat(first)] };
      }
      return { ...next, phase: 'spiel' };
    }

    case 'kontra': {
      if (s.phase !== 'kontra') throw new Error('Jetzt kein Kontra');
      assertActor(s, a.seat);
      const rest = s.kontraQueue.slice(1);
      if (a.seat === s.declarer) {
        // Antwort des Alleinspielers auf Kontra
        return { ...s, kontra: a.sagt ? 2 : 1, kontraQueue: [], phase: 'spiel' };
      }
      if (a.sagt) return { ...s, kontra: 1, kontraQueue: [s.declarer!] };
      if (rest.length === 0) return { ...s, kontraQueue: [], phase: 'spiel' };
      return { ...s, kontraQueue: rest };
    }

    case 'karte':
      return playCard(s, a.seat, a.card);
  }
}

function playCard(s: GameState, seat: Seat, card: Card): GameState {
  if (s.phase !== 'spiel') throw new Error('Jetzt wird nicht gespielt');
  assertActor(s, seat);
  const type = gameTypeOf(s)!;
  const hand = s.hands[seat]!;
  if (!containsCard(hand, card)) throw new Error('Diese Karte hat der Spieler nicht');
  if (!containsCard(legalCards(hand, s.currentTrick.cards, type), card)) {
    throw new Error('Farbe muss bedient werden');
  }
  const hands = setHand(s.hands, seat, removeCard(hand, card));
  const trickCards = [...s.currentTrick.cards, card];
  if (trickCards.length < 3) {
    return { ...s, hands, currentTrick: { ...s.currentTrick, cards: trickCards } };
  }
  // Stich ist vollständig
  const leader = s.currentTrick.leader;
  const winner = ((leader + trickWinner(trickCards, type)) % 3) as Seat;
  const tricks = [...s.tricks, { leader, cards: trickCards, winner }];
  const next: GameState = { ...s, hands, tricks, currentTrick: { leader: winner, cards: [] } };

  const nullLost = s.declaration?.type.kind === 'null' && winner === s.declarer;
  if (tricks.length === 10 || nullLost) return finishGame(next);
  return next;
}

/** Augen je Sitz aus den Stichen (ohne Skat). */
export function trickPoints(tricks: readonly Trick[]): SeatScores {
  const p: SeatScores = [0, 0, 0];
  for (const t of tricks) if (t.winner !== undefined) p[t.winner] += sumPoints(t.cards);
  return p;
}

function finishGame(s: GameState): GameState {
  const points = trickPoints(s.tricks);
  if (s.ramsch) {
    const last = s.tricks.at(-1)!.winner!;
    points[last] += sumPoints(s.skat);
    const tricks: SeatScores = [0, 0, 0];
    for (const t of s.tricks) tricks[t.winner!]++;
    return { ...s, phase: 'ende', result: { kind: 'ramsch', points, tricks } };
  }
  const declarer = s.declarer!;
  const d = s.declaration!;
  const declarerPoints = points[declarer] + sumPoints(s.pushed ?? []);
  const declarerTricks = s.tricks.filter((t) => t.winner === declarer).length;
  const ev = evaluateGame({
    declaration: d,
    declarerCards: [...s.initialHands[declarer]!, ...s.skat],
    bid: s.bid!,
    declarerPoints,
    declarerTricks,
    totalTricks: s.tricks.length,
  });
  return {
    ...s,
    phase: 'ende',
    result: {
      kind: 'normal',
      declarer,
      declaration: d,
      bid: s.bid!,
      won: ev.won,
      value: ev.value,
      declarerPoints,
      ueberreizt: ev.ueberreizt,
      schneider: ev.schneider,
      schwarz: ev.schwarz,
      kontra: s.kontra,
    },
  };
}

// ---------------------------------------------------------------------------
// Erlaubte Aktionen (für KI, Simulation und Hinweise)
// ---------------------------------------------------------------------------

const SUIT_LIST: readonly Suit[] = ['kreuz', 'pik', 'herz', 'karo'];
export const ALL_GAME_TYPES: readonly GameType[] = [
  ...SUIT_LIST.map((trump) => ({ kind: 'farbe', trump }) as const),
  { kind: 'grand' },
  { kind: 'null' },
];

/** Alle Ansagen, die in der aktuellen Phase erlaubt sind. */
export function legalDeclarations(s: GameState): Declaration[] {
  const hand = s.phase === 'handfrage';
  const out: Declaration[] = [];
  for (const type of ALL_GAME_TYPES) {
    const variants =
      type.kind === 'null'
        ? [makeDeclaration(type, { hand }), makeDeclaration(type, { hand, ouvert: true })]
        : hand
          ? [
              makeDeclaration(type, { hand }),
              makeDeclaration(type, { hand, schneiderAngesagt: true }),
              makeDeclaration(type, { hand, schwarzAngesagt: true }),
              makeDeclaration(type, { ouvert: true }),
            ]
          : [makeDeclaration(type)];
    out.push(...variants.filter((d) => canDeclare(d, s.bid ?? 18)));
  }
  return out;
}

/** Alle regelkonformen Aktionen für den Spieler am Zug. */
export function legalActions(s: GameState): GameAction[] {
  const seat = currentActor(s);
  if (seat === null) return [];
  switch (s.phase) {
    case 'reizen': {
      const turn = whoseTurn(s.bidding)!;
      const actions: GameAction[] = [{ type: 'reizen', bid: { type: 'passen', seat } }];
      if (turn.role === 'hoeren') actions.push({ type: 'reizen', bid: { type: 'hoeren', seat } });
      else if (Number.isFinite(turn.minimum)) {
        actions.push({ type: 'reizen', bid: { type: 'sagen', seat, value: turn.minimum } });
      }
      return actions;
    }
    case 'handfrage':
      return [
        { type: 'skatAufnehmen', seat },
        ...legalDeclarations(s).map(
          (declaration) => ({ type: 'ansagen', seat, declaration }) as const,
        ),
      ];
    case 'druecken': {
      const h = s.hands[seat]!;
      const out: GameAction[] = [];
      for (let i = 0; i < h.length; i++)
        for (let j = i + 1; j < h.length; j++)
          out.push({ type: 'druecken', seat, cards: [h[i]!, h[j]!] });
      return out;
    }
    case 'ansage':
      return legalDeclarations(s).map((declaration) => ({ type: 'ansagen', seat, declaration }));
    case 'kontra':
      return [
        { type: 'kontra', seat, sagt: false },
        { type: 'kontra', seat, sagt: true },
      ];
    case 'spiel':
      return legalCards(s.hands[seat]!, s.currentTrick.cards, gameTypeOf(s)!).map((card) => ({
        type: 'karte',
        seat,
        card,
      }));
    case 'ende':
      return [];
  }
}

// ---------------------------------------------------------------------------
// Spielersicht: was darf ein Sitz wissen? (Grundlage für faire KI und Hinweise)
// ---------------------------------------------------------------------------

export interface PlayerView {
  seat: Seat;
  phase: Phase;
  hand: readonly Card[];
  /** Den Skat kennt nur der Alleinspieler, und nur nach Aufnahme bzw. nach dem Spiel. */
  skat?: readonly Card[];
  /** Vom Alleinspieler gedrückte Karten (nur für ihn selbst). */
  pushed?: readonly Card[];
  /** Offen liegende Hände (Ouvert). */
  openHands: Partial<Record<Seat, readonly Card[]>>;
  declarer?: Seat;
  declaration?: Declaration;
  bid?: number;
  kontra: KontraLevel;
  ramsch: boolean;
  tricks: readonly Trick[];
  currentTrick: Trick;
  bidding: BiddingState;
  dealer: Seat;
}

export function playerView(s: GameState, seat: Seat): PlayerView {
  const openHands: Partial<Record<Seat, readonly Card[]>> = {};
  if (s.declaration?.ouvert && s.declarer !== undefined && s.declarer !== seat) {
    openHands[s.declarer] = s.hands[s.declarer]!;
  }
  const isDeclarer = s.declarer === seat;
  return {
    seat,
    phase: s.phase,
    hand: s.hands[seat]!,
    skat: (isDeclarer && s.skatTaken) || s.phase === 'ende' ? s.skat : undefined,
    pushed: isDeclarer && s.skatTaken ? s.pushed : undefined,
    openHands,
    declarer: s.declarer,
    declaration: s.declaration,
    bid: s.bid,
    kontra: s.kontra,
    ramsch: s.ramsch,
    tricks: s.tricks,
    currentTrick: s.currentTrick,
    bidding: s.bidding,
    dealer: s.dealer,
  };
}
