// Procedural Web Audio API composer for soft felt piano, warm string pad, and gentle transition chimes.
// Zero external audio dependencies — 100% deterministic and export-streamable.

interface MelodyEvent {
  time: number; // seconds within 0..60
  freq: number;
  duration: number;
  gain: number;
}

interface PadChordEvent {
  time: number;
  freqs: number[];
  duration: number;
  gain: number;
}

// Gentle C major / A minor warm nostalgic progression across 60 seconds
// Intro (0-10s): Cmaj9 -> Am9
// Emotional Story (10-30s): Fmaj7 -> G6 -> Em7 -> Am9 -> Dm9 -> G6sus4
// Ending Sequence (30-60s): Fmaj9 -> Cmaj7/E -> Dm9 -> G6 -> Cmaj9 (warm serene resolution)
const PAD_CHORDS: PadChordEvent[] = [
  { time: 0.0, freqs: [130.81, 196.0, 246.94, 293.66], duration: 5.2, gain: 0.14 },   // Cmaj9
  { time: 5.0, freqs: [110.0, 164.81, 246.94, 261.63], duration: 5.2, gain: 0.15 },   // Am9
  { time: 10.0, freqs: [174.61, 220.0, 261.63, 329.63], duration: 5.2, gain: 0.16 },  // Fmaj7
  { time: 15.0, freqs: [196.0, 246.94, 293.66, 329.63], duration: 5.2, gain: 0.16 },  // G6
  { time: 20.0, freqs: [164.81, 246.94, 293.66, 392.0], duration: 5.2, gain: 0.16 },  // Em7
  { time: 25.0, freqs: [110.0, 196.0, 261.63, 329.63], duration: 5.2, gain: 0.17 },   // Am7
  { time: 30.0, freqs: [174.61, 220.0, 293.66, 329.63], duration: 6.2, gain: 0.17 },  // Fmaj9
  { time: 36.0, freqs: [164.81, 196.0, 261.63, 392.0], duration: 6.2, gain: 0.16 },   // Cmaj7/E
  { time: 42.0, freqs: [146.83, 220.0, 261.63, 329.63], duration: 6.2, gain: 0.15 },  // Dm9
  { time: 48.0, freqs: [196.0, 246.94, 293.66, 349.23], duration: 6.2, gain: 0.14 },  // G11
  { time: 54.0, freqs: [130.81, 196.0, 261.63, 329.63], duration: 6.0, gain: 0.13 },  // Cmaj7 final rest
];

const FELT_PIANO_NOTES: MelodyEvent[] = [
  // Intro (0 - 10s): sparse, tender questioning arpeggio
  { time: 0.5, freq: 261.63, duration: 2.6, gain: 0.18 },
  { time: 1.4, freq: 392.0, duration: 2.4, gain: 0.15 },
  { time: 2.4, freq: 493.88, duration: 2.8, gain: 0.17 },
  { time: 3.6, freq: 587.33, duration: 2.4, gain: 0.14 },
  { time: 5.2, freq: 220.0, duration: 2.8, gain: 0.18 },
  { time: 6.2, freq: 329.63, duration: 2.4, gain: 0.15 },
  { time: 7.3, freq: 523.25, duration: 2.6, gain: 0.17 },
  { time: 8.5, freq: 493.88, duration: 2.2, gain: 0.15 },

  // Emotional Story (10 - 30s): gentle breathing lyrical motif
  { time: 10.2, freq: 349.23, duration: 2.4, gain: 0.19 },
  { time: 11.1, freq: 440.0, duration: 2.2, gain: 0.16 },
  { time: 12.1, freq: 523.25, duration: 2.8, gain: 0.19 },
  { time: 13.5, freq: 659.25, duration: 2.6, gain: 0.17 },
  { time: 15.1, freq: 392.0, duration: 2.4, gain: 0.18 },
  { time: 16.0, freq: 587.33, duration: 2.6, gain: 0.17 },
  { time: 17.2, freq: 523.25, duration: 2.2, gain: 0.16 },
  { time: 18.4, freq: 493.88, duration: 2.6, gain: 0.15 },

  { time: 20.1, freq: 329.63, duration: 2.5, gain: 0.18 },
  { time: 21.1, freq: 493.88, duration: 2.2, gain: 0.16 },
  { time: 22.1, freq: 659.25, duration: 2.9, gain: 0.18 },
  { time: 23.6, freq: 587.33, duration: 2.4, gain: 0.16 },
  { time: 25.1, freq: 440.0, duration: 2.5, gain: 0.18 },
  { time: 26.2, freq: 523.25, duration: 2.4, gain: 0.17 },
  { time: 27.4, freq: 659.25, duration: 2.8, gain: 0.19 },
  { time: 28.8, freq: 587.33, duration: 2.2, gain: 0.15 },

  // Ending Sequence (30 - 60s): warm peaceful resolution
  { time: 30.2, freq: 349.23, duration: 2.8, gain: 0.19 },
  { time: 31.3, freq: 523.25, duration: 2.5, gain: 0.17 },
  { time: 32.5, freq: 659.25, duration: 3.0, gain: 0.18 },
  { time: 34.2, freq: 587.33, duration: 2.5, gain: 0.16 },
  { time: 36.2, freq: 329.63, duration: 2.8, gain: 0.18 },
  { time: 37.4, freq: 523.25, duration: 2.6, gain: 0.17 },
  { time: 38.8, freq: 783.99, duration: 3.1, gain: 0.15 },
  { time: 40.4, freq: 659.25, duration: 2.5, gain: 0.15 },

  { time: 42.2, freq: 293.66, duration: 2.8, gain: 0.17 },
  { time: 43.4, freq: 440.0, duration: 2.4, gain: 0.16 },
  { time: 44.7, freq: 523.25, duration: 2.8, gain: 0.17 },
  { time: 46.2, freq: 659.25, duration: 2.6, gain: 0.15 },
  { time: 48.2, freq: 392.0, duration: 2.8, gain: 0.17 },
  { time: 49.5, freq: 493.88, duration: 2.5, gain: 0.15 },
  { time: 51.0, freq: 587.33, duration: 2.8, gain: 0.15 },
  { time: 52.5, freq: 523.25, duration: 2.8, gain: 0.14 },

  { time: 54.2, freq: 261.63, duration: 4.5, gain: 0.17 },
  { time: 55.3, freq: 392.0, duration: 4.0, gain: 0.15 },
  { time: 56.5, freq: 523.25, duration: 3.5, gain: 0.14 },
];

