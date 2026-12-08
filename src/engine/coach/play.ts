/**
 * Trainer beim Kartenspielen: Tipp mit Begründung, Bewertung deines Zugs,
 * Kommentare zu den Zügen der Mitspieler.
 */
import { cardPoints, sameCard, sumPoints } from '../cards';
import { gameTypeOf, legalActions, playerView, type GameState, type PlayerView } from '../game';
import { buildKnowledge, type Knowledge } from '../ai/knowledge';
import { decidePlay, type PlayDecision } from '../ai/play';
import { scoreCards } from '../ai/pro/montecarlo';
import { createRng } from '../rng';
import { effectiveSuit, isTrump } from '../rules/order';
import { trickWinner } from '../rules/trick';
import type { Card, GameType, Seat, Trick } from '../types';
import { cap, type Naming } from './naming';
import type { Judgement, Names, Tip } from './types';

interface Facts {
  view: PlayerView;
  type: GameType;
  k: Knowledge;
  trick: readonly Card[];
  trickPts: number;
  /** Name der angespielten Farbe, „Trumpf“ oder undefined beim Ausspielen. */
  leadName?: string;
  partner?: string;
  declarer?: string;
  /** Musste bedient werden (weniger erlaubte Karten als Handkarten)? */
  forced: boolean;
}

function leadName(card: Card, type: GameType, naming: Naming): string {
  const s = effectiveSuit(card, type);
  return s === 'trumpf' ? 'Trumpf' : naming.suit(s);
}

function facts(view: PlayerView, legal: readonly Card[], names: Names, naming: Naming): Facts {
  const type = gameTypeOf(view)!;
  const trick = view.currentTrick.cards;
  const partnerSeat =
    view.declarer !== undefined && view.declarer !== view.seat
      ? ([0, 1, 2] as Seat[]).find((s) => s !== view.seat && s !== view.declarer)
      : undefined;
  return {
    view,
    type,
    k: buildKnowledge(view),
    trick,
    trickPts: sumPoints(trick),
    leadName: trick[0] ? leadName(trick[0], type, naming) : undefined,
    partner: partnerSeat !== undefined ? names[partnerSeat] : undefined,
    declarer: view.declarer !== undefined ? names[view.declarer] : undefined,
    forced: trick.length > 0 && legal.length < view.hand.length,
  };
}

const augen = (n: number) => (n === 0 ? 'keine Augen' : `${n} Augen`);

