/**
 * Erzählt den Spielverlauf für Einsteiger: was in jeder Phase passiert, warum ein Stich
 * an wen geht, wie die Augen sich zusammenrechnen und wie am Ende abgerechnet wird.
 */
import { cardPoints, sumPoints } from '../cards';
import { positionsFor } from '../bidding';
import { declarationName, gameTypeName } from '../explain';
import { baseValue, evaluateGame, nullValue } from '../gameValue';
import type { GameState } from '../game';
import { effectiveSuit, isTrump, trumpOrder } from '../rules/order';
import { trickWinner } from '../rules/trick';
import { LOSS_PENALTY, OPPONENT_BONUS, WIN_BONUS } from '../scoring';
import type { GameType, Seat, Trick } from '../types';
import { cap, type Naming } from './naming';
import type { Names } from './types';

const POSITION_WORD = {
  vorhand: 'Vorhand',
  mittelhand: 'Mittelhand',
  hinterhand: 'Hinterhand',
} as const;

function positionOf(seat: Seat, dealer: Seat): keyof typeof POSITION_WORD {
  const p = positionsFor(dealer);
  return p.vorhand === seat ? 'vorhand' : p.mittelhand === seat ? 'mittelhand' : 'hinterhand';
}

/** „Jo und Mia“ bzw. „du und Mia“: die beiden Sitze außer `seat`. */
function others(seat: Seat, names: Names, kasus: 'nom' | 'akk' = 'nom'): string {
  const [a, b] = ([0, 1, 2] as Seat[]).filter((s) => s !== seat);
  const n = (s: Seat) => (s === 0 ? (kasus === 'akk' ? 'dich' : 'du') : names[s]);
  return `${n(a!)} und ${n(b!)}`;
}

/** Text zum Beginn eines Spiels: wer gibt, wo du sitzt, worum es geht. */
export function gameStartText(s: GameState, names: Names): string {
  const p = positionsFor(s.dealer);
  const dealer = s.dealer === 0 ? 'Du gibst' : `${names[s.dealer]} gibt`;
  const mine = POSITION_WORD[positionOf(0, s.dealer)];
  return (
    `Neues Spiel. ${dealer}, jeder hat 10 Karten, 2 liegen als Skat in der Mitte. ` +
    `Du sitzt in ${mine}. Zuerst wird gereizt: Wer am höchsten bietet, spielt allein gegen die beiden anderen ` +
    `und braucht 61 von 120 Augen. ${p.mittelhand === 0 ? 'Du' : names[p.mittelhand]} beginnt und bietet ${
      p.vorhand === 0 ? 'dir' : names[p.vorhand]
    } Zahlen an.`
  );
}

/** Text, wenn eine neue Phase beginnt. `before` ist der Stand vor der Aktion, `after` danach. */
export function phaseText(
  before: GameState,
  after: GameState,
  names: Names,
  naming: Naming,
): string | undefined {
  if (before.phase === after.phase) return undefined;
  const d = after.declarer;
  const who = d === 0 ? 'Du' : d !== undefined ? names[d] : '';
  switch (after.phase) {
    case 'handfrage':
      return (
        `Das Reizen ist vorbei: ${who} ${d === 0 ? 'hast' : 'hat'} mit ${after.bid} am höchsten geboten und ` +
        `${d === 0 ? 'bist' : 'ist'} Alleinspieler. ${cap(others(d!, names))} sind jetzt Gegenspieler und halten zusammen. ` +
        `Als Nächstes wird entschieden, ob der Skat aufgenommen oder Hand gespielt wird.`
      );
    case 'druecken':
      return d === 0
        ? 'Du hast jetzt 12 Karten. Lege zwei davon verdeckt weg (drücken). Ihre Augen zählen am Ende für dich.'
        : undefined;
    case 'ansage':
      return d === 0
        ? 'Jetzt sagst du an, was gespielt wird: welche Farbe Trumpf ist, Grand oder Null.'
        : undefined;
    case 'kontra':
      return 'Die Gegenspieler dürfen jetzt Kontra sagen, wenn sie glauben, dass der Alleinspieler verliert. Dann zählt das Spiel doppelt.';
    case 'spiel': {
      if (after.ramsch) {
        return 'Alle haben gepasst, also wird Ramsch gespielt: Jeder spielt für sich, nur die Buben sind Trumpf, und wer die meisten Augen sammelt, verliert.';
      }
      const decl = after.declaration!;
      const vorhand = positionsFor(after.dealer).vorhand;
      const team = others(d!, names);
      return (
        `Los geht's: ${who} ${d === 0 ? 'spielst' : 'spielt'} ${declarationName(decl, naming.suit)} allein gegen ${others(d!, names, 'akk')}. ` +
        (decl.type.kind === 'null'
          ? `${who} darf keinen einzigen Stich bekommen. `
          : `${who} ${d === 0 ? 'brauchst' : 'braucht'} mindestens 61 Augen, ${team} gewinnen schon mit 60. `) +
        `${vorhand === 0 ? 'Du spielst' : `${names[vorhand]} spielt`} die erste Karte aus.`
      );
    }
    case 'ende':
      return undefined;
    default:
      return undefined;
  }
}