const TRANSITION_CUE_TIMES = [0.25, 10.0, 16.6, 23.3, 30.0, 56.8];

export class MemoryAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;

  private musicVolume = 0.4;
  private sfxVolume = 0.28;
  private muted = false;
  private isPlaying = false;
  private lastScheduledTime = -1;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.25;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 1;

      const musicBus = ctx.createGain();
      musicBus.gain.value = this.musicVolume;

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = this.sfxVolume;

      const reverb = ctx.createConvolver();
      reverb.buffer = this.createWarmReverbImpulse(ctx, 2.8, 2.4);

      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.42;

      const streamDest = ctx.createMediaStreamDestination();

      musicBus.connect(compressor);
      musicBus.connect(reverb);
      sfxBus.connect(compressor);
      sfxBus.connect(reverb);

      reverb.connect(reverbWet);
      reverbWet.connect(compressor);

      compressor.connect(master);
      master.connect(ctx.destination);
      master.connect(streamDest);

      this.masterGain = master;
      this.musicBus = musicBus;
      this.sfxBus = sfxBus;
      this.reverbNode = reverb;
      this.streamDest = streamDest;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createWarmReverbImpulse(
    ctx: AudioContext,
    durationSec: number,
    decay: number,
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = (Math.random() * 2 - 1) * env;
        // Soft low-pass smoothing for warm room acoustics
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp;
      }
    }
    return impulse;
  }

  public setPlaying(playing: boolean, currentTime: number): void {
    this.isPlaying = playing;
    if (playing) {
      this.ensureContext();
      this.lastScheduledTime = currentTime - 0.05;
    }
  }

  public onSeek(time: number): void {
    this.lastScheduledTime = time - 0.04;
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.04);
    }
  }

  public getExportAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest ? this.streamDest.stream : null;
  }

  public update(timelineTime: number): void {
    if (!this.isPlaying || this.muted) return;
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || !this.sfxBus) return;

    // Detect wrap-around or backward jump
    if (timelineTime < this.lastScheduledTime - 0.5) {
      this.lastScheduledTime = timelineTime - 0.05;
    }

    const windowStart = this.lastScheduledTime;
    const windowEnd = timelineTime;
    if (windowEnd <= windowStart) return;

    // Trigger pad chords crossing [windowStart, windowEnd]
    for (const chord of PAD_CHORDS) {
      if (chord.time > windowStart && chord.time <= windowEnd) {
        this.triggerPadChord(chord);
      }
    }

    // Trigger felt piano notes crossing [windowStart, windowEnd]
    for (const note of FELT_PIANO_NOTES) {
      if (note.time > windowStart && note.time <= windowEnd) {
        this.triggerFeltPianoNote(note);
      }
    }

    // Trigger soft breath/chime transition swells
    for (const cueTime of TRANSITION_CUE_TIMES) {
      if (cueTime > windowStart && cueTime <= windowEnd) {
        this.triggerSoftTransitionChime(cueTime > 55 ? 'closing' : 'section');
      }
    }

    this.lastScheduledTime = windowEnd;
  }

  private triggerFeltPianoNote(ev: MelodyEvent): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const oscFund = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    oscFund.type = 'triangle';
    oscFund.frequency.setValueAtTime(ev.freq, now);

    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(ev.freq * 2, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1350, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + ev.duration);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(ev.gain, now + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, now + ev.duration);

    oscFund.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(bus);

    oscFund.start(now);
    oscHarm.start(now);
    oscFund.stop(now + ev.duration + 0.05);
    oscHarm.stop(now + ev.duration + 0.05);
  }

  private triggerPadChord(chord: PadChordEvent): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, now);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(chord.gain / chord.freqs.length, now + 1.35);
    chordGain.gain.setValueAtTime(
      chord.gain / chord.freqs.length,
      now + Math.max(1.4, chord.duration - 1.5),
    );
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + chord.duration);

    filter.connect(chordGain);
    chordGain.connect(bus);

    chord.freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * (1 + (idx % 2 === 0 ? 0.0012 : -0.0012)), now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + chord.duration + 0.05);
    });
  }

  public triggerSoftTransitionChime(kind: 'section' | 'closing' = 'section'): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus || this.muted) return;

    const now = ctx.currentTime;
    const freqs = kind === 'closing' ? [523.25, 659.25] : [587.33, 783.99];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 1.85);
    });
  }

  public dispose(): void {
    if (this.reverbNode) {
      this.reverbNode.disconnect();
      this.reverbNode = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
