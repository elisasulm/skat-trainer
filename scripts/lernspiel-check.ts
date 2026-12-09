/** Spielt die Lernspiele mit den Tipps des Trainers durch und zeigt das Ergebnis. */
import { chooseAction } from '../src/engine/ai';
import { FRENCH_NAMING, tipFor } from '../src/engine/coach';
import { declarationName } from '../src/engine/explain';
import {
  applyAction,
  createGame,
  currentActor,
  legalActions,
  playerView,
} from '../src/engine/game';
import { createRng } from '../src/engine/rng';
import { LEARNING_GAMES } from '../src/lessons/learningGames';
import { personaById } from '../src/ui/personas';

for (const lg of LEARNING_GAMES) {
  for (let seed = 1; seed <= 5; seed++) {
    let s = createGame(lg.start);
    const rng = createRng(seed);
    while (s.phase !== 'ende') {
      const seat = currentActor(s)!;
      const legal = legalActions(s);
      const view = playerView(s, seat);
      const p = seat === 0 ? undefined : personaById(lg.opponents[seat - 1]!);
      const a =
        seat === 0
          ? tipFor(view, legal, ['Du', 'Jo', 'Mia'], FRENCH_NAMING)!.action!
          : chooseAction(view, legal, { level: p!.level, style: p!.style, rng });
      s = applyAction(s, a);
    }
    const r = s.result!;
    console.log(
      lg.id,
      seed,
      s.declarer,
      s.declaration && declarationName(s.declaration),
      r.kind === 'normal' ? `gewonnen: ${r.won} Augen: ${r.declarerPoints}` : r.kind,
    );
  }
}