/** Warum gewinnt die Karte den Stich? */
function winReason(trick: Trick, type: GameType, naming: Naming): string {
  const w = trickWinner(trick.cards, type);
  const card = trick.cards[w]!;
  const lead = trick.cards[0]!;
  const leadSuit = effectiveSuit(lead, type);
  if (type.kind === 'null') {
    return `${cap(naming.nom(card))} ist die höchste ${naming.suit(card.suit)}-Karte im Stich.`;
  }
  if (isTrump(card, type) && leadSuit !== 'trumpf') {
    return `${cap(naming.nom(card))} ist Trumpf und sticht die ausgespielte Farbe.`;
  }
  if (leadSuit === 'trumpf') return `${cap(naming.nom(card))} ist der höchste Trumpf im Stich.`;
  const othersFollowed = trick.cards.slice(1).some((c) => effectiveSuit(c, type) === leadSuit);
  if (w === 0 && !othersFollowed) {
    return `Niemand sonst hatte ${naming.suit(card.suit)}, und niemand hat gestochen. Also gewinnt die ausgespielte Karte.`;
  }
  return `${cap(naming.nom(card))} ist die höchste ${naming.suit(card.suit)}-Karte im Stich.`;
}

/** „Pik-Ass 11 + Pik-Zehn 10 + Pik-König 4 = 25 Augen“ */
export function pointsFormula(trick: Trick, naming: Naming): string {
  const total = sumPoints(trick.cards);
  const parts = trick.cards.map((c) => `${naming.card(c)} ${cardPoints(c)}`).join(' + ');
  return `${parts} = ${total} ${total === 1 ? 'Auge' : 'Augen'}`;
}

/** Zusammenfassung eines Stichs mit Begründung und Rechnung. */
export function trickExplanation(
  trick: Trick,
  type: GameType,
  names: Names,
  naming: Naming,
): string {
  const who = trick.winner === 0 ? 'Du bekommst' : `${names[trick.winner!]} bekommt`;
  return `${who} den Stich. ${winReason(trick, type, naming)} ${pointsFormula(trick, naming)}.`;
}

/** Laufender Augenstand, z. B. für eine Statuszeile. */
export function scoreLine(s: GameState, names: Names): string | undefined {
  if (s.phase !== 'spiel' && s.phase !== 'ende') return undefined;
  const pts = [0, 0, 0];
  for (const t of s.tricks) pts[t.winner!]! += sumPoints(t.cards);
  if (s.ramsch) return `Augen bisher: du ${pts[0]}, ${names[1]} ${pts[1]}, ${names[2]} ${pts[2]}.`;
  const d = s.declarer!;
  if (s.declaration?.type.kind === 'null') {
    const tricks = s.tricks.filter((t) => t.winner === d).length;
    return `${d === 0 ? 'Du hast' : `${names[d]} hat`} bisher ${tricks} Stiche. Beim Null darf es keiner sein.`;
  }
  const declPts = pts[d]!;
  const team = pts[0]! + pts[1]! + pts[2]! - declPts;
  const declName = d === 0 ? 'Du (allein)' : `${names[d]} (allein)`;
  const team2 = `${others(d, names).replace(/^du/, 'Du')} zusammen ${team}`;
  if (s.phase === 'ende') {
    // Jetzt wird der Skat aufgedeckt und zählt für den Alleinspieler.
    const skat = sumPoints(s.pushed ?? s.skat);
    return `Endstand: ${declName} ${declPts + skat} (davon ${skat} aus dem Skat), ${team2}.`;
  }
  // Den Skat kennt während des Spiels nur der Alleinspieler selbst.
  const skat = d === 0 ? sumPoints(s.pushed ?? []) : 0;
  return (
    `Augen bisher: ${declName} ${declPts}${skat > 0 ? ` + ${skat} im Skat` : ''}, ${team2}. ` +
    `Zum Gewinnen braucht der Alleinspieler 61.`
  );
}

