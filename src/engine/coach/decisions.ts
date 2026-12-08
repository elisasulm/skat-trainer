/**
 * Trainer für Reizen, Handfrage, Drücken, Ansage und Kontra.
 * Alle Texte sind für Einsteiger formuliert: kurze Sätze, Fachwörter mit Erklärung.
 */
import { sameCard, sumPoints } from '../cards';
import { whoseTurn } from '../bidding';
import { declarationName, gameTypeName } from '../explain';
import { baseValue, NULL_VALUE, spitzen } from '../gameValue';
import type { GameAction, PlayerView } from '../game';
import { chooseAction } from '../ai';
import { chooseDiscard, evaluateHand, type HandEvaluation } from '../ai/evaluate';
import { createRng } from '../rng';
import { isTrump, trumpOrder } from '../rules/order';
import type { Card, Declaration, GameType, Seat, Suit } from '../types';
import type { Naming } from './naming';
import type { Names, Tip } from './types';

const SUITS: readonly Suit[] = ['kreuz', 'pik', 'herz', 'karo'];

/** Was ist bei dieser Spielart Trumpf? (neutral formuliert) */
export function trumpExplanation(type: GameType, naming: Naming): string {
  if (type.kind === 'farbe') {
    const s = naming.suit(type.trump);
    return `Trumpf sind jetzt alle vier ${naming.jacks} und alle ${s}-Karten, zusammen 11 Trümpfe. Ein Trumpf schlägt jede andere Karte.`;
  }
  if (type.kind === 'grand') {
    return `Beim Grand sind nur die vier ${naming.jacks} Trumpf. Alle anderen Farben sind gleichwertig, das Ass ist dort die höchste Karte.`;
  }
  return 'Beim Null gibt es keinen Trumpf, und der Alleinspieler darf keinen einzigen Stich bekommen. Die Reihenfolge ist dabei Ass, König, Dame, Bube, Zehn, Neun, Acht, Sieben.';
}

/** Erklärt den Spielwert, z. B. „mit 2, spiel 3, mal 12 = 36“. */
export function valueExplanation(hand: readonly Card[], type: GameType, naming: Naming): string {
  if (type.kind === 'null') return `Ein Null ist immer ${NULL_VALUE.null} wert.`;
  const sp = spitzen(hand, type);
  const top = trumpOrder(type)
    .slice(0, sp.count)
    .map((c) => naming.card(c));
  const list = top.length > 1 ? `${top.slice(0, -1).join(', ')} und ${top.at(-1)}` : top[0];
  const what =
    sp.count === 1 ? `den obersten Trumpf (${list})` : `die obersten ${sp.count} Trümpfe (${list})`;
  const spitz = sp.mit
    ? `Du hast ${what}, das heißt „mit ${sp.count}“.`
    : `Dir ${sp.count === 1 ? `fehlt der oberste Trumpf (${list})` : `fehlen ${what}`}, das heißt „ohne ${sp.count}“.`;
  const name = gameTypeName(type, naming.suit);
  return `${spitz} Für ${name} rechnest du (${sp.count} + 1) × ${baseValue(type)} = ${(sp.count + 1) * baseValue(type)}.`;
}

/** Bestes spielbares Spiel ohne Null, sonst das beste überhaupt. */
function bestGame(hand: readonly Card[]): HandEvaluation {
  const all = evaluateHand(hand);
  return all.find((e) => e.playable && e.type.kind !== 'null') ?? all[0]!;
}

/** Ab dieser Reserve über der Schwelle rät der Trainer zu einem Handspiel. */
const HAND_MARGIN = 3.5;

/**
 * Vorsichtige Reizgrenze des Trainers: das wertvollste spielbare Spiel, die Hand-Stufe
 * nur, wenn der Trainer später auch zum Handspiel raten würde. So passen Reiz- und
 * Spieltipps zusammen, und du überreizt dich nicht.
 */
interface BidPlan {
  /** Höchster Reizwert über alle spielbaren Spiele. */
  max: number;
  /** Das sicherste spielbare Spiel (größte Reserve), das der Trainer zuerst erklärt. */
  safe?: { e: HandEvaluation; value: number; hand: boolean };
  /** Das Spiel hinter dem Höchstwert, falls es ein anderes ist. */
  top?: { e: HandEvaluation; value: number; hand: boolean };
}

