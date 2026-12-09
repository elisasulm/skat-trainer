/**
 * App-Rahmen: lädt Einstellungen und laufende Liste, schaltet zwischen den Bildschirmen.
 */
import { useEffect, useState } from 'react';
import { createSheet } from '../engine/sheet';
import { CHAPTERS } from '../lessons/chapters';
import type { LearningGame } from '../lessons/learningGames';
import {
  loadCurrent,
  loadProgress,
  loadSettings,
  loadSheet,
  saveProgress,
  saveSettings,
  saveSheet,
  type LearnProgress,
  type SavedGame,
  type StoredSheet,
} from '../storage/db';
import { Gallery } from './dev/Gallery';
import { useSkatGame } from './game/useSkatGame';
import { ChapterView } from './screens/ChapterView';
import { GameScreen } from './screens/GameScreen';
import { LearnScreen } from './screens/LearnScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StartScreen } from './screens/StartScreen';
import { DEFAULT_SETTINGS, tempoFor, type Settings } from './settings';

type Screen = 'start' | 'spiel' | 'einstellungen' | 'lernen' | 'kapitel';

interface Running {
  stored: StoredSheet;
  resume: SavedGame | null;
  /** Schlüssel, damit eine neue Liste den Spielzustand frisch aufsetzt. */
  key: string;
}

export function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [screen, setScreen] = useState<Screen>('start');
  const [running, setRunning] = useState<Running | null>(null);
  const [saved, setSaved] = useState<Running | null>(null);
  const [progress, setProgress] = useState<LearnProgress>({ chapters: [], games: [] });
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    void (async () => {
      const p = await loadProgress().catch(() => undefined);
      if (p) setProgress(p);
      const s = await loadSettings().catch(() => undefined);
      setSettings({ ...DEFAULT_SETTINGS, ...s });
      const cur = await loadCurrent().catch(() => undefined);
      if (cur) {
        const sheet = await loadSheet(cur.sheetId);
        if (sheet) setSaved({ stored: sheet, resume: cur, key: sheet.sheet.id });
      }
    })();
  }, []);

  // Farbschema
  useEffect(() => {
    if (!settings) return;
    const dark =
      settings.theme === 'dunkel' ||
      (settings.theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dunkel' : 'hell';
  }, [settings]);

  if (new URLSearchParams(location.search).has('galerie')) return <Gallery />;
  if (!settings) return <div className="loading">Karten werden gemischt …</div>;

  const updateSettings = (s: Settings) => {
    setSettings(s);
    void saveSettings(s);
  };

  const updateProgress = (p: LearnProgress) => {
    setProgress(p);
    void saveProgress(p);
  };

  const startGame = (stored: StoredSheet, first?: SavedGame) => {
    void saveSheet(stored);
    setRunning({ stored, resume: first ?? null, key: stored.sheet.id });
    setScreen('spiel');
  };

  const playLearningGame = (lg: LearningGame) => {
    const stored: StoredSheet = {
      sheet: createSheet(lg.start.rules, null),
      opponents: lg.opponents,
      practice: true,
    };
    startGame(stored, { sheetId: stored.sheet.id, start: lg.start, actions: [] });
    if (!progress.games.includes(lg.id))
      updateProgress({ ...progress, games: [...progress.games, lg.id] });
  };

  if (screen === 'lernen') {
    return (
      <LearnScreen
        progress={progress}
        onOpenChapter={(i) => {
          setChapter(i);
          setScreen('kapitel');
        }}
        onPlay={playLearningGame}
        onBack={() => setScreen('start')}
        deck={settings.deck}
      />
    );
  }

  if (screen === 'kapitel') {
    const ch = CHAPTERS[chapter]!;
    return (
      <ChapterView
        key={ch.id}
        chapter={ch}
        number={chapter + 1}
        deck={settings.deck}
        onBack={() => setScreen('lernen')}
        onDone={() => {
          if (!progress.chapters.includes(ch.id))
            updateProgress({ ...progress, chapters: [...progress.chapters, ch.id] });
          if (chapter + 1 < CHAPTERS.length) setChapter(chapter + 1);
          else setScreen('lernen');
        }}
      />
    );
  }

  if (screen === 'einstellungen') {
    return (
      <SettingsScreen
        settings={settings}
        onChange={updateSettings}
        onBack={() => setScreen(running ? 'spiel' : 'start')}
      />
    );
  }

  if (screen === 'spiel' && running) {
    return (
      <RunningGame
        key={running.key}
        running={running}
        settings={settings}
        onMenu={async () => {
          // Stand aus dem Speicher holen, damit "Fortsetzen" genau hier weitermacht.
          const sheet = await loadSheet(running.stored.sheet.id);
          const cur = await loadCurrent();
          if (sheet) {
            setRunning({
              stored: sheet,
              resume: cur?.sheetId === sheet.sheet.id ? cur : null,
              key: `${sheet.sheet.id}-${Date.now()}`,
            });
          }
          setScreen('start');
        }}
      />
    );
  }

  return (
    <StartScreen
      settings={settings}
      canResume={Boolean(running || saved)}
      onResume={() => {
        if (!running && saved) setRunning(saved);
        setScreen('spiel');
      }}
      onStart={(stored) => startGame(stored)}
      onLearn={() => setScreen('lernen')}
      learnedChapters={progress.chapters.length}
      onSettings={() => setScreen('einstellungen')}
    />
  );
}

function RunningGame({
  running,
  settings,
  onMenu,
}: {
  running: Running;
  settings: Settings;
  onMenu: () => void;
}) {
  const g = useSkatGame(
    running.stored,
    running.resume,
    tempoFor(settings.tempo, settings.lernmodus),
  );
  return <GameScreen g={g} settings={settings} onMenu={onMenu} />;
}
