/**
 * Statistik zur KI-Spielstärke (manuell: npx tsx scripts/ai-stats.ts [Spiele]).
 * Misst, wie oft gespielt wird, welche Spielarten, und wie oft der Alleinspieler gewinnt.
 */
import {
  applyAction,
  createGame,
  currentActor,
  legalActions,
  playerView,
} from '../src/engine/game';
import { chooseAction, type AiLevel } from '../src/engine/ai';
import { createRng } from '../src/engine/rng';
import type { Seat } from '../src/engine/types';

const N = Number(process.argv[2] ?? 300);
function run(levels: [AiLevel, AiLevel, AiLevel], label: string) {
  let played = 0,
    eingepasst = 0;
  const perSeat = [0, 0, 0].map(() => ({ games: 0, won: 0 }));
  const kinds: Record<string, string> = {};
  const kc: Record<string, [number, number]> = {};
  let ueberreizt = 0;
  const t0 = Date.now();
  for (let seed = 0; seed < N; seed++) {
    let s = createGame({
      dealer: (seed % 3) as Seat,
      rules: { kontraRe: false, ramsch: false, bock: false },
      seed: seed + 1000,
    });
    const rng = createRng(seed);
    while (s.phase !== 'ende') {
      const seat = currentActor(s)!;
      s = applyAction(
        s,
        chooseAction(playerView(s, seat), legalActions(s), {
          level: levels[seat],
          rng,
          samples: 20,
        }),
      );
    }
    const r = s.result!;
    if (r.kind === 'eingepasst') {
      eingepasst++;
      continue;
    }
    if (r.kind !== 'normal') continue;
    played++;
    const k =
      r.declaration.type.kind === 'farbe'
        ? 'farbe'
        : r.declaration.type.kind + (r.declaration.hand ? ' hand' : '');
    kc[k] = [(kc[k]?.[0] ?? 0) + 1, (kc[k]?.[1] ?? 0) + (r.won ? 1 : 0)];
    if (r.ueberreizt) ueberreizt++;
    perSeat[r.declarer]!.games++;
    if (r.won) perSeat[r.declarer]!.won++;
  }
  for (const [k2, [g, w]] of Object.entries(kc))
    kinds[k2] = `${g} (${Math.round((100 * w) / g)} % gew.)`;
  console.log(`\n${label} (${N} Spiele, ${((Date.now() - t0) / N).toFixed(0)} ms/Spiel)`);
  console.log(`  gespielt ${played}, eingepasst ${eingepasst}, überreizt ${ueberreizt}`, kinds);
  perSeat.forEach((p, i) =>
    console.log(
      `  Sitz ${i} (${levels[i]}): ${p.games} Spiele, ${((100 * p.won) / Math.max(1, p.games)).toFixed(0)} % gewonnen`,
    ),
  );
}
run(
  ['fortgeschritten', 'fortgeschritten', 'fortgeschritten'],
  'Fortgeschritten gegen Fortgeschritten',
);
run(['anfaenger', 'anfaenger', 'anfaenger'], 'Anfänger unter sich');
run(['profi', 'fortgeschritten', 'fortgeschritten'], 'Profi (Sitz 0) gegen Fortgeschritten');
run(['fortgeschritten', 'profi', 'profi'], 'Fortgeschritten (Sitz 0) gegen Profi');
