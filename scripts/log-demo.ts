/** Druckt den kompletten Verlauf eines Lernspiels (Phasen, Kommentare, Stiche, Abrechnung). */
import { chooseAction } from '../src/engine/ai';
import { buildLog, FRENCH_NAMING, resultExplanation, scoreLine, tipFor } from '../src/engine/coach';
import {
  applyAction,
  createGame,
  currentActor,
  legalActions,
  playerView,
  type GameAction,
} from '../src/engine/game';
import { createRng } from '../src/engine/rng';
import { LEARNING_GAMES } from '../src/lessons/learningGames';

const lg = LEARNING_GAMES.find((g) => g.id === (process.argv[2] ?? 'gegen'))!;
const names = ['Du', 'Jo', 'Mia'] as const;
let s = createGame(lg.start);
const actions: GameAction[] = [];
const rng = createRng(3);
let mid: string | undefined;
while (s.phase !== 'ende') {
  const seat = currentActor(s)!;
  const legal = legalActions(s);
  const view = playerView(s, seat);
  const a =
    seat === 0
      ? tipFor(view, legal, names, FRENCH_NAMING)!.action!
      : chooseAction(view, legal, { level: 'fortgeschritten', rng });
  actions.push(a);
  s = applyAction(s, a);
  if (s.tricks.length === 4 && s.currentTrick.cards.length === 0) mid = scoreLine(s, names);
}
for (const e of buildLog(lg.start, actions, names, FRENCH_NAMING, 'alles')) {
  if (e.kind !== 'karte') console.log(`[${e.kind}] ${e.text}`);
}
console.log('\nSTAND nach 4 Stichen:', mid);
console.log('\nABRECHNUNG:\n- ' + resultExplanation(s, names, FRENCH_NAMING).join('\n- '));
