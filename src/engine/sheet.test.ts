import { describe, expect, it } from 'vitest';
import { declaration } from './gameValue';
import type { NormalResult } from './scoring';
import { createSheet, dealerFor, isFinished, recordGame, sheetStats, totals } from './sheet';

const won = (
  declarer: 0 | 1 | 2,
  value: number,
  extra: Partial<NormalResult> = {},
): NormalResult => ({
  kind: 'normal',
  declarer,
  declaration: declaration({ kind: 'farbe', trump: 'kreuz' }),
  bid: 18,
  won: true,
  value,
  declarerPoints: 70,
  ueberreizt: false,
  schneider: false,
  schwarz: false,
  kontra: 0,
  ...extra,
});

describe('Spielliste', () => {
  it('Geber wechselt reihum, im ersten Spiel bist du Vorhand', () => {
    const sheet = createSheet({ kontraRe: false, ramsch: false, bock: false }, 36);
    expect(dealerFor(sheet)).toBe(2);
    const s2 = recordGame(sheet, won(0, 24), 1);
    expect(dealerFor(s2)).toBe(0);
    expect(dealerFor(recordGame(s2, won(1, 24), 2))).toBe(1);
  });

  it('summiert Seeger-Fabian-Punkte', () => {
    let sheet = createSheet({ kontraRe: false, ramsch: false, bock: false }, 36);
    sheet = recordGame(sheet, won(0, 24), 1);
    sheet = recordGame(sheet, { ...won(1, 30), won: false }, 2);
    expect(totals(sheet)).toEqual([74 + 40, -110, 40]);
  });

  it('zählt gewonnene und verlorene Spiele je Spieler', () => {
    let sheet = createSheet({ kontraRe: false, ramsch: false, bock: false }, 36);
    sheet = recordGame(sheet, won(0, 24), 1);
    sheet = recordGame(sheet, { ...won(0, 24), won: false }, 2);
    sheet = recordGame(sheet, { kind: 'eingepasst' }, 3);
    expect(sheetStats(sheet)[0]).toEqual({ won: 1, lost: 1 });
    expect(sheet.entries).toHaveLength(3);
  });

  it('endet nach der festgelegten Anzahl Spiele, freies Spiel nie', () => {
    let sheet = createSheet({ kontraRe: false, ramsch: false, bock: false }, 3);
    for (let i = 0; i < 3; i++) sheet = recordGame(sheet, won(0, 24), i);
    expect(isFinished(sheet)).toBe(true);
    expect(isFinished(createSheet({ kontraRe: false, ramsch: false, bock: false }, null))).toBe(
      false,
    );
  });

  it('Bock: Auslöser startet eine Runde von drei doppelt gewerteten Spielen', () => {
    let sheet = createSheet({ kontraRe: true, ramsch: false, bock: true }, null);
    sheet = recordGame(sheet, { ...won(1, 24), won: false, declarerPoints: 60 }, 1);
    expect(sheet.bockQueue).toBe(3);
    sheet = recordGame(sheet, won(0, 24), 2);
    expect(sheet.entries[1]!.bock).toBe(true);
    expect(sheet.entries[1]!.scores).toEqual([98, 0, 0]);
    sheet = recordGame(sheet, { kind: 'eingepasst' }, 3); // Einpassen verbraucht kein Bock
    expect(sheet.bockQueue).toBe(2);
    sheet = recordGame(sheet, won(0, 24), 4);
    sheet = recordGame(sheet, won(0, 24), 5);
    expect(sheet.bockQueue).toBe(0);
    sheet = recordGame(sheet, won(0, 24), 6);
    expect(sheet.entries.at(-1)!.bock).toBe(false);
  });

  it('ohne Bock-Option lösen 60:60-Spiele nichts aus', () => {
    let sheet = createSheet({ kontraRe: false, ramsch: false, bock: false }, null);
    sheet = recordGame(sheet, { ...won(1, 24), won: false, declarerPoints: 60 }, 1);
    expect(sheet.bockQueue).toBe(0);
  });
});