/** Erklärung für dich (2. Person). */
function explainForYou(
  dec: PlayDecision,
  f: Facts,
  naming: Naming,
  view: PlayerView,
): Pick<Tip, 'headline' | 'why' | 'terms'> {
  const c = dec.card;
  const why: string[] = [];
  const terms: string[] = [];
  const pts = cardPoints(c);
  let headline = f.trick.length === 0 ? `Spiel ${naming.akk(c)} aus.` : `Leg ${naming.akk(c)}.`;

  switch (dec.reason) {
    case 'einzige-karte':
      if (f.forced) {
        why.push(
          f.leadName === 'Trumpf'
            ? 'Es wurde Trumpf ausgespielt. Wer Trumpf hat, muss Trumpf zugeben.'
            : `Es wurde ${f.leadName} ausgespielt. Wer ${f.leadName} hat, muss ${f.leadName} bedienen.`,
        );
        why.push(`${cap(naming.nom(c))} ist deine einzige Karte, die passt.`);
        terms.push('Bedienen');
      } else {
        why.push('Das ist deine letzte Karte.');
      }
      break;
    case 'trumpf-ziehen-sicher':
    case 'trumpf-hoch-sicher': {
      why.push(
        `${cap(naming.nom(c))} ist der höchste Trumpf, der noch im Spiel ist. Den Stich bekommst du sicher.`,
      );
      why.push(
        'Die Gegner müssen Trumpf zugeben. So nimmst du ihnen die Trümpfe weg, mit denen sie sonst deine Asse stechen könnten.',
      );
      // Nur der Alleinspieler weiß genau, welche Trümpfe die Gegner noch haben (alles, was er nicht kennt).
      const n =
        view.seat === view.declarer ? f.k.unknown.filter((x) => isTrump(x, f.type)).length : 0;
      if (n > 0) {
        why.push(`Die Gegner haben zusammen noch ${n === 1 ? 'einen Trumpf' : `${n} Trümpfe`}.`);
      }
      terms.push('Trumpf', 'Trumpf ziehen');
      break;
    }
    case 'trumpf-ziehen-locken':
      why.push(
        'Die Gegner haben noch höhere Trümpfe als du. Mit einem kleinen Trumpf lockst du sie heraus.',
      );
      why.push('Deine hohen Trümpfe bleiben für später, dann stehen sie sicher.');
      terms.push('Trumpf ziehen');
      break;
    case 'trumpf-ziehen':
      why.push(
        'Du hast mehr Trümpfe als die Gegner. Spiel Trumpf, damit sie ihre Trümpfe abgeben müssen.',
      );
      terms.push('Trumpf ziehen');
      break;
    case 'ass-abziehen':
      why.push(
        `${cap(naming.nom(c))} kann niemand mehr schlagen. Der Stich ist dir sicher und bringt dir ${augen(pts)} plus die Karten der anderen.`,
      );
      terms.push('Abziehen');
      break;
    case 'lange-farbe-klein':
      why.push('Spiel eine kleine Karte aus deiner längsten Farbe. So verlierst du wenig Augen.');
      why.push(
        'Wenn die hohen Karten dieser Farbe gefallen sind, werden deine restlichen Karten zu Stichen.',
      );
      break;
    case 'niedrig-ausspielen':
      why.push('Eine kleine Karte riskiert am wenigsten Augen.');
      break;
    case 'gegner-ass-abziehen':
      why.push(
        `${cap(naming.nom(c))} ist die höchste Karte ihrer Farbe. Solange ${f.declarer ?? 'der Alleinspieler'} noch Karten dieser Farbe hat, muss bedient werden, und Stechen ist nicht erlaubt.`,
      );
      why.push(`So holt ihr euch sicher ${augen(pts)} und mehr.`);
      terms.push('Abziehen');
      break;
    case 'kurzer-weg-lange-farbe':
      why.push(
        `${f.declarer ?? 'Der Alleinspieler'} sitzt direkt nach dir. Faustregel: „Kurzer Weg, lange Farbe“.`,
      );
      why.push(
        `Spiel deine lange Farbe. ${f.partner ?? 'Dein Partner'} sitzt dann hinter dem Alleinspieler, sieht dessen Karte und kann passend reagieren.`,
      );
      terms.push('Kurzer Weg, lange Farbe');
      break;
    case 'langer-weg-kurze-farbe':
      why.push(
        `${f.declarer ?? 'Der Alleinspieler'} sitzt hinter euch beiden. Faustregel: „Langer Weg, kurze Farbe“.`,
      );
      why.push(
        'Spiel eine kurze Farbe. Ist sie bei dir aufgebraucht, kannst du später selbst stechen.',
      );
      terms.push('Kurzer Weg, lange Farbe');
      break;
    case 'schmieren':
      headline = `Schmier ${naming.akk(c)}.`;
      why.push(
        `${f.partner ?? 'Dein Partner'} bekommt diesen Stich sicher, niemand kann mehr drüber.`,
      );
      why.push(
        `Gib eine Karte mit vielen Augen dazu: ${cap(naming.nom(c))} bringt eurer Seite ${augen(pts)}. Das nennt man Schmieren.`,
      );
      terms.push('Schmieren');
      break;
    case 'stich-sicher':
      why.push(`Mit ${naming.dat(c)} gewinnst du den Stich, und danach kann niemand mehr drüber.`);
      why.push(`Du bekommst ${augen(f.trickPts + pts)} aus diesem Stich.`);
      break;
    case 'stich-hoch':
      why.push(
        `Im Stich liegen schon ${augen(f.trickPts)}. Geh mit einer hohen Karte rein, um sie zu holen.`,
      );
      break;
    case 'abwerfen':
      if (f.forced) why.push(`Du musst ${f.leadName} bedienen.`);
      why.push(
        'Diesen Stich kannst du nicht sicher gewinnen. Leg die Karte mit den wenigsten Augen, damit die Gegenseite wenig bekommt.',
      );
      if (f.forced) terms.push('Bedienen');
      break;
    case 'null-niedrig-ausspielen':
      why.push(
        'Beim Null willst du keinen einzigen Stich. Spiel eine niedrige Karte aus, dann müssen die anderen drüber.',
      );
      terms.push('Null');
      break;
    case 'null-unten-bleiben':
      why.push(
        'Bleib unter der höchsten Karte im Stich, dann bekommst du ihn nicht. Leg dabei deine höchste passende Karte, die noch drunter bleibt: So wirst du gefährliche Karten los.',
      );
      terms.push('Null');
      break;
    case 'null-muss-drueber':
      why.push(
        'Du kannst leider nicht drunter bleiben. Dann nimm wenigstens deine höchste Karte, die du sonst später nicht mehr loswirst.',
      );
      break;
    case 'null-gegner-niedrig':
      why.push(
        'Beim Null wollt ihr den Alleinspieler zu einem Stich zwingen. Niedrige Karten machen es ihm schwer, drunter zu bleiben.',
      );
      terms.push('Null');
      break;
    case 'null-gegner-drunter':
      why.push(
        'Der Alleinspieler liegt vorn. Bleib drunter, dann bekommt er den Stich und hat das Nullspiel verloren.',
      );
      terms.push('Null');
      break;
    case 'ramsch-niedrig':
    case 'ramsch-billig':
      why.push('Im Ramsch will niemand Augen bekommen. Spiel eine niedrige Karte.');
      terms.push('Ramsch');
      break;
    case 'ramsch-drunter':
      why.push(
        'Du bleibst unter der höchsten Karte und wirst dabei Augen los, die dann ein anderer bekommt.',
      );
      terms.push('Ramsch');
      break;
    case 'ramsch-hoch-letzter':
      why.push(
        'Den Stich bekommst du sowieso. Dann wirf gleich eine hohe Karte mit ab, die dir später sonst einen weiteren Stich bringen würde.',
      );
      terms.push('Ramsch');
      break;
  }
  return { headline, why, terms };
}