function coachBidPlan(hand: readonly Card[]): BidPlan {
  const plan: BidPlan = { max: 0 };
  for (const e of evaluateHand(hand)) {
    if (!e.playable) continue;
    const isHand = e.type.kind !== 'null' && e.strength >= e.threshold + HAND_MARGIN;
    const value =
      e.type.kind === 'null' ? NULL_VALUE.null : e.value + (isHand ? baseValue(e.type) : 0);
    const entry = { e, value, hand: isHand };
    if (!plan.safe || e.strength - e.threshold > plan.safe.e.strength - plan.safe.e.threshold)
      plan.safe = entry;
    if (value > plan.max) {
      plan.max = value;
      plan.top = entry;
    }
  }
  return plan;
}

const findAction = (legal: readonly GameAction[], pred: (a: GameAction) => boolean) =>
  legal.find(pred);

export function bidTip(
  view: PlayerView,
  legal: readonly GameAction[],
  names: Names,
  naming: Naming,
): Tip {
  const turn = whoseTurn(view.bidding)!;
  const plan = coachBidPlan(view.hand);
  const max = plan.max;
  const pass = findAction(legal, (a) => a.type === 'reizen' && a.bid.type === 'passen');
  const needed = turn.role === 'sagen' ? turn.minimum : turn.value;
  const other = turn.role === 'hoeren' ? names[view.bidding.asker] : names[view.bidding.answerer];
  const terms = ['Reizen', 'Spitzen'];

  if (max === 0 || needed > max) {
    const why: string[] = [];
    if (max === 0) {
      why.push(
        'Für ein eigenes Spiel ist dein Blatt zu schwach: Dir fehlen Buben, Trümpfe oder Asse.',
      );
    } else {
      why.push(
        `Dein Blatt ist etwa ${max} wert. ${needed} wäre zu viel, dann würdest du dich überreizen.`,
      );
      terms.push('Überreizen');
    }
    if (view.bidding.stage === 'vorhand18') {
      why.push(
        'Die anderen haben schon gepasst. Passt du auch, wird „eingepasst“: Niemand spielt, und es wird neu gegeben. Das kostet dich nichts.',
      );
    } else {
      why.push(
        'Wenn du passt, bist du Gegenspieler. Dann spielst du zusammen mit dem anderen Gegenspieler gegen den Alleinspieler, und ihr braucht gemeinsam 60 Augen.',
      );
      terms.push('Gegenspieler');
    }
    return { headline: 'Pass lieber.', why, action: pass, terms };
  }

  const why: string[] = [];
  const game = plan.safe!;
  if (game.e.type.kind !== 'null') {
    const trumps = view.hand.filter((c) => isTrump(c, game.e.type)).length;
    why.push(
      `Dein Blatt eignet sich für ${gameTypeName(game.e.type, naming.suit)}: Du hättest ${trumps} Trümpfe.`,
    );
    why.push(valueExplanation(view.hand, game.e.type, naming));
    if (game.hand) {
      why.push(
        `Dein Blatt ist so stark, dass auch ein Handspiel ohne Skat geht. Das ist eine Stufe mehr: ${game.value}.`,
      );
    }
  } else {
    why.push(
      `Dein Blatt eignet sich für ein Null: Du hast fast nur niedrige Karten. ${valueExplanation(view.hand, game.e.type, naming)}`,
    );
  }
  if (view.bidding.stage === 'vorhand18') {
    // Hier geht es nur noch um 18, eine Obergrenze spielt keine Rolle.
  } else if (plan.top && plan.top !== game) {
    why.push(
      `Notfalls ginge auch ${gameTypeName(plan.top.e.type, naming.suit)}${plan.top.hand ? ' Hand' : ''} bis ${max}. Das ist aber riskanter.`,
    );
  } else {
    why.push(`Bis ${max} kannst du mitgehen.`);
  }
  if (turn.role === 'sagen') {
    const say = findAction(legal, (a) => a.type === 'reizen' && a.bid.type === 'sagen');
    if (view.bidding.stage !== 'vorhand18') {
      why.push(
        `Sag immer nur den nächsten Reizwert. So verrätst du ${other} nicht, wie gut dein Blatt ist.`,
      );
    } else {
      why.push('Alle anderen haben gepasst. Mit 18 wirst du Alleinspieler.');
    }
    return { headline: `Sag ${needed}.`, why, action: say, terms };
  }
  const yes = findAction(legal, (a) => a.type === 'reizen' && a.bid.type === 'hoeren');
  why.push(`${other} bietet ${needed}. Mit „Ja“ sagst du: Das würde ich auch spielen.`);
  return { headline: 'Sag „Ja“.', why, action: yes, terms };
}

