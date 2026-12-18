import type { TaikoSongId } from '../types/game';

export interface TaikoSongMeta {
  id: TaikoSongId;
  title: string;
  subtitle: string;
  emoji: string;
  difficultyLabel: string;
  stars: number;
  bpm: number;
  durationSec: number;
  scrollWindowMs: number; // how many ms of track are visible to the right of the hit circle
  rootHz: number;
}

export interface TaikoNote {
  id: number;
  timeMs: number;
  endTimeMs?: number; // only for golden drumroll ('roll')
  kind: 'don' | 'ka' | 'roll';
}

export const TAIKO_SONGS: Record<TaikoSongId, TaikoSongMeta> = {
  matsuri: {
    id: 'matsuri',
    title: '祭典狂想曲',
    subtitle: '輕快日本花火祭典，新手最易上手！',
    emoji: '🏮',
    difficultyLabel: '普通',
    stars: 3,
    bpm: 116,
    durationSec: 60,
    scrollWindowMs: 2150,
    rootHz: 293.66, // D4 (Japanese Yo pentatonic: D E G A B)
  },
  guren: {
    id: 'guren',
    title: '紅蓮派對祭',
    subtitle: '熱血動漫祭典節拍＋雙連打高潮！',
    emoji: '🔥',
    difficultyLabel: '中級',
    stars: 5,
    bpm: 128,
    durationSec: 60,
    scrollWindowMs: 1850,
    rootHz: 329.63, // E4
  },
  oni: {
    id: 'oni',
    title: '鬼神太鼓大暴走',
    subtitle: '超高速紅藍交錯＋終極瘋狂連打！',
    emoji: '⚡',
    difficultyLabel: '達人',
    stars: 8,
    bpm: 142,
    durationSec: 60,
    scrollWindowMs: 1580,
    rootHz: 349.23, // F4
  },
};

/**
 * Generates a deterministic 60-second Taiko note chart locked to exact song BPM.
 * Identical on TV and every player's phone so zero-lag local hit judgment stays synced!
 */
export function generateTaikoChart(songId: TaikoSongId): TaikoNote[] {
  const song = TAIKO_SONGS[songId];
  const beatMs = 60000 / song.bpm;
  const notes: TaikoNote[] = [];
  let nextId = 1;

  // Start notes at beat 4 (~2s lead-in so players see the first notes glide in cleanly)
  const totalBeats = Math.floor((song.durationSec * 1000 - 2200) / beatMs);

  // Measure patterns per 4-beat bar (each entry = [offsetInBeats, kind])
  const easyBars: [number, 'don' | 'ka'][][] = [
    [[0, 'don'], [1, 'don'], [2, 'ka'], [3, 'don']],
    [[0, 'don'], [1.5, 'ka'], [2, 'don'], [3, 'ka']],
    [[0, 'don'], [1, 'ka'], [2, 'don'], [2.5, 'don'], [3, 'ka']],
    [[0, 'ka'], [1, 'ka'], [2, 'don'], [3, 'don']],
  ];

  const medBars: [number, 'don' | 'ka'][][] = [
    [[0, 'don'], [0.5, 'don'], [1, 'ka'], [2, 'don'], [2.5, 'ka'], [3, 'don']],
    [[0, 'don'], [1, 'ka'], [1.5, 'ka'], [2, 'don'], [3, 'don'], [3.5, 'ka']],
    [[0, 'ka'], [0.5, 'don'], [1, 'don'], [2, 'ka'], [2.5, 'don'], [3, 'ka']],
    [[0, 'don'], [0.5, 'ka'], [1, 'don'], [1.5, 'ka'], [2, 'don'], [3, 'don']],
  ];

  const hardBars: [number, 'don' | 'ka'][][] = [
    [[0, 'don'], [0.5, 'don'], [1, 'ka'], [1.5, 'don'], [2, 'ka'], [2.5, 'ka'], [3, 'don'], [3.5, 'ka']],
    [[0, 'don'], [0.5, 'ka'], [1, 'don'], [1.5, 'don'], [2, 'ka'], [2.5, 'don'], [3, 'ka'], [3.5, 'don']],
    [[0, 'ka'], [0.5, 'ka'], [1, 'don'], [1.5, 'don'], [2, 'don'], [2.5, 'ka'], [3, 'don']],
    [[0, 'don'], [0.5, 'don'], [1, 'don'], [1.5, 'ka'], [2, 'don'], [2.5, 'ka'], [3, 'ka'], [3.5, 'don']],
  ];

  const barSet = songId === 'matsuri' ? easyBars : songId === 'guren' ? medBars : hardBars;
  const totalBars = Math.floor((totalBeats - 4) / 4);

  for (let bar = 0; bar < totalBars; bar++) {
    const barStartBeat = 4 + bar * 4;
    const barStartMs = Math.round(barStartBeat * beatMs);

    // Mid-song & Finale Golden Drumroll Fever!
    const isMidRoll = bar === Math.floor(totalBars * 0.5);
    const isFinalRoll = bar === totalBars - 1;
    if (isMidRoll || isFinalRoll) {
      notes.push({
        id: nextId++,
        timeMs: barStartMs,
        endTimeMs: Math.round((barStartBeat + 3.2) * beatMs),
        kind: 'roll',
      });
      continue;
    }

    // Brief breather every 8 bars (half bar rest -> catchy fill)
    if (bar > 0 && bar % 8 === 7) {
      notes.push({ id: nextId++, timeMs: Math.round((barStartBeat + 0) * beatMs), kind: 'don' });
      notes.push({ id: nextId++, timeMs: Math.round((barStartBeat + 1) * beatMs), kind: 'ka' });
      notes.push({ id: nextId++, timeMs: Math.round((barStartBeat + 2) * beatMs), kind: 'don' });
      notes.push({ id: nextId++, timeMs: Math.round((barStartBeat + 2.5) * beatMs), kind: 'don' });
      notes.push({ id: nextId++, timeMs: Math.round((barStartBeat + 3) * beatMs), kind: 'ka' });
      continue;
    }

    const pattern = barSet[bar % barSet.length];
    for (const [offset, kind] of pattern) {
      const t = Math.round((barStartBeat + offset) * beatMs);
      if (t <= (song.durationSec - 1.2) * 1000) {
        notes.push({ id: nextId++, timeMs: t, kind });
      }
    }
  }

  return notes;
}

