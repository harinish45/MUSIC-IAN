import { midiToFrequency, midiToNoteName } from '@music-ian/core';

export type WaveformType = 'sine' | 'triangle' | 'sawtooth' | 'square';
export type FilterMode = 'lowpass' | 'bandpass' | 'highpass';

export interface SynthParams {
  waveform: WaveformType;
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  filterMode: FilterMode;
  cutoffHz: number;
  resonanceQ: number;
  masterVolume: number;
  detuneCents: number;
}

export const DEFAULT_SYNTH_PARAMS: SynthParams = {
  waveform: 'sawtooth',
  attack: 0.02,
  decay: 0.22,
  sustain: 0.55,
  release: 0.35,
  filterMode: 'lowpass',
  cutoffHz: 3400,
  resonanceQ: 2.2,
  masterVolume: 0.65,
  detuneCents: 6
};

interface ActiveVoice {
  oscPrimary: OscillatorNode;
  oscSub: OscillatorNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  midiNote: number;
}

export interface AudioTelemetry {
  activeNotes: number[];
  lastMidiNote: number | null;
  lastNoteName: string;
  lastFrequencyHz: number;
  lastVelocity: number;
  pulseEnergy: number;
}

class MusicIanSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private params: SynthParams = { ...DEFAULT_SYNTH_PARAMS };
  private voices = new Map<number, ActiveVoice>();
  private frequencyBins = new Uint8Array(128);
  private lastMidiNote: number | null = null;
  private lastVelocity = 90;
  private pulseEnergy = 0;

  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.params.masterVolume * 0.45;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.2;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this.frequencyBins = new Uint8Array(this.analyser.frequencyBinCount);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setParams(next: SynthParams): void {
    this.params = { ...next };
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next.masterVolume * 0.45, this.ctx.currentTime, 0.015);
    }
  }

  public getParams(): SynthParams {
    return this.params;
  }

  public triggerAttack(midiNote: number, velocity = 96): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      return;
    }

    // Stop any prior voice on the same MIDI pitch cleanly
    if (this.voices.has(midiNote)) {
      this.triggerRelease(midiNote);
    }

    const now = ctx.currentTime;
    const freq = midiToFrequency(midiNote);
    const velGain = Math.max(0.15, Math.min(1, velocity / 127));

    const oscPrimary = ctx.createOscillator();
    oscPrimary.type = this.params.waveform;
    oscPrimary.frequency.setValueAtTime(freq, now);

    const oscSub = ctx.createOscillator();
    oscSub.type = this.params.waveform === 'sine' ? 'triangle' : this.params.waveform;
    oscSub.frequency.setValueAtTime(freq, now);
    oscSub.detune.setValueAtTime(this.params.detuneCents, now);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.45;

    const filter = ctx.createBiquadFilter();
    filter.type = this.params.filterMode;
    filter.frequency.setValueAtTime(this.params.cutoffHz, now);
    filter.Q.setValueAtTime(this.params.resonanceQ, now);

    const envGain = ctx.createGain();
    const attack = Math.max(0.005, this.params.attack);
    const decay = Math.max(0.02, this.params.decay);
    const sustainLevel = Math.max(0.05, Math.min(1, this.params.sustain)) * velGain;

    envGain.gain.setValueAtTime(0.0001, now);
    envGain.gain.linearRampToValueAtTime(velGain, now + attack);
    envGain.gain.exponentialRampToValueAtTime(Math.max(0.001, sustainLevel), now + attack + decay);

    oscPrimary.connect(filter);
    oscSub.connect(subGain);
    subGain.connect(filter);
    filter.connect(envGain);
    envGain.connect(this.masterGain);

    oscPrimary.start(now);
    oscSub.start(now);

    this.voices.set(midiNote, {
      oscPrimary,
      oscSub,
      filter,
      gain: envGain,
      midiNote
    });

    this.lastMidiNote = midiNote;
    this.lastVelocity = velocity;
    this.pulseEnergy = Math.min(1, this.pulseEnergy + velGain * 0.75);
  }

  public triggerRelease(midiNote: number): void {
    const voice = this.voices.get(midiNote);
    if (!voice || !this.ctx) {
      return;
    }

    this.voices.delete(midiNote);
    const now = this.ctx.currentTime;
    const release = Math.max(0.02, this.params.release);

    try {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(Math.max(0.001, voice.gain.gain.value), now);
      voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + release);
      voice.oscPrimary.stop(now + release + 0.02);
      voice.oscSub.stop(now + release + 0.02);
    } catch {
      // Voice already stopped
    }
  }

  public playNote(midiNote: number, velocity = 96, durationSec = 0.35): void {
    this.triggerAttack(midiNote, velocity);
    window.setTimeout(() => {
      this.triggerRelease(midiNote);
    }, Math.max(40, durationSec * 1000));
  }

  public playChord(notes: readonly number[], velocity = 88, durationSec = 0.75): void {
    notes.forEach((n, index) => {
      // Subtle 14ms strum feel
      window.setTimeout(() => {
        this.playNote(n, velocity, durationSec);
      }, index * 14);
    });
  }

  public stopAll(): void {
    for (const midiNote of Array.from(this.voices.keys())) {
      this.triggerRelease(midiNote);
    }
  }

  public sampleFrequencyData(): Uint8Array {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(this.frequencyBins);
    } else {
      this.frequencyBins.fill(0);
    }
    this.pulseEnergy = Math.max(0, this.pulseEnergy * 0.92);
    return this.frequencyBins;
  }

  public getTelemetry(): AudioTelemetry {
    const note = this.lastMidiNote;
    return {
      activeNotes: Array.from(this.voices.keys()),
      lastMidiNote: note,
      lastNoteName: note !== null ? midiToNoteName(note) : '--',
      lastFrequencyHz: note !== null ? midiToFrequency(note) : 0,
      lastVelocity: this.lastVelocity,
      pulseEnergy: this.pulseEnergy
    };
  }
}

export const synthEngine = new MusicIanSynthEngine();
