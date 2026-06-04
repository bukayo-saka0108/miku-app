/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GameState {
  MENU = 'MENU',
  STAGE_SELECT = 'STAGE_SELECT',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GOAL_CELEBRATION = 'GOAL_CELEBRATION',
  GAME_OVER = 'GAME_OVER',
  TOURNAMENT_WIN = 'TOURNAMENT_WIN'
}

export interface Player {
  x: number;
  y: number;
  radius: number;
  speed: number;
  dashCooldown: number;
  color: string;
  name: string;
  dribbleAngle: number;
  stamina: number;
  maxStamina: number;
  dizzyTime: number; // in frames, when tackled
}

export interface Enemy {
  x: number;
  y: number;
  radius: number;
  speed: number;
  color: string;
  name: string;
  state: 'CHASE_BALL' | 'INTERCEPT' | 'DEFEND' | 'RETREAT' | 'DIZZY';
  dizzyTime: number;
}

export interface Ball {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  color: string;
  holder: 'player' | 'enemy' | null;
  lastHolder: 'player' | 'enemy' | null;
  magicalEnergy: number; // 0 to 100
  trail: Array<{ x: number; y: number; alpha: number; isMagical: boolean }>;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number; // remaining life frames
  maxLife: number;
  glow: boolean;
}

export interface Stage {
  id: number;
  name: string;
  opponent: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'MikuMiku';
  difficultyJa: string;
  opponentColor: string;
  opponentAccent: string;
  enemySpeed: number;
  bgmName: string;
  bgmStyle: string; // 'Senbonzakura' | 'PoPiPo' | 'Melt' | 'Gekisho'
  bpm: number;
  targetScore: number;
  timeLimit: number; // in seconds
  description: string;
  bannerColor: string;
}

export interface GameStats {
  scorePlayer: number;
  scoreEnemy: number;
  matchTimer: number; // in seconds remaining
  isSabitTime: boolean; // active chorus
  sabitGauge: number; // visual progress bar for sabit cycle
  totalShots: number;
  magicalShots: number;
  perfectKicks: number;
  goalsScored: number;
}

export interface PowerUp {
  x: number;
  y: number;
  type: 'L_BOOST' | 'SHIELD' | 'MEGA_KICK' | 'STAMINA';
  radius: number;
  active: boolean;
  spawnTimer: number; // duration left on field
}

export interface GameSettings {
  volumeBgm: number; // 0 to 1
  volumeSfx: number; // 0 to 1
  synthesisEnabled: boolean;
  screenShake: boolean;
  showRhythmOverlay: boolean;
}
