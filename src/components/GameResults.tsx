/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { GameStats, Stage } from '../types';
import { RefreshCw, Play, Home, Zap, Shield, Sparkles, AlertCircle } from 'lucide-react';
import { TOURNAMENT_STAGES } from '../data/stages';

interface GameResultsProps {
  stats: GameStats;
  isVictory: boolean;
  activeStage: Stage;
  onRetry: () => void;
  onNextStage: (nextStage: Stage) => void;
  onReturnMenu: () => void;
}

export default function GameResults({
  stats,
  isVictory,
  activeStage,
  onRetry,
  onNextStage,
  onReturnMenu,
}: GameResultsProps) {
  // Determine if there is a next stage in the tournament
  const nextStage = TOURNAMENT_STAGES.find((s) => s.id === activeStage.id + 1);

  // Compute accuracy rhythm percentage
  const perfectRate = stats.totalShots > 0 
    ? Math.round((stats.perfectKicks / stats.totalShots) * 100) 
    : 0;

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8 font-sans">
      <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        
        {/* Colorful backdrop spotlight grids */}
        <div className={`absolute top-0 left-0 w-full h-full bg-slate-950/20 pointer-events-none`} />
        <div className={`absolute -top-32 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none animate-pulse ${isVictory ? 'bg-cyan-400' : 'bg-red-500'}`} />

        <div className="relative text-center">
          
          {/* Status Icon Indicator */}
          <div className="flex justify-center mb-4">
            {isVictory ? (
              <div className="p-4 rounded-full bg-cyan-500/10 border border-cyan-400/40 text-cyan-300 animate-bounce">
                <Sparkles className="h-10 w-10" />
              </div>
            ) : (
              <div className="p-4 rounded-full bg-red-500/10 border border-red-500/40 text-red-300 animate-pulse">
                <AlertCircle className="h-10 w-10" />
              </div>
            )}
          </div>

          <span className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase">
            {activeStage.name}
          </span>

          <h1 className="mt-2 text-4xl md:text-5xl font-black uppercase tracking-tight">
            {isVictory ? (
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-fuchsia-400">
                VICTORY! 勝利！
              </span>
            ) : (
              <span className="text-red-500">
                MATCH OVER 敗北
              </span>
            )}
          </h1>

          <p className="mt-2 text-sm text-stone-400 font-medium">
            {isVictory 
              ? 'おめでとうございます！ミクFCが見事なコンボワークで試合を制しました！' 
              : '惜しい！相手の高速ディフェンスに阻まれました。リズムタイミングを意識して再挑戦しましょう。'}
          </p>

          {/* Interactive Scoreboard Display */}
          <div className="mt-6 flex items-center justify-center gap-6 bg-slate-950/80 border border-slate-800/80 rounded-2xl py-5 px-6 max-w-sm mx-auto">
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-mono font-bold text-cyan-300">MIKU FC</span>
              <span className="text-4xl font-extrabold font-mono mt-0.5 text-stone-100">{stats.scorePlayer}</span>
            </div>
            
            <div className="text-xl font-bold font-mono text-stone-600">-</div>

            <div className="flex flex-col items-center">
              <span className="text-[10px] font-mono font-bold text-red-400">OPPONENT</span>
              <span className="text-4xl font-extrabold font-mono mt-0.5 text-stone-100">{stats.scoreEnemy}</span>
            </div>
          </div>

          {/* Detailed Performance Statistics */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-left font-mono">
            <div className="bg-slate-950/40 border border-slate-800/50 p-3.5 rounded-xl">
              <span className="text-[10px] uppercase font-bold text-stone-500 block">総キック数</span>
              <span className="text-lg font-extrabold text-stone-200 mt-0.5 block">{stats.totalShots}</span>
            </div>

            <div className="bg-slate-950/40 border border-slate-800/50 p-3.5 rounded-xl">
              <span className="text-[10px] uppercase font-bold text-stone-500 block">マジカルキック</span>
              <span className="text-lg font-extrabold text-fuchsia-400 mt-0.5 block">{stats.magicalShots}</span>
            </div>

            <div className="bg-slate-950/40 border border-slate-800/50 p-3.5 rounded-xl">
              <span className="text-[10px] uppercase font-bold text-stone-500 block">リズム判定</span>
              <span className="text-lg font-extrabold text-cyan-300 mt-0.5 block">{stats.perfectKicks} 回</span>
            </div>

            <div className="bg-slate-950/40 border border-slate-800/50 p-3.5 rounded-xl">
              <span className="text-[10px] uppercase font-bold text-stone-500 block">パーフェクト率</span>
              <span className="text-lg font-extrabold text-yellow-400 mt-0.5 block">{perfectRate}%</span>
            </div>
          </div>

          {/* Action flows with premium responsive buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onRetry}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 font-bold text-sm text-stone-300 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              もう一度プレイ
            </button>

            {isVictory && nextStage ? (
              <button
                onClick={() => onNextStage(nextStage)}
                className="w-full sm:w-auto px-8 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 font-bold text-sm text-slate-950 flex items-center justify-center gap-2 shadow-lg shadow-cyan-400/20 transition-all cursor-pointer"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                次のステージへ進む
              </button>
            ) : isVictory && !nextStage ? (
              <div className="w-full sm:w-auto p-[1px] rounded-xl bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-yellow-300">
                <div className="px-6 py-3 rounded-xl bg-slate-950 font-black text-xs text-yellow-300 tracking-wider animate-pulse flex items-center gap-2">
                  🏆 全トーナメント制覇！(LEEK MASTER) 🏆
                </div>
              </div>
            ) : null}

            <button
              onClick={onReturnMenu}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 font-bold text-sm text-stone-300 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Home className="h-4 w-4" />
              ステージ一覧へ戻る
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
