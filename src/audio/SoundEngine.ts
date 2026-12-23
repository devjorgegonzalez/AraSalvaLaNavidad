export type TrackName = "title" | "level1" | "level2" | "level3" | "boss" | "victory" | "none";

interface NoteSeq {
  bpm: number;
  melody: number[]; // MIDI note numbers, 0 = rest
  bass: number[];
  perc: number[]; // 1 = kick, 2 = snare/charrasca, 3 = hihat/maraca
}

// MIDI to Hz
function midiToHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Festive Venezuelan aguinaldo/gaita & Metal Slug-inspired 16-bit sequences
const TRACKS: Record<Exclude<TrackName, "none">, NoteSeq> = {
  title: {
    bpm: 146,
    // Upbeat aguinaldo/gaita festive melody in C major (syncopated joyful bounce)
    melody: [
      72, 0, 76, 79, 76, 74, 72, 0, 74, 76, 77, 74, 76, 0, 72, 0,
      79, 0, 81, 79, 76, 74, 72, 74, 76, 72, 74, 71, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 55, 48, 53, 0, 55, 48, 50, 0, 55, 50, 48, 52, 55, 0,
      48, 0, 53, 55, 52, 0, 48, 50, 55, 0, 55, 43, 48, 0, 55, 0,
    ],
    perc: [
      1, 3, 2, 3, 1, 3, 2, 3, 1, 3, 2, 3, 1, 2, 2, 3,
      1, 3, 2, 3, 1, 3, 2, 3, 1, 3, 2, 2, 1, 3, 2, 3,
    ],
  },
  level1: {
    bpm: 158,
    // Sunny Caribbean Metal Slug beach action + festive Venezuela cadence
    melody: [
      69, 72, 76, 0, 79, 76, 72, 74, 76, 0, 74, 72, 69, 0, 67, 0,
      69, 72, 76, 79, 81, 0, 79, 76, 74, 76, 72, 74, 69, 0, 76, 0,
    ],
    bass: [
      45, 45, 52, 45, 48, 48, 55, 48, 50, 50, 55, 50, 45, 48, 52, 43,
      45, 45, 52, 45, 53, 53, 55, 55, 50, 52, 48, 50, 45, 0, 52, 0,
    ],
    perc: [
      1, 3, 2, 3, 1, 1, 2, 3, 1, 3, 2, 3, 1, 2, 3, 2,
      1, 3, 2, 3, 1, 1, 2, 3, 1, 3, 2, 3, 1, 2, 2, 3,
    ],
  },
  level2: {
    bpm: 162,
    // Driving Caracas night urban Metal Slug bassline + heroic Christmas lead
    melody: [
      64, 0, 67, 71, 72, 0, 71, 67, 69, 0, 71, 69, 67, 64, 62, 0,
      64, 67, 71, 74, 76, 0, 74, 71, 72, 71, 69, 67, 64, 0, 71, 0,
    ],
    bass: [
      40, 40, 47, 40, 48, 48, 47, 40, 45, 45, 47, 45, 43, 43, 42, 38,
      40, 40, 47, 40, 52, 52, 47, 47, 48, 47, 45, 43, 40, 40, 47, 42,
    ],
    perc: [
      1, 3, 2, 3, 1, 3, 2, 1, 1, 3, 2, 3, 1, 2, 2, 3,
      1, 3, 2, 3, 1, 1, 2, 3, 1, 3, 2, 1, 1, 2, 2, 2,
    ],
  },
  level3: {
    bpm: 170,
    // High-flying Gran Sabana Sleigh shoot-'em-up heroic anthem!
    melody: [
      74, 78, 81, 0, 86, 85, 81, 78, 79, 0, 81, 79, 78, 76, 74, 0,
      74, 78, 81, 86, 88, 0, 86, 83, 81, 79, 78, 76, 74, 0, 81, 0,
    ],
    bass: [
      50, 50, 57, 50, 50, 50, 57, 50, 55, 55, 57, 55, 54, 52, 50, 45,
      50, 50, 57, 50, 52, 52, 55, 55, 57, 55, 54, 52, 50, 50, 57, 57,
    ],
    perc: [
      1, 3, 2, 1, 1, 3, 2, 3, 1, 3, 2, 1, 1, 2, 2, 3,
      1, 3, 2, 1, 1, 3, 2, 3, 1, 3, 2, 2, 1, 2, 2, 2,
    ],
  },
  boss: {
    bpm: 178,
    // Urgent Neo Geo Metal Slug Boss Battle!
    melody: [
      64, 65, 64, 0, 64, 67, 65, 64, 62, 64, 65, 0, 69, 68, 67, 65,
      64, 65, 64, 71, 72, 0, 71, 69, 68, 0, 69, 68, 64, 0, 0, 0,
    ],
    bass: [
      40, 40, 41, 40, 40, 40, 43, 41, 38, 38, 40, 38, 41, 41, 43, 41,
      40, 40, 41, 40, 45, 45, 44, 44, 40, 40, 41, 43, 40, 40, 38, 39,
    ],
    perc: [
      1, 1, 2, 1, 1, 3, 2, 1, 1, 1, 2, 1, 1, 2, 2, 2,
      1, 1, 2, 1, 1, 3, 2, 1, 1, 1, 2, 2, 1, 2, 2, 2,
    ],
  },
  victory: {
    bpm: 150,
    melody: [
      72, 76, 79, 84, 0, 81, 84, 83, 79, 0, 77, 79, 81, 79, 76, 74,
      72, 76, 79, 84, 0, 86, 84, 83, 84, 0, 0, 0, 79, 84, 0, 0,
    ],
    bass: [
      48, 52, 55, 48, 53, 57, 53, 55, 50, 55, 53, 55, 48, 52, 55, 43,
      48, 52, 55, 48, 53, 55, 57, 55, 48, 0, 55, 0, 48, 48, 0, 0,
    ],
    perc: [
      1, 3, 2, 3, 1, 3, 2, 3, 1, 3, 2, 3, 1, 2, 2, 3,
      1, 3, 2, 3, 1, 3, 2, 3, 1, 2, 1, 2, 1, 1, 0, 0,
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private currentTrack: TrackName = "none";
  private timer: number | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.52;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime);
    }
    if (this.muted) {
      window.speechSynthesis?.cancel();
    }
    return this.muted;
  }

  playMusic(track: TrackName): void {
    if (this.currentTrack === track) return;
    this.stopMusic();
    this.currentTrack = track;
    if (track === "none") return;

    const seq = TRACKS[track];
    const stepMs = (60 / seq.bpm / 2) * 1000; // eighth notes
    this.stepIndex = 0;

    this.timer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== "running" || !this.musicGain) return;

      const idx = this.stepIndex % seq.melody.length;
      const now = ctx.currentTime;
      const dur = stepMs / 1000;

      // Lead square wave
      const mNote = seq.melody[idx];
      if (mNote > 0) {
        this.playTone(ctx, this.musicGain, midiToHz(mNote), "square", now, dur * 0.85, 0.22);
      }

      // Bass triangle wave
      const bNote = seq.bass[idx];
      if (bNote > 0) {
        this.playTone(ctx, this.musicGain, midiToHz(bNote), "triangle", now, dur * 0.9, 0.36);
      }

      // Percussion (maraca/charrasca + punchy arcade drums)
      const p = seq.perc[idx];
      if (p === 1) {
        this.playDrumKick(ctx, this.musicGain, now);
      } else if (p === 2) {
        this.playNoise(ctx, this.musicGain, now, 0.06, 1800, 0.16);
      } else if (p === 3) {
        this.playNoise(ctx, this.musicGain, now, 0.03, 5200, 0.08);
      }

      this.stepIndex++;
    }, stepMs);
  }

  stopMusic(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.currentTrack = "none";
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    start: number,
    duration: number,
    vol: number,
    endFreq?: number
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  private playDrumKick(ctx: AudioContext, dest: AudioNode, start: number): void {
    this.playTone(ctx, dest, 150, "sine", start, 0.09, 0.45, 38);
  }

  private playNoise(
    ctx: AudioContext,
    dest: AudioNode,
    start: number,
    duration: number,
    filterHz: number,
    vol: number
  ): void {
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterHz, start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(start);
  }

  // === ARCADE SFX ===
  sfxPistol(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 720, "square", t, 0.07, 0.25, 220);
    this.playNoise(ctx, this.sfxGain, t, 0.04, 2800, 0.14);
  }

  sfxMachineGun(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 540 + Math.random() * 140, "sawtooth", t, 0.055, 0.24, 180);
    this.playNoise(ctx, this.sfxGain, t, 0.04, 3400, 0.16);
  }

  sfxBalloonLaunch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 190, "triangle", t, 0.15, 0.35, 520);
  }

  sfxBalloonSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 320, "sine", t, 0.12, 0.3, 90);
    this.playNoise(ctx, this.sfxGain, t, 0.18, 1600, 0.35);
    this.playNoise(ctx, this.sfxGain, t + 0.04, 0.14, 3800, 0.22);
  }

  sfxGiftFire(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 660, "triangle", t, 0.07, 0.24, 980);
    this.playTone(ctx, this.sfxGain, 340, "square", t, 0.05, 0.16, 180);
  }

  sfxExplosion(big = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    const dur = big ? 0.45 : 0.22;
    this.playTone(ctx, this.sfxGain, big ? 120 : 160, "sawtooth", t, dur, big ? 0.5 : 0.34, 28);
    this.playNoise(ctx, this.sfxGain, t, dur, big ? 500 : 900, big ? 0.55 : 0.36);
  }

  sfxJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 240, "square", t, 0.1, 0.18, 520);
  }

  sfxHit(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 300, "square", t, 0.05, 0.2, 120);
  }

  sfxHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 260, "sawtooth", t, 0.22, 0.38, 70);
    this.playNoise(ctx, this.sfxGain, t, 0.15, 700, 0.25);
  }

  sfxPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    this.playTone(ctx, this.sfxGain, 587, "square", t, 0.07, 0.22);
    this.playTone(ctx, this.sfxGain, 880, "square", t + 0.07, 0.12, 0.24);
  }

  sfxHeal(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [523, 659, 784, 1046].forEach((f, i) => {
      this.playTone(ctx, this.sfxGain!, f, "triangle", t + i * 0.055, 0.09, 0.28);
    });
  }

  sfxElfRescue(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    [659, 784, 987, 1318].forEach((f, i) => {
      this.playTone(ctx, this.sfxGain!, f, "square", t + i * 0.06, 0.1, 0.22);
    });
  }

  sfxWarning(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      this.playTone(ctx, this.sfxGain, 440, "sawtooth", t + i * 0.25, 0.18, 0.3, 660);
    }
  }

  // Metal Slug Arcade Voice Announcer (Web Speech API, graceful fallback)
  announce(phrase: string): void {
    if (this.muted) return;
    try {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(phrase);
      u.lang = "en-US";
      u.rate = 1.15;
      u.pitch = 0.72;
      u.volume = 0.85;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech errors
    }
  }
}

export const soundEngine = new SoundEngine();
