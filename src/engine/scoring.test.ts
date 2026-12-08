import { describe, expect, it } from 'vitest';
import {
  bockTriggers,
  scoreGame,
  scoreRamsch,
  type NormalResult,
  type RamschResult,
} from './scoring';
import { declaration } from './gameValue';

const base: Omit<NormalResult, 'won' | 'value'> = {
  kind: 'normal',
  declarer: 1,
  declaration: declaration({ kind: 'farbe', trump: 'kreuz' }),
  bid: 18,
  declarerPoints: 70,
  ueberreizt: false,
  schneider: false,
  schwarz: false,
  kontra: 0,
};

describe('Seeger-Fabian', () => {
  it('gewonnenes Spiel: Spielwert + 50 für den Alleinspieler', () => {
    expect(scoreGame({ ...base, won: true, value: 36 })).toEqual([0, 86, 0]);
  });

  it('verlorenes Spiel: −2 × Spielwert − 50, jeder Gegenspieler +40', () => {
    expect(scoreGame({ ...base, won: false, value: 36 })).toEqual([40, -122, 40]);
  });

  it('Kontra verdoppelt, Re vervierfacht den Spielwert', () => {
    expect(scoreGame({ ...base, won: true, value: 24, kontra: 1 })).toEqual([0, 98, 0]);
    expect(scoreGame({ ...base, won: false, value: 24, kontra: 2 })).toEqual([40, -242, 40]);
  });

  it('Bock verdoppelt zusätzlich', () => {
    expect(scoreGame({ ...base, won: true, value: 24 }, { bock: true })).toEqual([0, 98, 0]);
    expect(scoreGame({ ...base, won: true, value: 24, kontra: 1 }, { bock: true })).toEqual([
      0, 146, 0,
    ]);
  });

  it('eingepasst: keine Punkte', () => {
    expect(scoreGame({ kind: 'eingepasst' })).toEqual([0, 0, 0]);
  });
});

describe('Ramsch', () => {
  const r = (points: [number, number, number], tricks: [number, number, number]): RamschResult => ({
    kind: 'ramsch',
    points,
    tricks,
  });

  it('wer die meisten Augen hat, bekommt sie als Minus', () => {
    expect(scoreRamsch(r([50, 40, 30], [4, 3, 3]))).toEqual([-50, 0, 0]);
  });

  it('Jungfrau: verdoppelt für jeden Spieler ohne Stich', () => {
    expect(scoreRamsch(r([70, 50, 0], [6, 4, 0]))).toEqual([-140, 0, 0]);
  });

  it('Durchmarsch: alle Stiche ergeben +120', () => {
    expect(scoreRamsch(r([120, 0, 0], [10, 0, 0]))).toEqual([120, 0, 0]);
  });

  it('bei Gleichstand verlieren alle mit den meisten Augen', () => {
    expect(scoreRamsch(r([50, 50, 20], [4, 4, 2]))).toEqual([-50, -50, 0]);
  });

  it('Bock verdoppelt auch Ramsch', () => {
    expect(scoreGame(r([50, 40, 30], [4, 3, 3]), { bock: true })).toEqual([-100, 0, 0]);
  });
});

describe('Bock-Auslöser', () => {
  it('60:60 löst eine Bock-Runde aus', () => {
    expect(bockTriggers({ ...base, won: false, value: 24, declarerPoints: 60 })).toBe(true);
  });

  it('ein verlorenes Spiel mit Kontra und Re löst eine Bock-Runde aus', () => {
    expect(bockTriggers({ ...base, won: false, value: 24, kontra: 2 })).toBe(true);
    expect(bockTriggers({ ...base, won: true, value: 24, kontra: 2 })).toBe(false);
  });

  it('normale Spiele lösen nichts aus', () => {
    expect(bockTriggers({ ...base, won: true, value: 24 })).toBe(false);
    expect(bockTriggers({ kind: 'eingepasst' })).toBe(false);
  });
});