/** Ausführliche Abrechnung für Einsteiger, Zeile für Zeile. */
export function resultExplanation(
  s: GameState,
  names: Names,
  naming: Naming,
  bock = false,
): string[] {
  const r = s.result;
  if (!r) return [];
  if (r.kind === 'eingepasst') {
    return [
      'Alle haben gepasst, niemand wollte allein spielen. Das Spiel zählt nicht, die Karten werden neu gegeben.',
    ];
  }
  if (r.kind === 'ramsch') {
    return [
      'Im Ramsch verliert, wer die meisten Augen hat. Diese Augen bekommt er als Minuspunkte.',
      'Wer keinen einzigen Stich hatte, ist „Jungfrau“: Dann zählen die Minuspunkte doppelt.',
    ];
  }
  const d = r.declarer;
  const you = d === 0;
  const who = you ? 'Du' : names[d];
  const decl = r.declaration;
  const lines: string[] = [];
  const type = decl.type;

  // 1. Gewonnen oder verloren?
  if (type.kind === 'null') {
    lines.push(
      r.won
        ? `${who} ${you ? 'hast' : 'hat'} keinen einzigen Stich bekommen. Damit ist das Nullspiel gewonnen.`
        : `${who} ${you ? 'hast' : 'hat'} einen Stich bekommen. Damit ist das Nullspiel verloren.`,
    );
  } else {
    const skat = sumPoints(s.pushed ?? s.skat);
    lines.push(
      `${who} ${you ? 'hast' : 'hat'} ${r.declarerPoints} Augen (darin ${skat} Augen aus dem Skat), ` +
        `${others(d, names)} zusammen ${120 - r.declarerPoints}. ` +
        (r.declarerPoints >= 61
          ? 'Mindestens 61 sind erreicht.'
          : 'Für den Sieg wären 61 nötig gewesen.'),
    );
  }

  // 2. Spielwert
  if (type.kind === 'null') {
    lines.push(
      `Ein ${declarationName(decl, naming.suit)} hat immer den festen Wert ${nullValue(decl)}.`,
    );
  } else {
    const ev = evaluateGame({
      declaration: decl,
      declarerCards: [...s.initialHands[d]!, ...s.skat],
      bid: r.bid,
      declarerPoints: r.declarerPoints,
      declarerTricks: s.tricks.filter((t) => t.winner === d).length,
      totalTricks: s.tricks.length,
    });
    const sp = ev.spitzen!;
    const base = baseValue(type);
    const top = trumpOrder(type)
      .slice(0, sp.count)
      .map((c) => naming.card(c));
    const list = top.length > 1 ? `${top.slice(0, -1).join(', ')} und ${top.at(-1)}` : top[0];
    lines.push(`Der Grundwert von ${gameTypeName(type, naming.suit)} ist ${base}.`);
    const stufen: string[] = [
      sp.mit
        ? `„mit ${sp.count}“: ${who} ${you ? 'hattest' : 'hatte'} die obersten Trümpfe ${list} (${sp.count})`
        : `„ohne ${sp.count}“: ${who} fehlten die obersten Trümpfe ${list} (${sp.count})`,
      '„Spiel“: kommt immer dazu (1)',
    ];
    if (decl.hand) stufen.push('„Hand“: ohne Skat gespielt (1)');
    if (ev.schneider || decl.schneiderAngesagt)
      stufen.push('„Schneider“: eine Seite hatte 30 Augen oder weniger (1)');
    if (decl.schneiderAngesagt) stufen.push('„Schneider angesagt“ (1)');
    if (ev.schwarz || decl.schwarzAngesagt)
      stufen.push('„Schwarz“: eine Seite hat keinen Stich bekommen (1)');
    if (decl.schwarzAngesagt) stufen.push('„Schwarz angesagt“ (1)');
    if (decl.ouvert) stufen.push('„Ouvert“: mit offenen Karten (1)');
    lines.push(`Die Stufen: ${stufen.join(', ')}. Zusammen ${ev.multiplier} Stufen.`);
    lines.push(`Spielwert: ${ev.multiplier} × ${base} = ${ev.multiplier * base}.`);
    if (ev.ueberreizt) {
      lines.push(
        `Gereizt war aber bis ${r.bid}. Das Spiel ist weniger wert als das Gebot, also überreizt und verloren. ` +
          `Gewertet wird dann das nächste Vielfache von ${base}, das ${r.bid} erreicht: ${ev.value}.`,
      );
    } else if (r.bid > 18) {
      lines.push(`Gereizt war bis ${r.bid}. Das Spiel ist mindestens so viel wert, also passt es.`);
    }
  }

  // 3. Punkte für die Liste (Seeger-Fabian)
  const factors: string[] = [];
  let value = r.value;
  if (r.kontra >= 1) {
    factors.push(r.kontra === 2 ? 'mal 4 wegen Kontra und Re' : 'mal 2 wegen Kontra');
    value *= 2 ** r.kontra;
  }
  if (bock) {
    factors.push('mal 2 wegen Bock');
    value *= 2;
  }
  const valueText = factors.length
    ? `${r.value}, ${factors.join(' und ')}, also ${value}`
    : `${value}`;
  if (r.won) {
    lines.push(
      `Punkte für die Liste: Spielwert ${valueText}, plus ${WIN_BONUS} für den Sieg = ${value + WIN_BONUS} Punkte für ${who === 'Du' ? 'dich' : who}.`,
    );
  } else {
    lines.push(
      `Punkte für die Liste: Bei einem verlorenen Spiel zählt der Spielwert doppelt, dazu ${LOSS_PENALTY} Strafpunkte: ` +
        `2 × ${value} + ${LOSS_PENALTY} = ${2 * value + LOSS_PENALTY} Punkte Abzug für ${who === 'Du' ? 'dich' : who}. ` +
        `${cap(others(d, names))} bekommen je ${OPPONENT_BONUS} Punkte.`,
    );
  }
  return lines;
}