export function playTip(
  view: PlayerView,
  legal: readonly Card[],
  names: Names,
  naming: Naming,
): Tip {
  const type = gameTypeOf(view)!;
  const f = facts(view, legal, names, naming);
  const dec = decidePlay({ view, k: f.k, type, legal, rng: createRng(1) });
  return {
    ...explainForYou(dec, f, naming, view),
    cards: [dec.card],
    action: { type: 'karte', seat: view.seat, card: dec.card },
  };
}

/**
 * Bewertet deinen Zug: gleich wie der Tipp → gut; laut Simulation fast gleich gut → ok;
 * sonst schwach, mit dem besseren Vorschlag. Braucht nur deine Sicht (läuft auch im Worker).
 */
export function judgePlay(
  view: PlayerView,
  legal: readonly Card[],
  card: Card,
  names: Names,
  naming: Naming,
  opts: { samples?: number; timeBudgetMs?: number } = {},
): Judgement {
  const tip = playTip(view, legal, names, naming);
  const tipCard = tip.cards![0]!;
  if (sameCard(card, tipCard) || legal.length === 1)
    return { verdict: 'gut', text: 'Gut gespielt!' };
  const scores = scoreCards(view, legal, createRng(7), {
    samples: opts.samples ?? 40,
    timeBudgetMs: opts.timeBudgetMs,
  });
  const score = (c: Card) => scores.find((s) => sameCard(s.card, c))!.score;
  if (score(card) >= score(tipCard) - 4) return { verdict: 'ok', text: 'Das geht auch.' };
  return {
    verdict: 'schwach',
    text: `Besser wäre ${naming.nom(tipCard)} gewesen. ${tip.why.at(-1) ?? ''}`.trim(),
    better: tipCard,
    why: tip.why,
  };
}

/** Wie judgePlay, aber direkt aus dem Spielstand. */
export function judgeCard(
  state: GameState,
  seat: Seat,
  card: Card,
  names: Names,
  naming: Naming,
): Judgement {
  const legal = legalActions(state).flatMap((a) => (a.type === 'karte' ? [a.card] : []));
  return judgePlay(playerView(state, seat), legal, card, names, naming);
}

