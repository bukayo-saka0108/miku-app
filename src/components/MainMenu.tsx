/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TOURNAMENT_STAGES } from '../data/stages';
import { Stage, GameSettings } from '../types';
import { Play, Settings, Shield, Zap, Award, Info, Disc } from 'lucide-react';
import { motion } from 'motion/react';

interface MainMenuProps {
  onStartStage: (stage: Stage) => void;
  settings: GameSettings;
  updateSettings: (update: Partial<GameSettings>) => void;
}

export default function MainMenu({ onStartStage, settings, updateSettings }: MainMenuProps) {
  const [selectedStageId, setSelectedStageId] = useState(1);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const activeStage = TOURNAMENT_STAGES.find((s) => s.id === selectedStageId) || TOURNAMENT_STAGES[0];

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 font-sans">
      
      {/* Premium Magical Kick-off Header Banner */}
      <div className="relative rounded-3xl overflow-hidden p-6 md:p-10 bg-slate-900 border border-cyan-500/30 shadow-2xl shadow-cyan-950/20 text-center mb-8">
        {/* Neon decorative background shapes */}
        <div className="absolute top-0 left-0 w-full h-full bg-linear-to-br from-cyan-950/20 via-slate-950 to-purple-950/20 pointer-events-none" />
        <div className="absolute -top-24 -left-20 w-64 h-64 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute -bottom-24 -right-20 w-64 h-64 bg-fuchsia-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" />

        <div className="relative">
          <span className="px-3 py-1 text-xs font-mono font-bold tracking-widest uppercase border border-cyan-400/50 text-cyan-300 bg-cyan-950/60 rounded-full">
            HATSUNE MIKU PROTOTYPE INTERACTIVE 2026
          </span>
          
          <h1 className="mt-4 text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter text-stone-100 uppercase">
            初音ミク <br className="xs:block md:hidden"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-fuchsia-400">
              マジカル・キックオフ
            </span> 
            <span className="text-stone-300 font-light"> 2026</span>
          </h1>
          
          <p className="mt-3.5 text-sm md:text-base text-stone-400 max-w-2xl mx-auto font-medium">
            初音ミクとサッカーの奇跡のコラボレーション！リズムにシンセ音がシンクロする。
            音楽のサビ「SABI」の瞬間に必殺マジカルシュートを決めて、世界のライバルを打ち破ろう！
          </p>

          <div className="mt-6 flex justify-center gap-4 flex-wrap">
            <button
              onClick={() => onStartStage(activeStage)}
              className="px-8 py-3.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 font-bold tracking-wide text-slate-950 flex items-center justify-center gap-2 shadow-lg shadow-cyan-400/30 hover:shadow-cyan-400/50 transition-all cursor-pointer text-base"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              キックオフ！
            </button>

            <button
              onClick={() => setShowTutorial(!showTutorial)}
              className="px-6 py-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 font-bold text-stone-200 flex items-center justify-center gap-2 transition-all cursor-pointer text-sm"
            >
              <Info className="h-5 w-5 text-cyan-400" />
              遊び方・テクニック
            </button>

            <button
              onClick={() => setShowSettings(!showSettings)}
              className="px-4 py-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-705 border border-slate-700 text-stone-300 hover:text-stone-100 transition-all cursor-pointer"
              title="システム設定"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Embedded Settings Box */}
      {showSettings && (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl mb-8 animate-fade-in font-mono">
          <h3 className="text-base font-bold text-cyan-400 flex items-center gap-2">
            <Settings className="h-4 w-4" />
            システム＆オーディオ設定
          </h3>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm text-stone-300">
            <div className="flex flex-col gap-2">
              <label className="flex justify-between font-bold">
                <span>BGM音量 (Web Audio 楽器)</span>
                <span className="text-cyan-400">{Math.round(settings.volumeBgm * 100)}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.volumeBgm}
                onChange={(e) => updateSettings({ volumeBgm: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg outline-hidden"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="flex justify-between font-bold">
                <span>効果音音量 (SFX発生器)</span>
                <span className="text-fuchsia-400">{Math.round(settings.volumeSfx * 100)}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.volumeSfx}
                onChange={(e) => updateSettings({ volumeSfx: parseFloat(e.target.value) })}
                className="w-full accent-fuchsia-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg outline-hidden"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-slate-800/50">
              <div className="flex flex-col text-xs">
                <span className="font-bold text-stone-200">画面揺れ演出</span>
                <span className="text-stone-500 font-sans mt-0.5">ゴール・シュート時に画面を揺らします。</span>
              </div>
              <input
                type="checkbox"
                checked={settings.screenShake}
                onChange={(e) => updateSettings({ screenShake: e.target.checked })}
                className="w-5 h-5 rounded-md accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-slate-800/50">
              <div className="flex flex-col text-xs">
                <span className="font-bold text-stone-200">リズムサークル補助表示</span>
                <span className="text-stone-500 font-sans mt-0.5">ミクの周囲にキックタイミングを示す輪を表示。</span>
              </div>
              <input
                type="checkbox"
                checked={settings.showRhythmOverlay}
                onChange={(e) => updateSettings({ showRhythmOverlay: e.target.checked })}
                className="w-5 h-5 rounded-md accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Instruction Card */}
      {showTutorial && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-slate-900 border border-slate-800 rounded-2xl mb-8 animate-fade-in font-sans">
          <div>
            <h3 className="text-base font-bold text-cyan-400 flex items-center gap-1.5">
              <Disc className="h-4 w-4 animate-spin" />
              音楽に合わせる「マジカル・キック」秘訣
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-stone-300 text-sm list-disc pl-5">
              <li>
                <strong className="text-pink-400 font-semibold">サビ到来チャンス：</strong> 
                ピッチがピンク色に染まるサビ中は、すべてのシュートが
                高威力のマジカルキックになり、敵を薙ぎ払って飛びます！
              </li>
              <li>
                <strong className="text-fuchsia-400 font-semibold">リズムパーフェクトシュート：</strong> 
                BGMの1拍（ビート）に合わせてスペースキーを叩くと、最高速度の
                「パーフェクトシュート」が発動！敵キーパーも追いつけません。
              </li>
              <li>
                <strong className="text-cyan-300 font-semibold">スタミナダッシュ：</strong> 
                Shiftキーを押すと、スタミナゲージを消費して高速移動が可能です。
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-base font-bold text-sky-400 flex items-center gap-1.5">
              <Shield className="h-4 w-4" />
              ディフェンスとフィールドアイテム
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-stone-300 text-sm list-disc pl-5">
              <li>
                <strong className="text-amber-400 font-semibold">スライドタックル：</strong> 
                敵がボールをキープしている時に、近くで Shift を押すと
                スライドタックルを発動！敵を一時的に気絶させてボールを奪えます。
              </li>
              <li>
                <strong className="text-teal-300 font-semibold">🌱 ネギ・ブースト：</strong> 
                走るスピードが一定時間 1.4 倍にスピードアップします。
              </li>
              <li>
                <strong className="text-cyan-300 font-semibold">🛡️ サイバーシールド：</strong> 
                敵のタックルによる気絶を完全に 1 回無効化し、相手をカウンター気絶させます。
              </li>
              <li>
                <strong className="text-fuchsia-300 font-semibold">🔮 メガマグネット：</strong> 
                周囲のボールを自動で吸い付けるようになり、シュート初速もアップします。
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Interactive Tournament Ladder Sector / Bento Grid */}
      <div>
        <h2 className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-stone-200 to-stone-400 mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-cyan-400" />
          トーナメントステージ選択
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {TOURNAMENT_STAGES.map((s) => {
            const isSelected = s.id === selectedStageId;
            return (
              <button
                key={s.id}
                onClick={() => setSelectedStageId(s.id)}
                className={`relative flex flex-col p-4 rounded-2xl text-left border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-900 border-cyan-400 shadow-md shadow-cyan-400/10 scale-102'
                    : 'bg-slate-900/40 hover:bg-slate-900/80 border-slate-800'
                }`}
              >
                {/* Visual glow indicator */}
                {isSelected && (
                  <span className="absolute top-3 right-3 h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
                )}

                <span className="text-xs font-mono font-medium tracking-wide text-cyan-400/80">
                  STAGE 0{s.id}
                </span>
                
                <span className="mt-1 font-bold text-stone-200 text-base leading-tight truncate">
                  {s.opponent.split(' ')[0]}
                </span>

                <span className="mt-2.5 inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase w-max"
                  style={{
                    backgroundColor: isSelected ? s.opponentColor + '20' : 'rgba(255,255,255,0.05)',
                    color: isSelected ? s.opponentColor : '#cbd5e1',
                    border: `1px solid ${isSelected ? s.opponentColor + '40' : 'rgba(255,255,255,0.1)'}`
                  }}
                >
                  {s.difficultyJa}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Stage Detail Deep-Dive */}
        <div className={`mt-5 p-5 rounded-2xl border border-slate-800/80 bg-linear-to-r ${activeStage.bannerColor} bg-slate-900/40 relative overflow-hidden`}>
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-stone-100 flex items-center gap-2">
                  <span className="text-cyan-400 font-mono">#0{activeStage.id}</span>
                  {activeStage.name}
                </h3>
                <p className="mt-2 text-stone-300 text-xs leading-relaxed max-w-xl font-medium">
                  {activeStage.description}
                </p>
              </div>

              {/* Opponent detailed stats */}
              <div className="mt-4 flex gap-4 text-xs font-mono text-stone-300 flex-wrap">
                <span className="flex items-center gap-1.5 bg-slate-950/40 px-2.5 py-1 rounded-md">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activeStage.opponentColor }} />
                  ライバル軍: {activeStage.opponent}
                </span>
                <span className="flex items-center gap-1.5 bg-slate-950/40 px-2.5 py-1 rounded-md">
                  🎧 BGM: {activeStage.bgmName} ({activeStage.bpm} BPM)
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-center items-center bg-slate-950/60 rounded-xl p-4 border border-slate-800/80 text-center">
              <span className="text-xs font-mono font-bold text-stone-400">勝利ノルマ</span>
              <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400 mt-1">
                先に {activeStage.targetScore} 点
              </span>
              <span className="text-[10px] text-stone-500 font-sans mt-0.5">時間制限: {activeStage.timeLimit} 秒</span>

              <button
                onClick={() => onStartStage(activeStage)}
                className="mt-3.5 w-full py-2 rounded-lg bg-linear-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 font-bold text-xs text-slate-950 tracking-wider transition-all shadow-md cursor-pointer uppercase"
              >
                試合開始
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