/* ==================== WEB AUDIO TAIKO SYNTH ENGINE ==================== */

let sharedTaikoCtx: AudioContext | null = null;
function getTaikoAudioCtx(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!sharedTaikoCtx) sharedTaikoCtx = new AudioCtx();
    if (sharedTaikoCtx.state === 'suspended') {
      void sharedTaikoCtx.resume();
    }
    return sharedTaikoCtx;
  } catch {
    return null;
  }
}

export function unlockTaikoAudio(): boolean {
  const ctx = getTaikoAudioCtx();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  return true;
}

function scheduleDon(ctx: AudioContext, atTime: number, volume = 0.52) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(175, atTime);
  osc.frequency.exponentialRampToValueAtTime(60, atTime + 0.14);

  gain.gain.setValueAtTime(volume, atTime);
  gain.gain.exponentialRampToValueAtTime(0.001, atTime + 0.24);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(atTime);
  osc.stop(atTime + 0.25);

  // Subtle wooden skin punch
  const click = ctx.createOscillator();
  const cGain = ctx.createGain();
  click.type = 'triangle';
  click.frequency.setValueAtTime(340, atTime);
  click.frequency.exponentialRampToValueAtTime(110, atTime + 0.04);
  cGain.gain.setValueAtTime(volume * 0.4, atTime);
  cGain.gain.exponentialRampToValueAtTime(0.001, atTime + 0.05);
  click.connect(cGain);
  cGain.connect(ctx.destination);
  click.start(atTime);
  click.stop(atTime + 0.06);
}

function scheduleKa(ctx: AudioContext, atTime: number, volume = 0.42) {
  // Crisp high wooden rim click
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  osc1.type = 'triangle';
  osc2.type = 'square';
  osc1.frequency.setValueAtTime(1040, atTime);
  osc1.frequency.exponentialRampToValueAtTime(620, atTime + 0.05);
  osc2.frequency.setValueAtTime(1680, atTime);
  osc2.frequency.exponentialRampToValueAtTime(980, atTime + 0.04);

  gain.gain.setValueAtTime(volume, atTime);
  gain.gain.exponentialRampToValueAtTime(0.001, atTime + 0.085);

  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(ctx.destination);
  osc1.start(atTime);
  osc2.start(atTime);
  osc1.stop(atTime + 0.09);
  osc2.stop(atTime + 0.09);
}