export function handTip(view: PlayerView, legal: readonly GameAction[], naming: Naming): Tip {
  const bid = view.bid ?? 18;
  const best = bestGame(view.hand);
  const terms = ['Skat', 'Hand', 'Drücken'];
  if (
    best.type.kind !== 'null' &&
    best.strength >= best.threshold + HAND_MARGIN &&
    best.value + baseValue(best.type) >= bid
  ) {
    const hand = findAction(
      legal,
      (a) =>
        a.type === 'ansagen' &&
        a.declaration.hand &&
        !a.declaration.ouvert &&
        !a.declaration.schneiderAngesagt &&
        JSON.stringify(a.declaration.type) === JSON.stringify(best.type),
    );
    if (hand && hand.type === 'ansagen') {
      return {
        headline: `Spiel ${declarationName(hand.declaration, naming.suit)}.`,
        why: [
          'Dein Blatt ist so stark, dass du den Skat nicht brauchst.',
          'Ohne den Skat aufzunehmen spielst du „Hand“. Das zählt eine Stufe mehr und bringt mehr Punkte.',
        ],
        action: hand,
        terms,
      };
    }
  }
  return {
    headline: 'Nimm den Skat auf.',
    why: [
      'Im Skat liegen zwei verdeckte Karten. Nimmst du sie auf, hast du zwölf Karten und kannst dein Blatt verbessern.',
      'Danach legst du zwei Karten wieder weg (drücken). Ihre Augen zählen am Ende für dich.',
      'Ein Handspiel ohne Skat zählt zwar eine Stufe mehr, ist für den Anfang aber zu riskant.',
    ],
    action: findAction(legal, (a) => a.type === 'skatAufnehmen'),
    terms,
  };
}

export function discardTip(view: PlayerView, legal: readonly GameAction[], naming: Naming): Tip {
  const choice = chooseDiscard(view.hand, view.bid ?? 18, 'sicher');
  const [a, b] = choice.discard;
  const action = findAction(
    legal,
    (x) =>
      x.type === 'druecken' && x.cards.every((c) => choice.discard.some((d) => sameCard(c, d))),
  );
  const rest = view.hand.filter((c) => !choice.discard.some((d) => sameCard(c, d)));
  const why: string[] = [`Du planst ${gameTypeName(choice.type, naming.suit)}.`];
  if (choice.type.kind === 'null') {
    why.push(
      'Beim Null drückst du die Karten, mit denen du am ehesten einen Stich bekommen würdest.',
    );
  } else {
    const pts = sumPoints(choice.discard);
    if (pts > 0)
      why.push(
        `Die gedrückten Karten bringen dir sicher ${pts} Augen, denn der Skat zählt am Ende für dich.`,
      );
    const voids = SUITS.filter(
      (s) =>
        choice.discard.some((c) => c.suit === s && !isTrump(c, choice.type)) &&
        !rest.some((c) => c.suit === s && !isTrump(c, choice.type)),
    );
    for (const s of voids) {
      why.push(
        `Danach hast du keine ${naming.suit(s)}-Karten mehr. Wird ${naming.suit(s)} gespielt, darfst du mit Trumpf stechen.`,
      );
    }
    why.push('Drück keine Trümpfe: Die brauchst du zum Stechen.');
  }
  return {
    headline: `Drück ${naming.akk(a)} und ${naming.akk(b)}.`,
    why,
    cards: [a, b],
    action,
    terms: ['Drücken'],
  };
}

export function declarationTip(
  view: PlayerView,
  legal: readonly GameAction[],
  naming: Naming,
): Tip {
  const twelve = [...view.hand, ...(view.pushed ?? [])];
  // Hast du wie empfohlen gedrückt, bleibt es beim geplanten (sicheren) Spiel.
  const plan = chooseDiscard(twelve, view.bid ?? 18, 'sicher');
  const followsPlan = plan.discard.every((d) => (view.pushed ?? []).some((p) => sameCard(p, d)));
  const planned = followsPlan
    ? legal.find(
        (a) =>
          a.type === 'ansagen' &&
          JSON.stringify(a.declaration.type) === JSON.stringify(plan.type) &&
          !a.declaration.ouvert &&
          !a.declaration.schneiderAngesagt,
      )
    : undefined;
  const action = planned ?? chooseAction(view, legal, { level: 'profi', rng: createRng(1) });
  if (action.type !== 'ansagen') return { headline: 'Sag dein Spiel an.', why: [], action };
  const d = action.declaration;
  const why = [trumpExplanation(d.type, naming)];
  if (d.type.kind !== 'null') {
    const trumps = view.hand.filter((c) => isTrump(c, d.type)).length;
    why.push(`Du hast ${trumps} Trümpfe auf der Hand.`);
    const bid = view.bid ?? 18;
    const longest = SUITS.map((t) => ({ kind: 'farbe', trump: t }) as const)
      .map((t) => ({ t, n: view.hand.filter((c) => isTrump(c, t)).length }))
      .sort((a, b) => b.n - a.n)[0]!;
    if (JSON.stringify(longest.t) !== JSON.stringify(d.type) && longest.n > trumps) {
      const v = (spitzen(twelve, longest.t).count + 1) * baseValue(longest.t);
      if (v < bid) {
        why.push(
          `${gameTypeName(longest.t, naming.suit)} hätte mehr Trümpfe, wäre aber nur ${v} wert. Das ist weniger als dein Reizwert ${bid}, du hättest dich überreizt.`,
        );
      }
    }
    why.push(valueExplanation(twelve, d.type, naming));
  }
  if (view.bid)
    why.push(`Der Spielwert muss mindestens so hoch sein wie dein Reizwert ${view.bid}.`);
  return {
    headline: `Sag ${declarationName(d, naming.suit)} an.`,
    why,
    action,
    terms: ['Trumpf', 'Spielwert'],
  };
}

