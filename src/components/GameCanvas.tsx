/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { GameStats, Player, Enemy, Ball, Particle, PowerUp, Stage, GameSettings } from '../types';
import { audioEngine } from '../utils/audio';
import { Volume2, VolumeX, Shield, Zap, CircleAlert, Disc } from 'lucide-react';

interface GameCanvasProps {
  activeStage: Stage;
  settings: GameSettings;
  updateSettings: (update: Partial<GameSettings>) => void;
  onGameFinished: (stats: GameStats, isVictory: boolean) => void;
  onExitGame: () => void;
}

export default function GameCanvas({
  activeStage,
  settings,
  updateSettings,
  onGameFinished,
  onExitGame,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Match Scoring & Timer
  const [scorePlayer, setScorePlayer] = useState(0);
  const [scoreEnemy, setScoreEnemy] = useState(0);
  const [matchTimer, setMatchTimer] = useState(activeStage.timeLimit);
  const [isSabit, setIsSabit] = useState(false);
  const [sabitProgress, setSabitProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string>('MATCH START!');
  const [statusTimer, setStatusTimer] = useState<number>(120); // frames to show
  const [powerUpMessage, setPowerUpMessage] = useState<string | null>(null);
  const [powerUpTimer, setPowerUpTimer] = useState<number>(0);

  // Synchronized beats tracking for React UI
  const [currentBeatStep, setCurrentBeatStep] = useState(0);
  const [beatVisualPulse, setBeatVisualPulse] = useState(false);

  // References to keep loop physics mutable without triggers
  const stateRef = useRef<{
    player: Player;
    enemy: Enemy;
    ball: Ball;
    particles: Particle[];
    powerUps: PowerUp[];
    keys: Record<string, boolean>;
    gameTimer: number;
    scorePlayer: number;
    scoreEnemy: number;
    matchTimer: number;
    isSabit: boolean;
    totalShots: number;
    magicalShots: number;
    perfectKicks: number;
    goalsScored: number;
    shakeFrames: number;
    lastSpacePressed: boolean;
    lastShiftPressed: boolean;
    playerTackleCooldown: number;
    mikuShieldDuration: number; // in frames
    mikuSpeedBoostDuration: number;
    mikuMegaKickDuration: number;
    powerupSpawnTimer: number;
  }>({
    player: {
      x: 180,
      y: 250,
      radius: 17,
      speed: 4.2,
      dashCooldown: 0,
      color: '#39c5bb',
      name: 'Miku',
      dribbleAngle: 0,
      stamina: 100,
      maxStamina: 100,
      dizzyTime: 0,
    },
    enemy: {
      x: 620,
      y: 250,
      radius: 17,
      speed: activeStage.enemySpeed,
      color: activeStage.opponentColor,
      name: activeStage.opponent,
      state: 'CHASE_BALL',
      dizzyTime: 0,
    },
    ball: {
      x: 400,
      y: 250,
      radius: 9,
      vx: 0,
      vy: 0,
      color: '#ffffff',
      holder: null,
      lastHolder: null,
      magicalEnergy: 0,
      trail: [],
    },
    particles: [],
    powerUps: [],
    keys: {},
    gameTimer: 0,
    scorePlayer: 0,
    scoreEnemy: 0,
    matchTimer: activeStage.timeLimit,
    isSabit: false,
    totalShots: 0,
    magicalShots: 0,
    perfectKicks: 0,
    goalsScored: 0,
    shakeFrames: 0,
    lastSpacePressed: false,
    lastShiftPressed: false,
    playerTackleCooldown: 0,
    mikuShieldDuration: 0,
    mikuSpeedBoostDuration: 0,
    mikuMegaKickDuration: 0,
    powerupSpawnTimer: 200, // Spawn attempt clock
  });

  // Goal locations
  const GOAL_TOP = 170;
  const GOAL_BOTTOM = 330;
  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 500;

  // Initial setup & soundtrack start
  useEffect(() => {
    audioEngine.resume();
    audioEngine.startMusic(activeStage.bgmStyle as any, activeStage.bpm);
    audioEngine.setSabitActive(false);
    audioEngine.playWhistle();

    // Register BGM beat timing responses
    audioEngine.registerBeatCallback((step, bpm, isSabitActive) => {
      setCurrentBeatStep(step);
      setBeatVisualPulse(true);
      setTimeout(() => setBeatVisualPulse(false), 90);
    });

    // Match seconds countdown
    const secondsInterval = setInterval(() => {
      setMatchTimer((prev) => {
        if (prev <= 1) {
          clearInterval(secondsInterval);
          handleMatchOver(true); // normal ending
          return 0;
        }
        stateRef.current.matchTimer = prev - 1;
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(secondsInterval);
      audioEngine.stopMusic();
      audioEngine.unregisterBeatCallback();
    };
  }, [activeStage]);

  // Hook game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const loop = () => {
      updatePhysics();
      renderDraw(ctx);
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    // Keyboard listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      stateRef.current.keys[e.code] = true;
      audioEngine.resume(); // Ensure resume on any active engagement
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Update loop for physics calculations
  const updatePhysics = () => {
    const s = stateRef.current;
    s.gameTimer++;

    // 1. Procedural SABIT timer (cycles every 12 seconds: 7s verse, 5s chorus)
    const cycleLength = 720; // 12 seconds at 60fps
    const inCycle = s.gameTimer % cycleLength;
    const currentSabit = inCycle >= 420; // Last 5 seconds are Sabit
    
    if (currentSabit !== s.isSabit) {
      s.isSabit = currentSabit;
      setIsSabit(currentSabit);
      audioEngine.setSabitActive(currentSabit);
      
      if (currentSabit) {
        setStatusMessage('🎵 サビ到来！マジカル全力シュート！ 🎵');
        setStatusTimer(150);
        s.shakeFrames = 15; // shake the pitch briefly on entrance
        // Sparkle particles everywhere!
        spawnExplosion(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#ff007f', 40, true);
        spawnExplosion(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#39c5bb', 40, true);
      } else {
        setStatusMessage('（Aメロ／サビを待ってキック！）');
        setStatusTimer(100);
      }
    }
    
    // Set visual gauge state
    setSabitProgress(inCycle / cycleLength);

    // Decrement temporary status message ticks
    setStatusTimer((prev) => (prev > 0 ? prev - 1 : 0));
    setPowerUpTimer((prev) => (prev > 0 ? prev - 1 : 0));

    // Decrement temporary buffs
    if (s.mikuShieldDuration > 0) s.mikuShieldDuration--;
    if (s.mikuSpeedBoostDuration > 0) s.mikuSpeedBoostDuration--;
    if (s.mikuMegaKickDuration > 0) s.mikuMegaKickDuration--;

    // 2. Player Mechanics & Movement
    const p = s.player;
    if (p.dizzyTime > 0) {
      p.dizzyTime--;
      // Dizzy particles spawning
      if (s.gameTimer % 5 === 0) {
        s.particles.push({
          x: p.x + (Math.random() - 0.5) * 20,
          y: p.y - p.radius - 5,
          vx: (Math.random() - 0.5) * 1,
          vy: -2,
          color: '#ffff00',
          size: 3,
          life: 25,
          maxLife: 25,
          glow: true,
        });
      }
    } else {
      let dx = 0;
      let dy = 0;
      const keys = s.keys;

      if (keys['ArrowUp'] || keys['KeyW']) dy -= 1;
      if (keys['ArrowDown'] || keys['KeyS']) dy += 1;
      if (keys['ArrowLeft'] || keys['KeyA']) dx -= 1;
      if (keys['ArrowRight'] || keys['KeyD']) dx += 1;

      // Handle Stamina, Sprint, Dash
      const isShift = keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyZ'];
      let currentSprintModifier = 1.0;

      if (isShift && p.stamina > 5 && (dx !== 0 || dy !== 0)) {
        currentSprintModifier = 1.6;
        p.stamina = Math.max(0, p.stamina - 0.8);
        // Spawn cyan dust trail
        if (s.gameTimer % 4 === 0) {
          s.particles.push({
            x: p.x,
            y: p.y + p.radius - 2,
            vx: -dx * 2,
            vy: (Math.random() - 0.5) * 1,
            color: '#39c5bb',
            size: 3 + Math.random() * 3,
            life: 30,
            maxLife: 30,
            glow: false,
          });
        }
      } else {
        p.stamina = Math.min(p.maxStamina, p.stamina + 0.3);
      }

      // Applied item boost speed multipliers
      const speedMultiplier = s.mikuSpeedBoostDuration > 0 ? 1.4 : 1.0;

      if (dx !== 0 || dy !== 0) {
        // Normalize vector
        const length = Math.hypot(dx, dy);
        p.x += (dx / length) * p.speed * currentSprintModifier * speedMultiplier;
        p.y += (dy / length) * p.speed * currentSprintModifier * speedMultiplier;
        p.dribbleAngle += 0.15; // rotate cute details
      }

      // Constrain inside pitch
      p.x = Math.max(p.radius, Math.min(CANVAS_WIDTH - p.radius, p.x));
      p.y = Math.max(p.radius, Math.min(CANVAS_HEIGHT - p.radius, p.y));

      // 3. Sliding Tackle/Parry Trigger with Z / Shift
      if (isShift && !s.lastShiftPressed && s.playerTackleCooldown === 0) {
        s.playerTackleCooldown = 120; // 2 seconds cooldown
        // Trigger sliding sweep mechanics! If enemy is nearby and has the ball, knock them dizzy
        let distEnemy = Math.hypot(p.x - s.enemy.x, p.y - s.enemy.y);
        if (distEnemy < 75) {
          if (s.ball.holder === 'enemy') {
            s.ball.holder = null;
            s.ball.vx = (Math.random() - 0.5) * 5 + 4; // rebound ball rightward
            s.ball.vy = (Math.random() - 0.5) * 5;
            s.enemy.dizzyTime = 100; // Knock dizzy for 1.6s
            s.enemy.state = 'DIZZY';
            audioEngine.playTackle();
            s.shakeFrames = 10;
            setStatusMessage('💥 ナイススライディング・タックル！ 💥');
            setStatusTimer(90);
            spawnExplosion(s.enemy.x, s.enemy.y, '#ffffff', 25, true);
          } else {
            // General sliding stun on empty tackle
            audioEngine.playTackle();
            spawnExplosion(p.x + dx * 30, p.y + dy * 30, '#39c5bb', 10, false);
          }
        }
      }
      s.lastShiftPressed = isShift;
      if (s.playerTackleCooldown > 0) s.playerTackleCooldown--;
    }

    // 4. Enemy AI Update
    const enemy = s.enemy;
    const b = s.ball;

    if (enemy.dizzyTime > 0) {
      enemy.dizzyTime--;
      enemy.state = 'DIZZY';
      if (enemy.dizzyTime === 0) {
        enemy.state = 'CHASE_BALL';
      }
      // Dizzy stars above enemy
      if (s.gameTimer % 6 === 0) {
        s.particles.push({
          x: enemy.x + (Math.random() - 0.5) * 16,
          y: enemy.y - enemy.radius - 5,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -1.5,
          color: '#ef5350',
          size: 2.5,
          life: 20,
          maxLife: 20,
          glow: true,
        });
      }
    } else {
      // Enemy State Machine AI
      if (b.holder === 'player') {
        const distToPlayer = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (distToPlayer < 220) {
          enemy.state = 'CHASE_BALL'; // charge toward ball holder
        } else {
          // Stay goalie or intercept pathway to goal
          enemy.state = 'INTERCEPT';
        }
      } else if (b.holder === 'enemy') {
        enemy.state = 'RETREAT'; // run forward with the ball to shoot
      } else {
        enemy.state = 'CHASE_BALL'; // loose ball
      }

      // Execute states
      let targetX = b.x;
      let targetY = b.y;

      if (enemy.state === 'INTERCEPT') {
        // Block player goal path (Miku goal is at x=0, Enemy goal at x=800)
        targetX = Math.max(500, (p.x + CANVAS_WIDTH) / 2);
        targetY = (p.y + CANVAS_HEIGHT / 2) / 2;
      } else if (enemy.state === 'RETREAT') {
        // Run down left channel towards Miku's goal
        targetX = enemy.x - 100;
        targetY = (b.y + CANVAS_HEIGHT / 2) / 2;
      }

      // Move toward state target
      const dxE = targetX - enemy.x;
      const dyE = targetY - enemy.y;
      const distance = Math.hypot(dxE, dyE);

      if (distance > 5) {
        const trackingSpeed = s.isSabit ? enemy.speed * 1.3 : enemy.speed;
        enemy.x += (dxE / distance) * trackingSpeed;
        enemy.y += (dyE / distance) * trackingSpeed;
      }

      enemy.x = Math.max(enemy.radius + 400, Math.min(CANVAS_WIDTH - enemy.radius, enemy.x)); // confine to defensive half largely for soccer structure
      enemy.y = Math.max(enemy.radius, Math.min(CANVAS_HEIGHT - enemy.radius, enemy.y));

      // Attempt Tackle on Player (if player has the ball, enemy gets close, tackles player)
      if (b.holder === 'player') {
        const distToPlayer = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (distToPlayer < enemy.radius + p.radius + 4) {
          // If player has active Shield, parry enemy, knock enemy dizzy instead!
          if (s.mikuShieldDuration > 0) {
            b.holder = null;
            b.vx = 4;
            b.vy = (Math.random() - 0.5) * 4;
            enemy.dizzyTime = 110;
            enemy.state = 'DIZZY';
            s.mikuShieldDuration = 0; // consume shield
            audioEngine.playPerfectBeep();
            s.shakeFrames = 12;
            setStatusMessage('🛡️ シールドパリィ！敵を気絶させた！ 🛡️');
            setStatusTimer(100);
            spawnExplosion(enemy.x, enemy.y, '#00e5ff', 30, true);
          } else {
            // Normal tackle: steal the ball and push player back
            b.holder = 'enemy';
            p.dizzyTime = 45; // dizzy for 0.75 seconds
            b.magicalEnergy = 0; // lose magic shot build up
            audioEngine.playTackle();
            s.shakeFrames = 8;
            setStatusMessage('⚠️ タックルを受けた！ボールが奪われた！ ⚠️');
            setStatusTimer(95);
            spawnExplosion(p.x, p.y, activeStage.opponentColor, 20, false);
          }
        }
      }
    }

    // 5. Ball Intercept and Magnets (Suction)
    if (!b.holder) {
      const distMiku = Math.hypot(b.x - p.x, b.y - p.y);
      const suctionRadius = s.mikuMegaKickDuration > 0 ? p.radius + b.radius + 25 : p.radius + b.radius + 5;
      
      if (distMiku < suctionRadius && p.dizzyTime === 0) {
        b.holder = 'player';
        b.magicalEnergy = Math.min(100, b.magicalEnergy + 10);
        audioEngine.playKick();
      }

      const distEnemy = Math.hypot(b.x - enemy.x, b.y - enemy.y);
      if (distEnemy < enemy.radius + b.radius + 4 && enemy.dizzyTime === 0) {
        b.holder = 'enemy';
        b.magicalEnergy = 0;
        audioEngine.playKick();
      }
    }

    // 6. Holding and Shooting ball
    if (b.holder === 'player') {
      // Ball hovers in front of Miku slightly
      b.x = p.x + 16;
      b.y = p.y;
      b.vx = 0;
      b.vy = 0;

      // Space key for Kick
      const isSpace = s.keys['Space'];
      if (isSpace && !s.lastSpacePressed) {
        b.holder = null;
        s.totalShots++;

        // Get Web Audio rhythmic synchronization
        const timing = audioEngine.getBeatTimingStatus();
        const perfectKick = timing.isPerfectWindow;

        let kickVelocity = 10;
        let isSupercharged = false;

        if (perfectKick) {
          s.perfectKicks++;
          kickVelocity = 23; // super high velocity
          isSupercharged = true;
          s.magicalShots++;
          audioEngine.playPerfectBeep();
          s.shakeFrames = 15;
          
          setStatusMessage('⭐ RHYTHM PERFECT KICK! ⭐');
          setStatusTimer(120);
          spawnExplosion(p.x + 20, p.y, '#e040fb', 35, true);
        } else if (s.isSabit) {
          // Bullet Sabit shoot!
          kickVelocity = 18;
          isSupercharged = true;
          s.magicalShots++;
          audioEngine.playMagicalKick();
          s.shakeFrames = 12;
          
          setStatusMessage('🔥 サビ・マジカルキック！ 🔥');
          setStatusTimer(100);
          spawnExplosion(p.x + 20, p.y, '#ff007f', 25, true);
        } else {
          // Regular normal kick
          kickVelocity = s.mikuMegaKickDuration > 0 ? 14 : 10.5;
          audioEngine.playKick();
        }

        // Aim slightly towards enemy goal center if in range, or straight horizontal with randomized dispersion
        b.vx = kickVelocity;
        const targetGoalY = CANVAS_HEIGHT / 2;
        const distToGoal = CANVAS_WIDTH - p.x;
        b.vy = ((targetGoalY - p.y) / distToGoal) * kickVelocity * 0.4 + (Math.random() - 0.5) * 3;

        // Custom particles trailing ball on kick
        for (let i = 0; i < 15; i++) {
          s.particles.push({
            x: p.x + 10,
            y: p.y,
            vx: (Math.random() - 0.1) * 6 + b.vx * 0.2,
            vy: (Math.random() - 0.5) * 8,
            color: isSupercharged ? '#ff007f' : '#39c5bb',
            size: 2.5 + Math.random() * 3,
            life: 20 + Math.random() * 15,
            maxLife: 35,
            glow: isSupercharged,
          });
        }
      }
      s.lastSpacePressed = isSpace;
    } else if (b.holder === 'enemy') {
      b.x = enemy.x - 16;
      b.y = enemy.y;
      b.vx = 0;
      b.vy = 0;

      // Enemy moves and fires automatically towards player goal (at x=0)
      if (enemy.x < 350) {
        b.holder = null;
        b.vx = -6.5 - activeStage.id * 1.0; // scales up with stage
        b.vy = (Math.random() - 0.5) * 6;
        audioEngine.playKick();
      }
    } else {
      // Loose ball sliding with friction
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.985; // friction drag
      b.vy *= 0.985;

      // Add energy particles trail
      if (Math.hypot(b.vx, b.vy) > 4 && s.gameTimer % 2 === 0) {
        const hasGlow = Math.abs(b.vx) > 13;
        s.ball.trail.push({ x: b.x, y: b.y, alpha: 1.0, isMagical: hasGlow });
      }
    }

    // Decay ball trail
    s.ball.trail.forEach((t) => {
      t.alpha -= 0.05;
    });
    s.ball.trail = s.ball.trail.filter((t) => t.alpha > 0);

    // 7. Bounds Reflections & Goalposts Collisions
    const radius = b.radius;

    // Pitch Walls Collisions (Top and bottom bounce)
    if (b.y < radius) {
      b.y = radius;
      b.vy = -b.vy * 0.8;
      audioEngine.playKick();
    }
    if (b.y > CANVAS_HEIGHT - radius) {
      b.y = CANVAS_HEIGHT - radius;
      b.vy = -b.vy * 0.8;
      audioEngine.playKick();
    }

    // Goalmouth check coordinates (Miku defender goal at x=0, Opponent at x=800)
    // Goal range Y coords are: GOAL_TOP (170) to GOAL_BOTTOM (330)
    const isGoalY = b.y >= GOAL_TOP && b.y <= GOAL_BOTTOM;

    // Left Endline logic
    if (b.x < 0) {
      if (isGoalY) {
        // ENEMY GOAL!!!
        audioEngine.playWhistle();
        s.scoreEnemy++;
        s.goalsScored++;
        setScoreEnemy(s.scoreEnemy);
        s.shakeFrames = 25;
        setStatusMessage('❌ ゴールを許してしまった！ ❌');
        setStatusTimer(160);
        audioEngine.playTackle();
        spawnExplosion(30, b.y, activeStage.opponentColor, 40, true);
        resetPositionsAfterGoal();
      } else {
        // Goal Line Bounce/Deflection
        b.x = radius;
        b.vx = -b.vx * 0.7;
      }
    }

    // Right Endline logic
    if (b.x > CANVAS_WIDTH) {
      if (isGoalY) {
        // PLAYER GOAL!!!
        audioEngine.playGoal();
        s.scorePlayer++;
        s.goalsScored++;
        setScorePlayer(s.scorePlayer);
        s.shakeFrames = 35;
        setStatusMessage('✨ マジカル・ゴール！！！ ✨');
        setStatusTimer(180);
        spawnExplosion(770, b.y, '#39c5bb', 50, true);
        spawnExplosion(770, b.y, '#e040fb', 35, true);

        // Win criteria fulfilled? Check stage stats
        if (s.scorePlayer >= activeStage.targetScore) {
          // Immediately exit loop and show victory!
          setTimeout(() => {
            handleMatchOver(false); 
          }, 1500);
        } else {
          resetPositionsAfterGoal();
        }
      } else {
        b.x = CANVAS_WIDTH - radius;
        b.vx = -b.vx * 0.7;
      }
    }

    // Goal Post Bounces physical representation (y=170 and y=330 at x=0/800)
    const handlePostCollision = (postX: number, postY: number) => {
      const dist = Math.hypot(b.x - postX, b.y - postY);
      if (dist < b.radius + 6) {
        // Reflection vector bounce
        const dx = b.x - postX;
        const dy = b.y - postY;
        const angle = Math.atan2(dy, dx);
        const speed = Math.hypot(b.vx, b.vy) * 0.85 + 2; // maintain energy
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        audioEngine.playKick();
        spawnExplosion(postX, postY, '#ffffff', 8, false);
      }
    };

    // Corner goalposts collision checks
    handlePostCollision(0, GOAL_TOP);
    handlePostCollision(0, GOAL_BOTTOM);
    handlePostCollision(CANVAS_WIDTH, GOAL_TOP);
    handlePostCollision(CANVAS_WIDTH, GOAL_BOTTOM);

    // 8. Power-ups Spawn & Handlers
    s.powerupSpawnTimer--;
    if (s.powerupSpawnTimer <= 0) {
      s.powerupSpawnTimer = 420; // try to spawn every 7 seconds
      
      if (s.powerUps.length < 2) {
        const typeIndex = Math.floor(Math.random() * 4);
        const types: Array<'L_BOOST' | 'SHIELD' | 'MEGA_KICK' | 'STAMINA'> = [
          'L_BOOST',
          'SHIELD',
          'MEGA_KICK',
          'STAMINA',
        ];
        
        s.powerUps.push({
          x: 100 + Math.random() * 600,
          y: 60 + Math.random() * 380,
          type: types[typeIndex],
          radius: 15,
          active: true,
          spawnTimer: 450, // auto remove in 7.5 seconds
        });
      }
    }

    // Collision check power-ups against player Miku
    s.powerUps.forEach((pup) => {
      if (pup.active) {
        pup.spawnTimer--;
        if (pup.spawnTimer <= 0) {
          pup.active = false;
        }

        const dist = Math.hypot(p.x - pup.x, p.y - pup.y);
        if (dist < p.radius + pup.radius) {
          pup.active = false;
          audioEngine.playPowerup();

          // Apply boosts
          if (pup.type === 'L_BOOST') {
            s.mikuSpeedBoostDuration = 360; // 6 seconds 40% speed up
            setPowerUpMessage('⚡ ネギ・スピードアップ！ ⚡');
            setPowerUpTimer(120);
          } else if (pup.type === 'SHIELD') {
            s.mikuShieldDuration = 480; // 8 seconds of parry shield
            setPowerUpMessage('🛡️ サイバーシールド展開！ 🛡️');
            setPowerUpTimer(120);
          } else if (pup.type === 'MEGA_KICK') {
            s.mikuMegaKickDuration = 400; // Power magnet kick
            setPowerUpMessage('🔮 メガマグネット＆超弾発射！ 🔮');
            setPowerUpTimer(120);
          } else if (pup.type === 'STAMINA') {
            p.stamina = p.maxStamina;
            setPowerUpMessage('🥤 メガスタミナ・フル充電！ 🥤');
            setPowerUpTimer(120);
          }
        }
      }
    });

    s.powerUps = s.powerUps.filter((pup) => pup.active);

    // 9. Particle Animations decay
    s.particles.forEach((part) => {
      part.x += part.vx;
      part.y += part.vy;
      part.life--;
    });
    s.particles = s.particles.filter((part) => part.life > 0);
  };

  const resetPositionsAfterGoal = () => {
    const s = stateRef.current;
    
    // Smooth reset to center-field lines
    s.player.x = 220;
    s.player.y = CANVAS_HEIGHT / 2;
    s.player.stamina = 100;
    s.player.dizzyTime = 0;

    s.enemy.x = 580;
    s.enemy.y = CANVAS_HEIGHT / 2;
    s.enemy.dizzyTime = 0;

    s.ball.x = CANVAS_WIDTH / 2;
    s.ball.y = CANVAS_HEIGHT / 2;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.ball.holder = null;
    s.ball.magicalEnergy = 0;
    s.ball.trail = [];
  };

  const handleMatchOver = (timedOut: boolean) => {
    const s = stateRef.current;
    const playerWins = s.scorePlayer > s.scoreEnemy;
    
    // Collect statistical figures
    const finalStats: GameStats = {
      scorePlayer: s.scorePlayer,
      scoreEnemy: s.scoreEnemy,
      matchTimer: 0,
      isSabitTime: false,
      sabitGauge: 0,
      totalShots: s.totalShots,
      magicalShots: s.magicalShots,
      perfectKicks: s.perfectKicks,
      goalsScored: s.goalsScored,
    };

    onGameFinished(finalStats, playerWins);
  };

  // Particle explosion spawn logic
  const spawnExplosion = (x: number, y: number, color: string, count: number, forceGlow: boolean) => {
    const s = stateRef.current;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 5;
      s.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 2.0 + Math.random() * 4,
        life: 30 + Math.random() * 20,
        maxLife: 50,
        glow: forceGlow,
      });
    }
  };

  // Rendering graphics calculations
  const renderDraw = (ctx: CanvasRenderingContext2D) => {
    const s = stateRef.current;

    // Apply Screen Shake if frames > 0
    ctx.save();
    if (s.shakeFrames > 0 && settings.screenShake) {
      const shakeAmt = 6;
      const shakeX = (Math.random() - 0.5) * shakeAmt;
      const shakeY = (Math.random() - 0.5) * shakeAmt;
      ctx.translate(shakeX, shakeY);
      s.shakeFrames--;
    }

    // 1. Clears Background with custom styling gradient
    // If Sabit is dynamic, color matches futuristic neon magenta transition!
    if (s.isSabit) {
      // pulsating deep indigo/magenta grid
      const pulseColor = Math.floor(s.gameTimer / 8) % 2 === 0 ? '#1b0e35' : '#221128';
      ctx.fillStyle = pulseColor;
    } else {
      ctx.fillStyle = '#0f172a'; // Elegant Dark Slate
    }
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Cyber Pitch Gridlines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)'; // Sky cyan grid lines
    ctx.lineWidth = 1;
    const gridSize = 40;
    
    for (let x = 0; x < CANVAS_WIDTH; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    
    for (let y = 0; y < CANVAS_HEIGHT; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Neon fluorescent outlines boundaries
    ctx.strokeStyle = s.isSabit ? 'rgba(244, 63, 94, 0.5)' : 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, CANVAS_WIDTH - 8, CANVAS_HEIGHT - 8);

    // Center circular lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 70, 0, Math.PI * 2);
    ctx.stroke();

    // Center Divider Column
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH / 2, 4);
    ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 4);
    ctx.stroke();

    // Left Penalty Box
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.strokeRect(4, CANVAS_HEIGHT / 2 - 120, 100, 240);

    // Right Penalty Box
    ctx.strokeRect(CANVAS_WIDTH - 104, CANVAS_HEIGHT / 2 - 120, 100, 240);

    // Dynamic Equalizer light bands reacting on borders based on BGM
    const columns = 20;
    ctx.fillStyle = s.isSabit ? 'rgba(244, 63, 94, 0.13)' : 'rgba(56, 189, 248, 0.08)';
    
    for (let i = 0; i < columns; i++) {
      const beatStateHeight = 15 + Math.sin(s.gameTimer * 0.1 + i) * 12 + (beatVisualPulse ? 15 : 0);
      // Top row bars
      ctx.fillRect(i * (CANVAS_WIDTH / columns) + 5, 4, (CANVAS_WIDTH / columns) - 10, beatStateHeight);
      // Bottom row bars
      ctx.fillRect(i * (CANVAS_WIDTH / columns) + 5, CANVAS_HEIGHT - beatStateHeight - 4, (CANVAS_WIDTH / columns) - 10, beatStateHeight);
    }

    // 2. Draw Vector Goal Nets (Glowing transparent panels)
    // Left Blue Neon Goal
    ctx.fillStyle = 'rgba(0, 229, 255, 0.08)';
    ctx.fillRect(0, GOAL_TOP, 16, GOAL_BOTTOM - GOAL_TOP);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, GOAL_TOP, 16, GOAL_BOTTOM - GOAL_TOP);

    // Right Red Neon Goal
    ctx.fillStyle = 'rgba(255, 23, 68, 0.08)';
    ctx.fillRect(CANVAS_WIDTH - 16, GOAL_TOP, 16, GOAL_BOTTOM - GOAL_TOP);
    ctx.strokeStyle = '#ff1744';
    ctx.strokeRect(CANVAS_WIDTH - 16, GOAL_TOP, 16, GOAL_BOTTOM - GOAL_TOP);

    // 3. Draw Active Power-ups
    s.powerUps.forEach((pup) => {
      ctx.save();
      
      // Floating wave animation
      const hoverAmp = 4 * Math.sin(s.gameTimer * 0.1 + pup.x);
      const drawY = pup.y + hoverAmp;

      // Glow backdrop
      const glowGrad = ctx.createRadialGradient(pup.x, drawY, 2, pup.x, drawY, pup.radius + 8);
      let colorColor = '#ffff00';
      let symbol = '🥤';

      if (pup.type === 'L_BOOST') {
        colorColor = '#39c5bb';
        symbol = '🌱'; // leek
      } else if (pup.type === 'SHIELD') {
        colorColor = '#00e5ff';
        symbol = '🛡️';
      } else if (pup.type === 'MEGA_KICK') {
        colorColor = '#d500f9';
        symbol = '🔮';
      }

      glowGrad.addColorStop(0, colorColor);
      glowGrad.addColorStop(1, 'rgba(15,23,42,0.0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(pup.x, drawY, pup.radius + 12, 0, Math.PI * 2);
      ctx.fill();

      // Core icon representation
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, pup.x, drawY);

      // Spinning futuristic outer rings
      ctx.strokeStyle = colorColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pup.x, drawY, pup.radius + 4, s.gameTimer * 0.04, s.gameTimer * 0.04 + Math.PI * 1.5);
      ctx.stroke();

      ctx.restore();
    });

    // 4. Draw Ball Trailing/Plasma trace
    s.ball.trail.forEach((t) => {
      ctx.fillStyle = t.isMagical ? `rgba(244, 63, 94, ${t.alpha * 0.45})` : `rgba(56, 189, 248, ${t.alpha * 0.3})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, s.ball.radius * (1 + (1 - t.alpha)), 0, Math.PI * 2);
      ctx.fill();
    });

    // 5. Draw Soccer Ball Energy Orb
    ctx.save();
    
    // Rotating shadow details
    const angleRotation = s.gameTimer * 0.08;
    const ballGlowColor = Math.abs(s.ball.vx) > 13 ? '#ff00ff' : '#ffffff';
    
    if (Math.abs(s.ball.vx) > 11) {
      // Super energetic glow ring
      const bRadGrad = ctx.createRadialGradient(s.ball.x, s.ball.y, 1, s.ball.x, s.ball.y, s.ball.radius + 10);
      bRadGrad.addColorStop(0, '#ff00ff');
      bRadGrad.addColorStop(0.5, 'rgba(230,64,251,0.5)');
      bRadGrad.addColorStop(1, 'rgba(15,23,42,0.0)');
      ctx.fillStyle = bRadGrad;
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, s.ball.radius + 12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = ballGlowColor;
    ctx.beginPath();
    ctx.arc(s.ball.x, s.ball.y, s.ball.radius, 0, Math.PI * 2);
    ctx.fill();

    // Classic pentagon design indicators
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = angleRotation + (i * Math.PI * 2) / 5;
      ctx.moveTo(s.ball.x, s.ball.y);
      ctx.lineTo(s.ball.x + Math.cos(a) * s.ball.radius, s.ball.y + Math.sin(a) * s.ball.radius);
    }
    ctx.stroke();
    ctx.restore();

    // 6. Draw Player (Hatsune Miku!)
    const p = s.player;
    ctx.save();

    // Handle screen dizzy parry rotations
    if (p.dizzyTime > 0) {
      ctx.translate(p.x, p.y);
      ctx.rotate(0.12 * Math.sin(s.gameTimer * 0.4));
      ctx.translate(-p.x, -p.y);
    }

    // A. Draw Stamina & Buff circular gauges around her base
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2);
    ctx.stroke();

    // Active stamina percentage
    ctx.strokeStyle = p.stamina < 30 ? '#ef5350' : '#4ade80';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 6, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 100) * Math.PI * 2);
    ctx.stroke();

    // B. Draw Shield Ring if active
    if (s.mikuShieldDuration > 0) {
      ctx.strokeStyle = '#00e5ff';
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 11, s.gameTimer * 0.05, s.gameTimer * 0.05 + Math.PI * 1.5);
      ctx.stroke();
      ctx.shadowBlur = 0; // reset
    }

    // C. Draw Speed boost aura
    if (s.mikuSpeedBoostDuration > 0) {
      ctx.fillStyle = 'rgba(57, 197, 187, 0.15)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // D. Rhythm Pulses concentrics (Synchronizer helper overlay)
    if (settings.showRhythmOverlay) {
      const timing = audioEngine.getBeatTimingStatus();
      // beatProgress maps from 0.0 down to body radius representing ring expanding/contracting
      const ringScale = p.radius + 40 * (1.0 - timing.beatProgress);
      ctx.strokeStyle = timing.isPerfectWindow ? '#e040fb' : 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = timing.isPerfectWindow ? 3 : 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(p.radius + 2, ringScale), 0, Math.PI * 2);
      ctx.stroke();

      // Sparkles overlay if Perfect window
      if (timing.isPerfectWindow && s.gameTimer % 4 === 0) {
        s.particles.push({
          x: p.x + (Math.random() - 0.5) * 35,
          y: p.y + (Math.random() - 0.5) * 35,
          vx: 0,
          vy: -0.5,
          color: '#e040fb',
          size: 2,
          life: 15,
          maxLife: 15,
          glow: true,
        });
      }
    }

    // E. Draw Miku's Cute Stylized Character Graphic (Cyber Anime Style Vector)
    // Dynamic Twintails waves based on physical orientation/timers
    const hairPulse = Math.sin(s.gameTimer * 0.1) * 3;
    const bodyRotAngle = Math.atan2(s.ball.y - p.y, s.ball.x - p.x); // face the ball slightly

    ctx.translate(p.x, p.y);
    // Draw flowing long twintails (L & R protruding side-nodes)
    ctx.fillStyle = '#00a399'; // darker cyan base
    
    // Left twintail
    ctx.beginPath();
    ctx.ellipse(-14, -8 + hairPulse, 7, 24, -Math.PI / 6 + 0.1 * Math.sin(s.gameTimer * 0.08), 0, Math.PI * 2);
    ctx.fill();

    // Right twintail
    ctx.beginPath();
    ctx.ellipse(14, -8 + hairPulse, 7, 24, Math.PI / 6 - 0.1 * Math.sin(s.gameTimer * 0.08), 0, Math.PI * 2);
    ctx.fill();

    // Hair Ribbons (Pink glowing bows)
    ctx.fillStyle = '#ff007f'; // bright magenta ribbons
    ctx.fillRect(-17, -12 + hairPulse, 6, 6);
    ctx.fillRect(11, -12 + hairPulse, 6, 6);

    // Cute face/head core
    ctx.fillStyle = '#fce7f35a'; // translucent skin layer over metallic teal cyber bodysuit
    const gradientMikuBody = ctx.createLinearGradient(-15, -15, 15, 15);
    gradientMikuBody.addColorStop(0, '#39c5bb'); // Miku Signature Teal Cyan
    gradientMikuBody.addColorStop(1, '#0e2f2c');
    ctx.fillStyle = gradientMikuBody;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();

    // Stylized glowing teal digital eyes
    ctx.fillStyle = '#00f2fe';
    ctx.shadowBlur = 4;
    ctx.shadowColor = '#00f2fe';
    ctx.beginPath();
    ctx.arc(-5, -3, 3, 0, Math.PI * 2);
    ctx.arc(5, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0; // reset

    // Highlight hair bangs
    ctx.fillStyle = '#4effef';
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.quadraticCurveTo(0, -6, 10, -10);
    ctx.quadraticCurveTo(0, -15, -10, -10);
    ctx.fill();

    // Tiny leek held if has Speed Boost!
    if (s.mikuSpeedBoostDuration > 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(12, 5);
      ctx.lineTo(24, -10);
      ctx.stroke();
      ctx.fillRect(20, -14, 5, 5); // Leek tip
    }

    ctx.restore();

    // 7. Draw Enemy Player
    const enemy = s.enemy;
    ctx.save();

    // Spin or tilt if dizzy
    if (enemy.dizzyTime > 0) {
      ctx.translate(enemy.x, enemy.y);
      ctx.rotate(s.gameTimer * 0.15);
      ctx.translate(-enemy.x, -enemy.y);
    }

    // Outer shield / parried animation tracker if stun
    if (enemy.state === 'DIZZY') {
      ctx.strokeStyle = '#ef5350';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, enemy.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Body Gradient (Cyber Arsenal Red / Claret and Cyber purple depending on active)
    const eGrad = ctx.createLinearGradient(enemy.x - 15, enemy.y - 15, enemy.x + 15, enemy.y + 15);
    eGrad.addColorStop(0, enemy.color);
    eGrad.addColorStop(1, '#3b0712'); // Dark claret blood depth
    ctx.fillStyle = eGrad;

    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
    ctx.fill();

    // Secondary trim decoration line
    ctx.strokeStyle = activeStage.opponentAccent;
    ctx.lineWidth = 3;
    ctx.strokeRect(enemy.x - 8, enemy.y - 8, 16, 16);

    // Text Label above Enemy showing current active AI state
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    let shortState = '⚡ ATTACK';
    if (enemy.state === 'DIZZY') shortState = '💫 DIZZY!';
    else if (enemy.state === 'INTERCEPT') shortState = '🛡️ GUARD';
    else if (enemy.state === 'RETREAT') shortState = '⚽ COUNTER';
    
    ctx.fillText(shortState, enemy.x, enemy.y - enemy.radius - 8);

    ctx.restore();

    // 8. Draw Active Particles
    s.particles.forEach((part) => {
      ctx.save();
      if (part.glow) {
        ctx.shadowColor = part.color;
        ctx.shadowBlur = 6;
      }
      ctx.fillStyle = part.color;
      // opacity decays with life ratio
      ctx.globalAlpha = part.life / part.maxLife;
      ctx.beginPath();
      ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.restore(); // restore translated shaking states
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-4xl p-1 mx-auto select-none">
      
      {/* Dynamic Header & Rhythm Pulse Hub */}
      <div className="flex items-center justify-between w-full px-6 py-3 ml-2 border border-cyan-500/20 bg-slate-900/90 rounded-2xl backdrop-blur-md">
        
        {/* Score and Stages metadata */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-mono font-medium tracking-wide text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 rounded-full">
              {activeStage.name}
            </span>
            <span className="text-pink-400 text-xs font-bold font-sans">
              BPM: {activeStage.bpm}
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-4">
            <span className="text-2xl font-black font-sans text-stone-200">
              ミクFC
            </span>
            <span className="text-4xl font-extrabold font-mono tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400">
              {scorePlayer} - {scoreEnemy}
            </span>
            <span className="text-xl font-bold font-sans text-stone-400">
              {activeStage.opponent.split(' ')[0]}
            </span>
          </div>
        </div>

        {/* Dynamic Countdown Dial */}
        <div className="flex flex-col items-center">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400/80">REMAINING</span>
          <span className={`text-4xl font-extrabold font-mono leading-none mt-1 ${matchTimer < 10 ? 'text-red-500 animate-pulse' : 'text-stone-100'}`}>
            {matchTimer}s
          </span>
        </div>

        {/* Interactive sound toggler & settings menu */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => updateSettings({ showRhythmOverlay: !settings.showRhythmOverlay })}
            className={`p-2 rounded-xl border transition-all ${settings.showRhythmOverlay ? 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-stone-300'}`}
            title="リズムサークル表示切替"
          >
            <Disc className="h-5 w-5" />
          </button>
          
          <button
            onClick={() => updateSettings({ synthesisEnabled: !settings.synthesisEnabled })}
            className={`p-2 rounded-xl border transition-all ${settings.synthesisEnabled ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-stone-300'}`}
            title="音源有効切り替え"
          >
            {settings.synthesisEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>

          <button
            onClick={onExitGame}
            className="px-4 py-2 text-sm font-bold tracking-wide rounded-xl bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 transition-all font-sans"
          >
            リタイア
          </button>
        </div>
      </div>

      {/* Synchronized rhythm feedback & SABIT warning bar */}
      <div className="w-full mt-3 flex flex-col justify-center items-center">
        {/* SABIT LED Progress track */}
        <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800 flex">
          <div 
            className="h-full transition-all duration-100 ease-out"
            style={{
              width: `${sabitProgress * 100}%`,
              background: isSabit 
                ? 'linear-gradient(to right, #ec4899, #f43f5e)' 
                : 'linear-gradient(to right, #0ea5e9, #6366f1)'
            }}
          />
        </div>
        
        {/* Active song status message */}
        <div className="mt-2.5 h-6 flex items-center justify-center">
          <p className={`text-sm font-bold font-sans tracking-wide transition-all ${isSabit ? 'text-pink-400 text-base scale-105 animate-pulse' : 'text-cyan-400'}`}>
            🎶 BGM: {activeStage.bgmName} 
            {isSabit ? ' ⚡【 サビ：必殺マジカル・キック威力激増中！ 】⚡' : ' （Aメロ・Bメロ）'}
          </p>
        </div>
      </div>

      {/* Main Canvas Stadium */}
      <div className="relative mt-2.5 border-4 border-slate-800 rounded-3xl overflow-hidden shadow-2xl shadow-indigo-950/50 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block max-w-full h-auto cursor-crosshair"
        />

        {/* Overlay system messages: GOAL or Powerups */}
        {statusTimer > 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/20 pointer-events-none">
            <h1 className="text-4xl md:text-5xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-pink-400 to-cyan-300 font-sans tracking-tight animate-bounce drop-shadow-[0_5px_15px_rgba(244,63,94,0.7)] px-4">
              {statusMessage}
            </h1>
          </div>
        )}

        {/* Temporary active Power-up banners */}
        {powerUpTimer > 0 && powerUpMessage && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-indigo-950/90 border border-cyan-400/60 px-4 py-2 rounded-full font-bold font-sans text-cyan-300 tracking-wide shadow-lg text-sm pointer-events-none animate-bounce">
            <Zap className="h-4 w-4 text-yellow-300 animate-pulse" />
            {powerUpMessage}
          </div>
        )}

        {/* DIZZY Alert overlay */}
        {stateRef.current.player.dizzyTime > 0 && (
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-red-950/90 border border-red-500/60 px-4 py-1.5 rounded-full font-bold text-red-300 tracking-wide text-xs pointer-events-none animate-pulse">
            <CircleAlert className="h-4 w-4" />
            気絶中（スライド・タックルで反撃しよう！）
          </div>
        )}
      </div>

      {/* Footer controls instruction bento bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full mt-4 font-mono">
        <div className="flex gap-3 bg-slate-900/60 border border-slate-800 p-3 rounded-2xl">
          <div className="flex items-center justify-center p-2 rounded-xl bg-cyan-950/50 border border-cyan-500/30">
            <span className="text-base text-cyan-400">⌨️</span>
          </div>
          <div className="flex flex-col text-xs text-stone-300">
            <span className="font-bold text-stone-200">矢印キー ／ WASD</span>
            <span className="mt-1 font-sans">ピッチ内を移動します。</span>
          </div>
        </div>

        <div className="flex gap-3 bg-slate-900/60 border border-slate-800 p-3 rounded-2xl">
          <div className="flex items-center justify-center p-2 rounded-xl bg-fuchsia-950/50 border border-fuchsia-500/30">
            <span className="text-base text-fuchsia-400">⚡</span>
          </div>
          <div className="flex flex-col text-xs text-stone-300">
            <span className="font-bold text-stone-200">スペースキー</span>
            <span className="mt-1 font-sans">
              ボールをシュート！サビや、サークルが縮む瞬間に蹴ると高速弾！
            </span>
          </div>
        </div>

        <div className="flex gap-3 bg-slate-900/60 border border-slate-800 p-3 rounded-2xl">
          <div className="flex items-center justify-center p-2 rounded-xl bg-emerald-950/50 border border-emerald-500/30">
            <span className="text-base text-emerald-400">💥</span>
          </div>
          <div className="flex flex-col text-xs text-stone-300">
            <span className="font-bold text-stone-200">Shiftキー ／ Zキー</span>
            <span className="mt-1 font-sans">
              スタミナ消費で sprint ダッシュ ＆ 敵の近くでスライドタックル！
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