function scheduleShamisenNote(ctx: AudioContext, atTime: number, freq: number, dur = 0.22, vol = 0.16) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, atTime);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2600, atTime);
  filter.frequency.exponentialRampToValueAtTime(650, atTime + dur);

  gain.gain.setValueAtTime(0.001, atTime);
  gain.gain.linearRampToValueAtTime(vol, atTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, atTime + dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(atTime);
  osc.stop(atTime + dur + 0.02);
}

export function playLocalTaikoHit(kind: 'don' | 'ka' | 'roll') {
  const ctx = getTaikoAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (kind === 'don') {
    scheduleDon(ctx, now, 0.56);
  } else if (kind === 'ka') {
    scheduleKa(ctx, now, 0.48);
  } else {
    scheduleDon(ctx, now, 0.44);
    scheduleKa(ctx, now + 0.03, 0.34);
  }
}

// Japanese Yo / Matsuri Pentatonic semitone ratios: root, +2, +5, +7, +9, +12, +14, +17
const YO_SCALE_SEMITONES = [0, 2, 5, 7, 9, 12, 14, 17];
function scaleFreq(rootHz: number, degree: number): number {
  const semi = YO_SCALE_SEMITONES[((degree % YO_SCALE_SEMITONES.length) + YO_SCALE_SEMITONES.length) % YO_SCALE_SEMITONES.length];
  return rootHz * Math.pow(2, semi / 12);
}

const MELODIES: Record<TaikoSongId, number[]> = {
  // 16 eighth-note festive loop (2 bars)
  matsuri: [0, 2, 3, 5, 3, 2, 0, -1, 2, 3, 5, 6, 5, 3, 2, 0],
  guren: [0, 0, 3, 4, 5, 4, 3, 2, 3, 5, 6, 7, 6, 5, 3, 2],
  oni: [5, 3, 5, 6, 7, 6, 5, 3, 4, 3, 2, 3, 5, 6, 7, 5],
};

/**
 * Lookahead Web Audio festival backing track player for TV speakers.
 * Automatically stays synced to exact songStartedAt timestamp!
 */
export class TaikoBackingTrack {
  private timerId: number | null = null;
  private scheduledUpToStep = -1;
  private song: TaikoSongMeta;
  private startedAtMs: number;

  constructor(songId: TaikoSongId, startedAtMs: number) {
    this.song = TAIKO_SONGS[songId];
    this.startedAtMs = startedAtMs;
  }

  public start() {
    this.stop();
    const ctx = getTaikoAudioCtx();
    if (!ctx) return;

    const eighthMs = 60000 / this.song.bpm / 2;
    const melody = MELODIES[this.song.id];
    const totalSteps = Math.floor((this.song.durationSec * 1000) / eighthMs);

    const scheduleTick = () => {
      const nowMs = Date.now();
      const elapsedMs = nowMs - this.startedAtMs;
      if (elapsedMs > this.song.durationSec * 1000 + 500) {
        this.stop();
        return;
      }

      const lookaheadMs = 260;
      const curStep = Math.max(0, Math.floor(elapsedMs / eighthMs));
      const maxStep = Math.min(totalSteps, Math.floor((elapsedMs + lookaheadMs) / eighthMs));

      if (this.scheduledUpToStep < curStep - 1) {
        this.scheduledUpToStep = curStep - 1;
      }

      for (let step = this.scheduledUpToStep + 1; step <= maxStep; step++) {
        const stepMs = step * eighthMs;
        const deltaSec = (stepMs - elapsedMs) / 1000;
        if (deltaSec < -0.04) continue;
        const audioAt = ctx.currentTime + Math.max(0.005, deltaSec);

        // Background Taiko pulse (soft so player drums pop!)
        if (step % 4 === 0) {
          scheduleDon(ctx, audioAt, 0.24);
        } else if (step % 4 === 2) {
          scheduleKa(ctx, audioAt, 0.14);
        }

        // Catchy Shamisen / Matsuri melody after 4-beat intro
        if (step >= 8) {
          const deg = melody[step % melody.length];
          if (deg >= 0) {
            const octaveShift = Math.floor(step / 32) % 2 === 1 ? 1.5 : 1;
            const freq = scaleFreq(this.song.rootHz, deg) * (octaveShift === 1.5 && step % 2 === 0 ? 1 : 1);
            scheduleShamisenNote(ctx, audioAt, freq, eighthMs / 1000 * 1.15, 0.13);
          }
        }
      }
      this.scheduledUpToStep = maxStep;
    };

    scheduleTick();
    this.timerId = window.setInterval(scheduleTick, 80);
  }

  public stop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
