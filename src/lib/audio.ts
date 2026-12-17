import type { SoundCueType } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private voiceEnabled = true;
  private lastSpokenId = '';

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.14, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio gesture restrictions gracefully
    }
  }

  public playCue(cue: SoundCueType): void {
    switch (cue) {
      case 'fanfare':
        this.tone(523.25, 0.14, 'triangle', 0.15, 0);
        this.tone(659.25, 0.14, 'triangle', 0.15, 0.11);
        this.tone(783.99, 0.18, 'triangle', 0.16, 0.22);
        this.tone(1046.5, 0.36, 'triangle', 0.18, 0.34);
        break;
      case 'tick':
        this.tone(880, 0.05, 'sine', 0.08, 0);
        break;
      case 'urgent':
        this.tone(987.77, 0.07, 'square', 0.09, 0);
        this.tone(1318.5, 0.08, 'square', 0.07, 0.07);
        break;
      case 'explosion':
        this.tone(140, 0.45, 'sawtooth', 0.26, 0);
        this.tone(78, 0.6, 'triangle', 0.28, 0.04);
        this.tone(52, 0.7, 'sawtooth', 0.22, 0.1);
        break;
      case 'buzz':
        this.tone(660, 0.09, 'sawtooth', 0.14, 0);
        this.tone(990, 0.18, 'triangle', 0.16, 0.08);
        break;
      case 'card':
        this.tone(420, 0.06, 'triangle', 0.1, 0);
        this.tone(640, 0.08, 'sine', 0.09, 0.04);
        break;
      case 'cheers':
        this.tone(587.33, 0.1, 'sine', 0.14, 0);
        this.tone(880, 0.16, 'sine', 0.14, 0.09);
        this.tone(1174.66, 0.24, 'triangle', 0.14, 0.18);
        break;
      case 'gavel':
        this.tone(240, 0.11, 'square', 0.16, 0);
        this.tone(180, 0.18, 'triangle', 0.18, 0.12);
        break;
      case 'wheel':
        this.tone(720, 0.04, 'triangle', 0.1, 0);
        break;
    }
  }

  public playHeartbeat(intensity = 0.5): void {
    const freq = 95 + intensity * 120;
    this.tone(freq, 0.08, 'sine', 0.14 + intensity * 0.1, 0);
    this.tone(freq * 0.8, 0.1, 'sine', 0.1 + intensity * 0.08, 0.11);
  }

  public speakMc(lineId: string, text: string): void {
    if (this.muted || !this.voiceEnabled || !lineId || lineId === this.lastSpokenId) {
      return;
    }
    this.lastSpokenId = lineId;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    try {
      const synth = window.speechSynthesis;
      synth.cancel();

      const cleanText = text.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim();
      if (!cleanText) return;

      const utter = new SpeechSynthesisUtterance(cleanText);
      const voices = synth.getVoices();
      const hkVoice =
        voices.find((v) => v.lang.toLowerCase().includes('zh-hk')) ||
        voices.find((v) => v.lang.toLowerCase().includes('yue')) ||
        voices.find((v) => v.lang.toLowerCase().includes('zh-tw')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('zh'));

      if (hkVoice) {
        utter.voice = hkVoice;
        utter.lang = hkVoice.lang;
      } else {
        utter.lang = 'zh-HK';
      }
      utter.rate = 1.06;
      utter.pitch = 1.02;
      synth.speak(utter);
    } catch {
      // Speech synthesis may fail in headless/restricted browsers; fail silently
    }
  }
}

export const soundEngine = new SoundEngine();
