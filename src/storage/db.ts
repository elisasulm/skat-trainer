/**
 * Lokale Speicherung im Browser (IndexedDB über die Bibliothek idb).
 * Alles bleibt auf dem Gerät; es gibt keinen Server.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { GameAction, CreateGameOptions } from '../engine/game';
import type { GameResult } from '../engine/scoring';
import type { ScoreSheet } from '../engine/sheet';
import type { Settings } from '../ui/settings';

/** Ein laufendes Spiel, als Startparameter plus Aktionsfolge (so lässt es sich exakt wiederherstellen). */
export interface SavedGame {
  sheetId: string;
  start: CreateGameOptions;
  actions: GameAction[];
}

/** Abgeschlossenes Spiel für Nachbesprechung und Statistik (Stufe 3). */
export interface GameRecord {
  id?: number;
  sheetId: string;
  finishedAt: number;
  start: CreateGameOptions;
  actions: GameAction[];
  result: GameResult;
  /** Die Personas an den Sitzen 1 und 2. */
  opponents: [string, string];
}

export interface StoredSheet {
  sheet: ScoreSheet;
  opponents: [string, string];
  practice: boolean;
}

interface SkatDB extends DBSchema {
  kv: { key: string; value: unknown };
  sheets: { key: string; value: StoredSheet };
  games: { key: number; value: GameRecord; indexes: { bySheet: string } };
}

let dbPromise: Promise<IDBPDatabase<SkatDB>> | null = null;

function db() {
  dbPromise ??= openDB<SkatDB>('skat-trainer', 1, {
    upgrade(d) {
      d.createObjectStore('kv');
      d.createObjectStore('sheets', { keyPath: 'sheet.id' });
      const games = d.createObjectStore('games', { keyPath: 'id', autoIncrement: true });
      games.createIndex('bySheet', 'sheetId');
    },
  });
  return dbPromise;
}

export async function loadSettings(): Promise<Settings | undefined> {
  return (await db()).get('kv', 'settings') as Promise<Settings | undefined>;
}
export async function saveSettings(s: Settings) {
  await (await db()).put('kv', s, 'settings');
}

/** Lernfortschritt: abgeschlossene Kapitel und gespielte Lernspiele. */
export interface LearnProgress {
  chapters: string[];
  games: string[];
}

export async function loadProgress(): Promise<LearnProgress> {
  const p = (await (await db()).get('kv', 'progress')) as LearnProgress | undefined;
  return p ?? { chapters: [], games: [] };
}
export async function saveProgress(p: LearnProgress) {
  await (await db()).put('kv', p, 'progress');
}

export async function loadCurrent(): Promise<SavedGame | undefined> {
  return (await db()).get('kv', 'current') as Promise<SavedGame | undefined>;
}
export async function saveCurrent(g: SavedGame | null) {
  const d = await db();
  if (g) await d.put('kv', g, 'current');
  else await d.delete('kv', 'current');
}

export async function saveSheet(s: StoredSheet) {
  await (await db()).put('sheets', s);
}
export async function loadSheet(id: string) {
  return (await db()).get('sheets', id);
}
export async function allSheets(): Promise<StoredSheet[]> {
  const list = await (await db()).getAll('sheets');
  return list.sort((a, b) => b.sheet.createdAt - a.sheet.createdAt);
}

export async function addGameRecord(r: GameRecord) {
  await (await db()).add('games', r);
}
export async function allGameRecords(): Promise<GameRecord[]> {
  return (await db()).getAll('games');
}