/** Kommentar zum Kartenzug eines Mitspielers (3. Person). `state` ist der Zustand vor dem Zug. */
export function commentPlay(
  state: GameState,
  seat: Seat,
  card: Card,
  names: Names,
  naming: Naming,
): string {
  const view = playerView(state, seat);
  const type = gameTypeOf(state)!;
  const legal = legalActions(state).flatMap((a) => (a.type === 'karte' ? [a.card] : []));
  const f = facts(view, legal, names, naming);
  const name = names[seat];
  const dec = decidePlay({ view, k: f.k, type, legal, rng: createRng(1) });
  const pts = cardPoints(card);

  if (sameCard(dec.card, card)) {
    switch (dec.reason) {
      case 'trumpf-ziehen-sicher':
      case 'trumpf-hoch-sicher':
      case 'trumpf-ziehen':
      case 'trumpf-ziehen-locken':
        return `${name} spielt Trumpf aus (${naming.akk(card)}), damit die Gegner ihre Trümpfe abgeben müssen. Das nennt man Trumpf ziehen.`;
      case 'ass-abziehen':
      case 'gegner-ass-abziehen':
        return `${name} spielt ${naming.akk(card)} aus und holt sich damit einen sicheren Stich.`;
      case 'kurzer-weg-lange-farbe':
        return `${name} spielt die lange Farbe an (${naming.akk(card)}). Faustregel: „Kurzer Weg, lange Farbe“.`;
      case 'langer-weg-kurze-farbe':
        return `${name} spielt eine kurze Farbe an (${naming.akk(card)}), um später stechen zu können.`;
      case 'schmieren':
        return `${name} schmiert: ${cap(naming.nom(card))} bringt ${f.partner ?? 'dem Partner'} ${augen(pts)}, weil der Stich sicher an ${f.partner ?? 'den Partner'} geht.`;
      case 'stich-sicher':
        return `${name} holt sich den Stich mit ${naming.dat(card)}.`;
      case 'stich-hoch':
        return `${name} geht mit ${naming.dat(card)} hoch, um die Augen im Stich zu holen.`;
      case 'abwerfen': {
        const t0 = state.currentTrick.cards[0];
        if (t0 && effectiveSuit(card, type) === effectiveSuit(t0, type)) {
          return `${name} muss ${f.leadName} bedienen, kann den Stich aber nicht holen und gibt mit ${naming.dat(card)} wenig ab.`;
        }
        const none = f.leadName === 'Trumpf' ? 'keinen Trumpf' : `keine ${f.leadName}-Karte`;
        if (t0)
          return `${name} hat ${none} mehr und wirft ${naming.akk(card)} ab, eine Karte mit wenig Augen.`;
        return `${name} spielt ${naming.akk(card)} aus.`;
      }
      case 'null-unten-bleiben':
        return `${name} bleibt mit ${naming.dat(card)} unter dem Stich.`;
      case 'null-gegner-drunter':
        return `${name} bleibt drunter, damit der Alleinspieler den Stich bekommt.`;
      default:
        break;
    }
  }
  // Neutrale Beschreibung
  const trick = state.currentTrick.cards;
  if (trick.length === 0) return `${name} spielt ${naming.akk(card)} aus.`;
  const wins = trickWinner([...trick, card], type) === trick.length;
  const followed = effectiveSuit(card, type) === effectiveSuit(trick[0]!, type);
  if (followed)
    return `${name} bedient mit ${naming.dat(card)}${wins ? ' und liegt damit vorn' : ''}.`;
  if (effectiveSuit(card, type) === 'trumpf')
    return `${name} hat die Farbe nicht und sticht mit ${naming.dat(card)}.`;
  return `${name} hat die Farbe nicht und wirft ${naming.akk(card)} ab.`;
}

/** Zusammenfassung eines fertigen Stichs. */
export function trickSummary(trick: Trick, names: Names): string {
  const pts = sumPoints(trick.cards);
  const who = trick.winner === 0 ? 'Du bekommst' : `${names[trick.winner!]} bekommt`;
  return `${who} den Stich: ${augen(pts)}.`;
}
