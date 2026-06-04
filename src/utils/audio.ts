/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioEngine {
  public ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  // Synthesizer State
  private currentStyle: 'Senbonzakura' | 'PoPiPo' | 'Melt' | 'Gekisho' = 'Senbonzakura';
  private bpm: number = 135;
  private isPlaying: boolean = false;
  private stepTimer: number | null = null;
  private nextNoteTime: number = 0.0;
  private stepIndex: number = 0;
  private isSabit: boolean = false;

  // For visualizer/rhythm sync
  private beatCallback: ((step: number, bpm: number, isSabit: boolean) => void) | null = null;
  private lastStepScheduledTime: number = 0;

  // Melodies defined structurally (MIDI numbers or notes)
  // 1 step = 16th note, 16 steps per loop
  private melodies: Record<string, {
    lead: (number | null)[]; // MIDI note
    bass: (number | null)[];
    sabitLead: (number | null)[];
  }> = {
    Senbonzakura: {
      // Shinto-electro minor vibe (A-minor-ish)
      lead: [
        69, 71, 72, 76, 74, 72, 71, 69,
        64, 69, 72, 69, 71, 74, 71, 72
      ],
      bass: [
        45, 45, 45, 45, 41, 41, 41, 41,
        43, 43, 43, 43, 45, 45, 47, 48
      ],
      sabitLead: [
        76, 76, 79, 77, 76, 74, 72, 74,
        76, 74, 72, 69, 71, 71, 72, 74
      ]
    },
    PoPiPo: {
      // High-energy hyper jumpy veggie juice (F# / B-major bouncy)
      lead: [
        78, 83, 78, 83, 78, 83, 75, 76,
        78, 78, 78, 78, 80, 81, 83, null
      ],
      bass: [
        51, 51, 51, 51, 54, 54, 54, 54,
        47, 47, 47, 47, 51, 51, 54, 54
      ],
      sabitLead: [
        83, 83, 83, 83, 83, 83, 83, 83,
        80, 80, 81, 81, 83, 83, 85, 87
      ]
    },
    Melt: {
      // Sweet lyrical pop (Db-major / Bb-minor clean energy)
      lead: [
        68, 73, 75, 73, 77, 75, 73, 75,
        70, 72, 73, 75, 77, 80, 77, 75
      ],
      bass: [
        46, 46, 46, 46, 49, 49, 49, 49,
        51, 51, 51, 51, 44, 44, 44, 44
      ],
      sabitLead: [
        80, 82, 85, 85, 80, 82, 85, 85,
        82, 80, 78, 78, 80, 82, 85, 87
      ]
    },
    Gekisho: {
      // Ultra speed rapid 16th note machine (G minor intensity)
      lead: [
        74, 75, 74, 72, 70, 72, 74, 70,
        67, 70, 74, 70, 75, 74, 72, 70
      ],
      bass: [
        39, 39, 39, 39, 43, 43, 43, 43,
        46, 46, 46, 46, 38, 38, 38, 38
      ],
      sabitLead: [
        79, 79, 81, 81, 83, 83, 86, 86,
        87, 86, 83, 81, 79, 81, 83, 86
      ]
    }
  };

  constructor() {
    // Avoid starting right away to comply with browser autoplay constraints
  }

  public init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.6, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);
    } catch (e) {
      console.error('Failed to create AudioContext', e);
    }
  }

  public resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setVolumeBgm(val: number) {
    this.resume();
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setValueAtTime(val * 0.5, this.ctx.currentTime);
    }
  }

  public setVolumeSfx(val: number) {
    this.resume();
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(val * 0.8, this.ctx.currentTime);
    }
  }

  // --- Sound Effects Synthesizers ---

  public playKick() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    // Frequency sweep down
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.15);

    // Filter to sweeten
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, now);

    gain.gain.setValueAtTime(1.0, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playMagicalKick() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Laser rising sweeping synth for magic shoot
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(300, now);
    osc1.frequency.exponentialRampToValueAtTime(1200, now + 0.4);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(310, now);
    osc2.frequency.exponentialRampToValueAtTime(1220, now + 0.4);

    gain.gain.setValueAtTime(0.8, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.5);
    osc2.stop(now + 0.5);

    // Add subtle resonance explosion using bandpass white noise
    this.playNoiseSwoosh(0.3, 800, 1500);
  }

  public playTackle() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Short crunchy block sound
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(60, now + 0.1);

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);

    this.playNoiseSwoosh(0.12, 200, 80);
  }

  public playWhistle() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Classic ref whistle: Two high pitch oscillators beat against each other with a rapid LFO
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1200, now);
    // Vibrato effect using oscillator frequency scheduling
    for (let t = 0; t < 0.6; t += 0.05) {
      osc1.frequency.linearRampToValueAtTime(1200 + (t % 0.1 < 0.05 ? 60 : -60), now + t);
    }

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1250, now);
    for (let t = 0; t < 0.6; t += 0.05) {
      osc2.frequency.linearRampToValueAtTime(1250 + (t % 0.1 < 0.05 ? 60 : -60), now + t);
    }

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.61);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.65);
    osc2.stop(now + 0.65);
  }

  public playPerfectBeep() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now); // A5 note
    osc.frequency.setValueAtTime(1320, now + 0.06); // E6 super bright note

    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playGoal() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.5, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + duration);

      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1200, start);

      osc.connect(f);
      f.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(start);
      osc.stop(start + duration);
    };

    // Celebratory arpeggio: C major chord
    const baseFreqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    baseFreqs.forEach((freq, idx) => {
      playTone(freq, now + idx * 0.1, 0.8);
    });

    // Whistle blown right after
    setTimeout(() => this.playWhistle(), 600);
  }

  public playPowerup() {
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    // Rising digital chiptune melody
    const duration = 0.35;
    osc.frequency.setValueAtTime(329.63, now); // E4
    osc.frequency.setValueAtTime(392.00, now + 0.07); // G4
    osc.frequency.setValueAtTime(523.25, now + 0.14); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.21); // E5
    osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.32);

    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  // Helper method to make noise sweeps
  private playNoiseSwoosh(duration: number, startFreq: number, endFreq: number) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Buffer filled with white noise
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(4.0, now);
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noiseNode.start(now);
    noiseNode.stop(now + duration);
  }

  // --- Background Synthesized Music Engine ---

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  public setSabitActive(isSabit: boolean) {
    this.isSabit = isSabit;
  }

  public startMusic(style: 'Senbonzakura' | 'PoPiPo' | 'Melt' | 'Gekisho', bpm: number) {
    this.resume();
    if (this.isPlaying) {
      if (this.currentStyle === style && this.bpm === bpm) {
        return; // already running fine
      }
      this.stopMusic();
    }

    this.currentStyle = style;
    this.bpm = bpm;
    this.isPlaying = true;
    this.stepIndex = 0;

    if (!this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime;
    this.scheduler();
  }

  public stopMusic() {
    this.isPlaying = false;
    if (this.stepTimer) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private scheduler() {
    if (!this.isPlaying || !this.ctx) return;

    // Schedule notes 100ms in advance
    while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
      this.scheduleStep(this.stepIndex, this.nextNoteTime);
      this.advanceStep();
    }

    // Check again in 25ms
    this.stepTimer = window.setTimeout(() => this.scheduler(), 25);
  }

  private advanceStep() {
    if (!this.ctx) return;
    const secondsPerBeat = 60.0 / this.bpm;
    const secondsPerStep = secondsPerBeat / 4.0; // 4 steps per beat (16th notes)
    this.nextNoteTime += secondsPerStep;

    this.stepIndex = (this.stepIndex + 1) % 16;
  }

  private scheduleStep(step: number, time: number) {
    if (!this.ctx || !this.bgmGain) return;

    this.lastStepScheduledTime = time;

    // Trigger visual/rhythm beat alerts back into React App
    if (this.beatCallback) {
      // step 0, 4, 8, 12 are downbeats
      setTimeout(() => {
        if (this.isPlaying && this.beatCallback) {
          this.beatCallback(step, this.bpm, this.isSabit);
        }
      }, Math.max(0, (time - this.ctx.currentTime) * 1000));
    }

    const m = this.melodies[this.currentStyle] || this.melodies.Senbonzakura;
    const pitchList = this.isSabit ? m.sabitLead : m.lead;
    const midiPitch = pitchList[step];
    const bassPitch = m.bass[Math.floor(step / 2) % m.bass.length]; // Bass changes slower

    const secondsPerBeat = 60.0 / this.bpm;
    const secondsPerStep = secondsPerBeat / 4.0;

    // --- Play Melody/Lead Synth ---
    if (midiPitch !== null && midiPitch !== undefined) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      // Miku Chiptune vocal is square/triangle blend
      osc.type = this.isSabit ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(this.midiToFreq(midiPitch), time);

      // Low pass filter to make it sound cute and vocaloid-ish
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.isSabit ? 2000 : 1500, time);

      gain.gain.setValueAtTime(0.0, time);
      gain.gain.linearRampToValueAtTime(this.isSabit ? 0.12 : 0.08, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + secondsPerStep * 0.95);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);

      osc.start(time);
      osc.stop(time + secondsPerStep);
    }

    // --- Play Bass Line ---
    if (bassPitch !== null && bassPitch !== undefined && step % 2 === 0) {
      const oscBass = this.ctx.createOscillator();
      const gainBass = this.ctx.createGain();

      oscBass.type = 'triangle';
      oscBass.frequency.setValueAtTime(this.midiToFreq(bassPitch), time);

      gainBass.gain.setValueAtTime(0.0, time);
      gainBass.gain.linearRampToValueAtTime(this.isSabit ? 0.18 : 0.13, time + 0.01);
      gainBass.gain.exponentialRampToValueAtTime(0.001, time + secondsPerStep * 1.8);

      oscBass.connect(gainBass);
      gainBass.connect(this.bgmGain);

      oscBass.start(time);
      oscBass.stop(time + secondsPerStep * 2);
    }

    // --- Play Rhythm Kick/Hihat clicks ---
    // Downbeats kick (steps 0, 4, 8, 12)
    if (step % 4 === 0) {
      const oscDrum = this.ctx.createOscillator();
      const gainDrum = this.ctx.createGain();

      oscDrum.type = 'sine';
      oscDrum.frequency.setValueAtTime(100, time);
      oscDrum.frequency.exponentialRampToValueAtTime(35, time + 0.1);

      gainDrum.gain.setValueAtTime(this.isSabit ? 0.35 : 0.25, time);
      gainDrum.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      oscDrum.connect(gainDrum);
      gainDrum.connect(this.bgmGain);

      oscDrum.start(time);
      oscDrum.stop(time + 0.15);
    }

    // Snare white noise (steps 4, 12)
    if (step === 4 || step === 12) {
      const snareGain = this.ctx.createGain();
      snareGain.gain.setValueAtTime(this.isSabit ? 0.04 : 0.02, time);
      snareGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

      // Simple white-noise buffer snippet
      const bufferSize = this.ctx.sampleRate * 0.08;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.setValueAtTime(1000, time);

      noise.connect(f);
      f.connect(snareGain);
      snareGain.connect(this.bgmGain);

      noise.start(time);
      noise.stop(time + 0.09);
    }

    // Hi-hat clicks (steps 2, 6, 10, 14, and 1, 3, 5, 7, 9, 11, 13, 15 during Sabit!)
    const activeHihat = this.isSabit ? (step % 2 === 1 || step % 4 === 2) : (step % 4 === 2);
    if (activeHihat) {
      const oscHat = this.ctx.createOscillator();
      const gainHat = this.ctx.createGain();

      oscHat.type = 'square';
      oscHat.frequency.setValueAtTime(10000, time);

      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(8000, time);

      gainHat.gain.setValueAtTime(this.isSabit ? 0.015 : 0.008, time);
      gainHat.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

      oscHat.connect(f);
      f.connect(gainHat);
      gainHat.connect(this.bgmGain);

      oscHat.start(time);
      oscHat.stop(time + 0.04);
    }
  }

  // Track the beat synchronization percentage on active playing
  public getBeatTimingStatus(): { beatProgress: number; isPerfectWindow: boolean } {
    if (!this.ctx || !this.isPlaying) {
      return { beatProgress: 0, isPerfectWindow: false };
    }

    const now = this.ctx.currentTime;
    const secondsPerBeat = 60.0 / this.bpm;
    const secondsPerStep = secondsPerBeat / 4.0;

    // Time since the last note was scheduled
    const elapsed = now - this.lastStepScheduledTime;

    // Since steps are 16ths (4 steps per beat), a beat happens every 4 steps
    // We want the alignment to full beats (e.g., step 0, 4, 8, 12) or any step click for general rhythm rhythm feedback.
    // Let's compute progress relative to a single step (16th note) or beat (1/4 note).
    // In our case, the player kicks on the 1/4 note beat, which is steps % 4 === 0.
    // Beat progress is from 0.0 to 1.0 (current beat cycle)
    const beatDuration = secondsPerBeat;
    // Estimated time of the nearest beat
    const timeInMelodyCycle = (this.stepIndex * secondsPerStep) + elapsed;
    const timeInBeatCycle = timeInMelodyCycle % beatDuration;

    const beatProgress = timeInBeatCycle / beatDuration;

    // Perfect window: close to the beginning or end of the beat cycle
    // (so near 0.0 or 1.0)
    const thresholdSec = 0.09; // 90 milliseconds tolerance
    const distToBeat = Math.min(timeInBeatCycle, beatDuration - timeInBeatCycle);
    const isPerfectWindow = distToBeat <= thresholdSec;

    return {
      beatProgress,
      isPerfectWindow
    };
  }

  public registerBeatCallback(cb: (step: number, bpm: number, isSabit: boolean) => void) {
    this.beatCallback = cb;
  }

  public unregisterBeatCallback() {
    this.beatCallback = null;
  }
}

export const audioEngine = new AudioEngine();
