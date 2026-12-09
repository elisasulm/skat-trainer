/** Spielt ein Zufallsspiel und druckt alle Tipps und Kommentare (zum Prüfen der Texte). */
import {
  applyAction,
  createGame,
  currentActor,
  legalActions,
  playerView,
} from '../src/engine/game';
import { chooseAction } from '../src/engine/ai';
import { createRng } from '../src/engine/rng';
import { commentAction, FRENCH_NAMING, tipFor, trickSummary } from '../src/engine/coach';

const NAMES = ['Du', 'Jo', 'Hilde'] as const;
const seed = Number(process.argv[2] ?? 5);
let s = createGame({ dealer: 2, rules: { kontraRe: false, ramsch: false, bock: false }, seed });
const rng = createRng(seed);
while (s.phase !== 'ende') {
  const seat = currentActor(s)!;
  const legal = legalActions(s);
  const view = playerView(s, seat);
  let action;
  if (seat === 0) {
    const tip = tipFor(view, legal, NAMES, FRENCH_NAMING)!;
    console.log(`\n💡 ${tip.headline}\n   - ${tip.why.join('\n   - ')}`);
    action = tip.action ?? chooseAction(view, legal, { level: 'fortgeschritten', rng });
  } else {
    action = chooseAction(view, legal, { level: 'fortgeschritten', rng });
    console.log(`💬 ${commentAction(s, action, NAMES, FRENCH_NAMING)}`);
  }
  const n = s.tricks.length;
  s = applyAction(s, action);
  if (s.tricks.length > n) console.log(`🃏 ${trickSummary(s.tricks.at(-1)!, NAMES)}`);
}
