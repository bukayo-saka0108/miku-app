/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { GameState, Stage, GameStats, GameSettings } from './types';
import { TOURNAMENT_STAGES } from './data/stages';
import MainMenu from './components/MainMenu';
import GameCanvas from './components/GameCanvas';
import GameResults from './components/GameResults';
import { audioEngine } from './utils/audio';
import { Disc, Info, Heart } from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [activeStage, setActiveStage] = useState<Stage>(TOURNAMENT_STAGES[0]);
  const [matchStats, setMatchStats] = useState<GameStats | null>(null);
  const [isVictory, setIsVictory] = useState<boolean>(false);

  // Global settings state
  const [settings, setSettings] = useState<GameSettings>({
    volumeBgm: 0.5,
    volumeSfx: 0.6,
    synthesisEnabled: true,
    screenShake: true,
    showRhythmOverlay: true,
  });

  const updateSettings = (update: Partial<GameSettings>) => {
    setSettings((prev) => {
      const merged = { ...prev, ...update };
      // Push volume changes down into running audio engine context
      audioEngine.setVolumeBgm(merged.synthesisEnabled ? merged.volumeBgm : 0);
      audioEngine.setVolumeSfx(merged.synthesisEnabled ? merged.volumeSfx : 0);
      return merged;
    });
  };

  // Keep synthesizer volume synchronized to user preferences
  useEffect(() => {
    updateSettings({});
  }, []);

  const handleStartStage = (stage: Stage) => {
    // Ensure Web Audio remains resumed
    audioEngine.resume();
    setActiveStage(stage);
    setGameState(GameState.PLAYING);
  };

  const handleGameFinished = (stats: GameStats, playerWins: boolean) => {
    setMatchStats(stats);
    setIsVictory(playerWins);
    setGameState(GameState.GAME_OVER);
  };

  const handleNextStage = (nextStage: Stage) => {
    setActiveStage(nextStage);
    setGameState(GameState.PLAYING);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-slate-900 transition-colors duration-500 pb-8">
      
      {/* Small Ambient Top decorative border */}
      <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 via-teal-300 to-fuchsia-400" />

      {/* Main Container viewport wrapper */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        {gameState === GameState.MENU && (
          <MainMenu
            onStartStage={handleStartStage}
            settings={settings}
            updateSettings={updateSettings}
          />
        )}

        {gameState === GameState.PLAYING && (
          <GameCanvas
            activeStage={activeStage}
            settings={settings}
            updateSettings={updateSettings}
            onGameFinished={handleGameFinished}
            onExitGame={() => setGameState(GameState.MENU)}
          />
        )}

        {gameState === GameState.GAME_OVER && matchStats && (
          <GameResults
            stats={matchStats}
            isVictory={isVictory}
            activeStage={activeStage}
            onRetry={() => handleStartStage(activeStage)}
            onNextStage={handleNextStage}
            onReturnMenu={() => setGameState(GameState.MENU)}
          />
        )}
      </main>

      {/* Humble aesthetic footer, matching No Telemetry/Anti-AI Slop guidelines constraint */}
      <footer className="mt-8 flex flex-col items-center justify-center text-center px-4 font-mono select-none">
        <div className="flex items-center gap-2 text-stone-500 text-[11px] font-medium leading-none">
          <span>HATSUNE MIKU MAGICAL KICK-OFF 2026</span>
          <span className="text-stone-700">•</span>
          <div className="flex items-center gap-1">
            <span>Powered by Web Audio Chiptune Synths</span>
            <span className="text-pink-500">♥</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
