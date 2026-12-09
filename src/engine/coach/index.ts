/**
 * Der Trainer: erklärt jeden Zug in einfacher Sprache.
 *
 * - tipFor: Tipp für deinen nächsten Zug, mit Begründung.
 * - judgeCard / judgePlay: Rückmeldung zu der Karte, die du gespielt hast.
 * - commentAction: Kommentar zu einem Zug eines Mitspielers.
 * - trickSummary: wer den Stich bekommt und wie viele Augen.
 * - buildLog: Verlauf eines Spiels mit allen Kommentaren.
 */
export { tipFor, commentAction } from './tips';
export { judgeCard, judgePlay, trickSummary } from './play';
export { GLOSSARY, GAME_IN_BRIEF, findTerms } from './glossary';
export {
  gameStartText,
  phaseText,
  pointsFormula,
  resultExplanation,
  scoreLine,
  trickExplanation,
} from './narrate';
export { buildLog, type LogEntry, type CoachMode } from './log';
export { trumpExplanation, valueExplanation } from './decisions';
export { FRENCH_NAMING, GERMAN_NAMING, type Naming } from './naming';
export type { Judgement, Names, Tip } from './types';
export * from './cheatsheet';