export function kontraTip(view: PlayerView, legal: readonly GameAction[], names: Names): Tip {
  const action = chooseAction(view, legal, { level: 'fortgeschritten', rng: createRng(1) });
  const yes = action.type === 'kontra' && action.sagt;
  const isDeclarer = view.seat === view.declarer;
  const word = isDeclarer ? 'Re' : 'Kontra';
  const who = view.declarer !== undefined ? names[view.declarer] : 'der Alleinspieler';
  const why = yes
    ? [
        isDeclarer
          ? 'Dein Blatt ist sehr stark. Mit Re verdoppelst du den Wert noch einmal.'
          : `Du hast viele Trümpfe und Asse. ${who} wird es schwer haben, und mit Kontra zählt das Spiel doppelt.`,
      ]
    : [
        `Mit ${word} zählt das Spiel doppelt, für beide Seiten.`,
        isDeclarer
          ? 'Dafür ist dein Blatt nicht sicher genug.'
          : `Sag ${word} nur, wenn du sicher bist, dass ${who} verliert.`,
      ];
  return { headline: yes ? `Sag ${word}.` : `Kein ${word}.`, why, action, terms: ['Kontra'] };
}

/** Kommentar zu Reizen, Skat, Ansage und Kontra eines Mitspielers. */
export function commentDecision(
  view: Pick<PlayerView, 'bidding' | 'declarer'>,
  action: Exclude<GameAction, { type: 'karte' }>,
  names: Names,
  naming: Naming,
): string {
  switch (action.type) {
    case 'reizen': {
      const bid = action.bid;
      const n = names[bid.seat];
      if (bid.type === 'sagen') {
        return `${n} sagt ${bid.value}. Das heißt: ${n} möchte ein Spiel machen, das mindestens ${bid.value} wert ist.`;
      }
      if (bid.type === 'hoeren') {
        const v = view.bidding.highest;
        return `${n} sagt „Ja“ und hält mit: Auch ${n} würde ${v} spielen.`;
      }
      return `${n} passt: ${n} möchte nicht allein spielen.`;
    }
    case 'skatAufnehmen':
      return `${names[action.seat]} nimmt den Skat auf und legt gleich zwei Karten verdeckt weg.`;
    case 'druecken':
      return `${names[action.seat]} hat zwei Karten gedrückt. Ihre Augen zählen am Ende für ${names[action.seat]}.`;
    case 'ansagen':
      return describeDeclaration(action.seat, action.declaration, names, naming);
    case 'kontra': {
      const n = names[action.seat];
      const re = action.seat === view.declarer;
      if (!action.sagt) return `${n} sagt kein ${re ? 'Re' : 'Kontra'}.`;
      return re
        ? `${n} antwortet mit Re: Das Spiel zählt jetzt vierfach.`
        : `${n} sagt Kontra: ${n} glaubt, dass der Alleinspieler verliert. Das Spiel zählt doppelt.`;
    }
  }
}

function describeDeclaration(seat: Seat, d: Declaration, names: Names, naming: Naming): string {
  const n = names[seat];
  let text = `${n} spielt ${declarationName(d, naming.suit)}. ${trumpExplanation(d.type, naming)}`;
  if (seat !== 0) {
    const partner = names[([1, 2] as Seat[]).find((s) => s !== seat)!];
    text += ` Du spielst jetzt mit ${partner} zusammen gegen ${n}.`;
  }
  return text;
}
