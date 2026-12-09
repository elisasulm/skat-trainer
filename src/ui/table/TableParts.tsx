/**
 * Bausteine am Tisch: Gegnerplätze, eigene Hand, Stichmitte.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { cardKey, containsCard, sameCard } from '../../engine/cards';
import { positionsFor } from '../../engine/bidding';
import { effectiveSuit, isTrump, strength } from '../../engine/rules/order';
import type { BidAction } from '../../engine/bidding';
import type { Card, GameType, Seat, Trick } from '../../engine/types';
import { CardBack, CardFace } from '../cards/Card';
import type { DeckStyle } from '../cards/suits';
import { LEVEL_NAME, type Persona } from '../personas';
import { Avatar } from './Avatar';

/** Farbreihenfolge zur Anzeige: Farben im Wechsel schwarz/rot. */
const DISPLAY_SUITS = ['kreuz', 'herz', 'pik', 'karo'] as const;

/** Sortiert für die Anzeige: Buben (bzw. Trümpfe) zuerst, Farben abwechselnd. */
export function displaySort(hand: readonly Card[], type?: GameType): Card[] {
  const t: GameType = type ?? { kind: 'grand' };
  const group = (c: Card) => {
    const s = effectiveSuit(c, t);
    if (s === 'trumpf') return -1;
    // Trumpffarbe steht schon vorne, Rest im Farbwechsel
    return DISPLAY_SUITS.indexOf(s);
  };
  return [...hand].sort((a, b) => group(a) - group(b) || strength(b, t) - strength(a, t));
}

export function positionName(seat: Seat, dealer: Seat): string {
  const p = positionsFor(dealer);
  if (p.vorhand === seat) return 'Vorhand';
  if (p.mittelhand === seat) return 'Mittelhand';
  return 'Hinterhand';
}

/** Kurzer Text für die Sprechblase nach einer Reizaktion. */
export function bidBubble(a: BidAction | undefined): string | null {
  if (!a) return null;
  if (a.type === 'sagen') return String(a.value);
  if (a.type === 'hoeren') return 'Ja';
  return 'Passe';
}

interface OpponentProps {
  persona: Persona;
  seat: Seat;
  side: 'left' | 'right';
  cardCount: number;
  position: string;
  isDeclarer: boolean;
  active: boolean;
  bubble: string | null;
  openHand?: readonly Card[];
  deck: DeckStyle;
  type?: GameType;
}

export function OpponentSeat(p: OpponentProps) {
  return (
    <div className={`opponent opponent-${p.side} ${p.active ? 'is-active' : ''}`}>
      <div className="opponent-head">
        <div className="avatar-wrap">
          <Avatar look={p.persona.look} label={`Porträt von ${p.persona.name}`} />
          {p.bubble && <div className={`bubble bubble-${p.side}`}>{p.bubble}</div>}
        </div>
        <div className="opponent-meta">
          <strong>{p.persona.name}</strong>
          <span className="tag">{LEVEL_NAME[p.persona.level]}</span>
          <span className="pos">
            {p.position}
            {p.isDeclarer && ' · spielt'}
          </span>
        </div>
      </div>
      {p.openHand ? (
        <div className="open-hand">
          {displaySort(p.openHand, p.type).map((c) => (
            <CardFace key={cardKey(c)} card={c} deck={p.deck} className="card card-mini" />
          ))}
        </div>
      ) : (
        <div className="backs" aria-label={`${p.cardCount} Karten`}>
          {Array.from({ length: p.cardCount }, (_, i) => (
            <CardBack key={i} className="card card-back-mini" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Breite eines Elements beobachten (für die Fächerung der Hand). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(360);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e!.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

interface HandProps {
  cards: readonly Card[];
  deck: DeckStyle;
  type?: GameType;
  /** Spielbare Karten (andere werden abgedunkelt). undefined = keine Auswahl möglich. */
  playable?: readonly Card[];
  selected?: readonly Card[];
  /** Karten, die gerade neu dazugekommen sind (Skat). */
  fresh?: readonly Card[];
  /** Vom Trainer empfohlene Karten (leuchten). */
  hint?: readonly Card[];
  /** Trümpfe mit einem kleinen „T“ markieren (Lernhilfe). */
  markTrumps?: boolean;
  onPick?: (c: Card) => void;
}

export function Hand({
  cards,
  deck,
  type,
  playable,
  selected = [],
  fresh = [],
  hint = [],
  markTrumps = false,
  onPick,
}: HandProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const sorted = displaySort(cards, type);
  const cardW = Math.min(104, Math.max(58, width / 5.4));
  const n = sorted.length;
  const usable = width - 28; // Platz für die gedrehten Randkarten
  const step = n > 1 ? Math.min(cardW * 0.72, (usable - cardW) / (n - 1)) : 0;
  return (
    <div className="hand" ref={ref} style={{ height: cardW * 1.5 + 22 }}>
      <div className="hand-row" style={{ width: cardW + step * (n - 1) }}>
        {sorted.map((c, i) => {
          const canPlay = playable ? containsCard(playable, c) : false;
          const isSel = selected.some((s) => sameCard(s, c));
          const isFresh = fresh.some((s) => sameCard(s, c));
          const isHint = hint.some((s) => sameCard(s, c));
          const trump = markTrumps && type !== undefined && isTrump(c, type);
          const mid = (n - 1) / 2;
          const tilt = (i - mid) * (n > 10 ? 1.1 : 1.5);
          const lift = Math.abs(i - mid) ** 2 * 0.45 - mid * mid * 0.45; // Bogen nach oben, Randkarten bleiben sichtbar
          return (
            <button
              key={cardKey(c)}
              type="button"
              className={`hand-card ${canPlay ? 'can-play' : ''} ${playable && !canPlay ? 'dimmed' : ''} ${isSel ? 'selected' : ''} ${isFresh ? 'fresh' : ''} ${isHint ? 'hinted' : ''} ${trump ? 'trump' : ''}`}
              style={{
                left: i * step,
                width: cardW,
                transform: `translateY(${lift - (isSel ? 18 : 0)}px) rotate(${tilt}deg)`,
                zIndex: i,
              }}
              disabled={!canPlay}
              onClick={() => onPick?.(c)}
            >
              <CardFace card={c} deck={deck} className="card" />
              {trump && <span className="sr-only">, Trumpf</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Sitz → Platz in der Stichmitte. */
const SLOT: Record<Seat, string> = { 0: 'slot-bottom', 1: 'slot-left', 2: 'slot-right' };

export function TrickArea({
  trick,
  deck,
  skatBacks,
  winner,
  onTap,
}: {
  trick: Trick | null;
  deck: DeckStyle;
  skatBacks: number;
  winner?: Seat;
  onTap?: () => void;
}) {
  return (
    <div
      className="trick-area"
      onClick={onTap}
      role={onTap ? 'button' : undefined}
      aria-label={onTap ? 'Weiter' : undefined}
    >
      {skatBacks > 0 && (
        <div className="skat">
          {Array.from({ length: skatBacks }, (_, i) => (
            <CardBack key={i} className="card skat-card" />
          ))}
        </div>
      )}
      {trick?.cards.map((c, i) => {
        const seat = ((trick.leader + i) % 3) as Seat;
        return (
          <div
            key={cardKey(c)}
            className={`trick-card ${SLOT[seat]} ${winner !== undefined ? `to-${SLOT[winner]}` : ''}`}
          >
            <CardFace card={c} deck={deck} className="card" />
          </div>
        );
      })}
    </div>
  );
}
