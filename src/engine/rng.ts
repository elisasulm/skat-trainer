/**
 * Deterministischer Zufallsgenerator (mulberry32).
 * Gleicher Startwert ergibt immer das gleiche Spiel: wichtig für Tests,
 * Trainingsaufgaben und das Nachspielen in der Nachbesprechung.
 */
export type Rng = () => number;

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ganzzahl in [0, max). */
export function randomInt(rng: Rng, max: number): number {
  return Math.floor(rng() * max);
}

/** Fisher-Yates-Mischen, liefert eine neue Liste. */
export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Zufälliger Startwert für ein neues Spiel. */
export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}
