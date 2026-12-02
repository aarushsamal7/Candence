import { AmbientSoundDef, MusicTrack } from '../types';

interface ActiveAmbientNode {
  gain: GainNode;
  stopFn: () => void;
}

class CadenceAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientMaster: GainNode | null = null;
  private musicMaster: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private activeAmbients = new Map<string, ActiveAmbientNode>();
  private noiseBuffers = new Map<string, AudioBuffer>();

  // Music playback state
  private musicInterval: number | null = null;
  private currentTrack: MusicTrack | null = null;
  private musicPlaying = false;
  private musicElapsedSec = 0;
  private musicStepIdx = 0;
  private musicVolume = 0.55;
  private ambientVolume = 0.65;
  private onTrackEndCallback: (() => void) | null = null;
  private onProgressCallback: ((sec: number) => void) | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.ambientMaster = this.ctx.createGain();
      this.musicMaster = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;

      this.ambientMaster.gain.value = this.ambientVolume;
      this.musicMaster.gain.value = this.musicVolume;

      this.ambientMaster.connect(this.analyser);
      this.musicMaster.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(kind: 'white' | 'pink' | 'brown' | 'blue' | 'violet'): AudioBuffer {
    const ctx = this.ensureContext();
    const cached = this.noiseBuffers.get(kind);
    if (cached) return cached;

    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'white') {
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    } else if (kind === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else if (kind === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * w) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else if (kind === 'blue') {
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (w - prev) * 0.45;
        prev = w;
      }
    } else {
      let p1 = 0, p2 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        const d1 = w - p1;
        p1 = w;
        data[i] = (d1 - p2) * 0.3;
        p2 = d1;
      }
    }

    this.noiseBuffers.set(kind, buffer);
    return buffer;
  }

  public setAmbientMasterVolume(vol01: number): void {
    this.ambientVolume = Math.max(0, Math.min(1, vol01));
    if (this.ambientMaster && this.ctx) {
      this.ambientMaster.gain.setTargetAtTime(this.ambientVolume, this.ctx.currentTime, 0.08);
    }
  }

  public setMusicMasterVolume(vol01: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol01));
    if (this.musicMaster && this.ctx) {
      this.musicMaster.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.08);
    }
  }

  public syncAmbientMix(levels: Record<string, number>, soundDefs: AmbientSoundDef[]): void {
    const activeIds = Object.entries(levels)
      .filter(([, v]) => v > 0)
      .map(([k]) => k);

    // Stop sounds no longer active
    for (const [id, node] of this.activeAmbients.entries()) {
      if (!activeIds.includes(id)) {
        this.stopAmbientSound(id);
      } else {
        const target = (levels[id] ?? 0) / 100;
        if (this.ctx) {
          node.gain.gain.setTargetAtTime(target * 0.55, this.ctx.currentTime, 0.12);
        }
      }
    }

    // Start newly active sounds
    for (const id of activeIds) {
      if (!this.activeAmbients.has(id)) {
        const def = soundDefs.find((s) => s.id === id);
        if (def) {
          this.startAmbientSound(def, (levels[id] ?? 50) / 100);
        }
      }
    }
  }

  private startAmbientSound(def: AmbientSoundDef, level01: number): void {
    const ctx = this.ensureContext();
    if (!this.ambientMaster) return;

    const channelGain = ctx.createGain();
    channelGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    channelGain.gain.linearRampToValueAtTime(level01 * 0.55, ctx.currentTime + 0.6);
    channelGain.connect(this.ambientMaster);

    const stopCallbacks: Array<() => void> = [];
    const mode = def.synthMode;

    if (mode.startsWith('noise-') || mode.startsWith('rain-') || mode.startsWith('env-') || mode === 'nature-wind' || mode === 'nature-river' || mode === 'nature-ocean' || mode === 'nature-forest') {
      const noiseKind =
        mode === 'noise-white'
          ? 'white'
          : mode === 'noise-blue'
            ? 'blue'
            : mode === 'noise-violet'
              ? 'violet'
              : mode === 'noise-brown' || mode === 'rain-heavy' || mode === 'rain-thunder' || mode === 'env-train' || mode === 'env-cabin' || mode === 'nature-ocean'
                ? 'brown'
                : 'pink';

      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(noiseKind);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      if (mode === 'noise-white') {
        filter.type = 'lowpass';
        filter.frequency.value = 12000;
      } else if (mode === 'noise-green') {
        filter.type = 'bandpass';
        filter.frequency.value = 500;
        filter.Q.value = 0.9;
      } else if (mode === 'noise-grey') {
        filter.type = 'peaking';
        filter.frequency.value = 1200;
        filter.gain.value = -4;
      } else if (mode.startsWith('rain-')) {
        filter.type = 'bandpass';
        filter.frequency.value = mode === 'rain-heavy' ? 950 : mode === 'rain-window' ? 1400 : 1800;
        filter.Q.value = 0.55;
      } else if (mode === 'nature-ocean') {
        filter.type = 'lowpass';
        filter.frequency.value = 480;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.12;
        lfoGain.gain.value = 280;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        stopCallbacks.push(() => lfo.stop());
      } else if (mode === 'nature-wind' || mode === 'nature-forest') {
        filter.type = 'bandpass';
        filter.frequency.value = 420;
        filter.Q.value = 1.4;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.18;
        lfoGain.gain.value = 180;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        stopCallbacks.push(() => lfo.stop());
      } else if (mode === 'env-library' || mode === 'env-cafe' || mode === 'env-city') {
        filter.type = 'lowpass';
        filter.frequency.value = mode === 'env-library' ? 620 : 900;
      } else if (mode === 'env-fireplace') {
        filter.type = 'lowpass';
        filter.frequency.value = 520;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 800;
      }

      src.connect(filter);
      filter.connect(channelGain);
      src.start();
      stopCallbacks.push(() => src.stop());

      // Subtle periodic pulses for clock ticking, birds, crickets, or fireplace crackle
      if (mode === 'env-clock') {
        const tickId = window.setInterval(() => {
          if (!this.ctx || !this.activeAmbients.has(def.id)) return;
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'triangle';
          o.frequency.value = 1100;
          g.gain.setValueAtTime(0.18, this.ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.045);
          o.connect(g);
          g.connect(channelGain);
          o.start();
          o.stop(this.ctx.currentTime + 0.05);
        }, 1000);
        stopCallbacks.push(() => window.clearInterval(tickId));
      } else if (mode === 'env-fireplace') {
        const crackleId = window.setInterval(() => {
          if (!this.ctx || !this.activeAmbients.has(def.id) || Math.random() > 0.45) return;
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'square';
          o.frequency.value = 1800 + Math.random() * 2400;
          g.gain.setValueAtTime(0.04, this.ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.025);
          o.connect(g);
          g.connect(channelGain);
          o.start();
          o.stop(this.ctx.currentTime + 0.03);
        }, 280);
        stopCallbacks.push(() => window.clearInterval(crackleId));
      }
    } else if (mode === 'nature-birds' || mode === 'nature-crickets') {
      const chirpId = window.setInterval(() => {
        if (!this.ctx || !this.activeAmbients.has(def.id)) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        if (mode === 'nature-birds') {
          const base = 1900 + Math.random() * 1400;
          osc.frequency.setValueAtTime(base, now);
          osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.09);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.12, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.connect(g);
          g.connect(channelGain);
          osc.start(now);
          osc.stop(now + 0.15);
        } else {
          osc.frequency.setValueAtTime(4200, now);
          g.gain.setValueAtTime(0.05, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.connect(g);
          g.connect(channelGain);
          osc.start(now);
          osc.stop(now + 0.09);
        }
      }, mode === 'nature-birds' ? 1400 : 650);
      stopCallbacks.push(() => window.clearInterval(chirpId));
    } else {
      // Atmospheric / Space / Synth / Underwater harmonic drone
      const freqs = mode === 'atmo-underwater' ? [98, 147] : [110, 164.81, 220];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const fGain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        fGain.gain.value = 0.12 / freqs.length;
        osc.connect(fGain);
        fGain.connect(channelGain);
        osc.start();
        stopCallbacks.push(() => osc.stop());
      });
    }

    this.activeAmbients.set(def.id, {
      gain: channelGain,
      stopFn: () => {
        try {
          channelGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        } catch {
          // ignore
        }
        window.setTimeout(() => {
          stopCallbacks.forEach((fn) => {
            try {
              fn();
            } catch {
              // ignore
            }
          });
          channelGain.disconnect();
        }, 250);
      },
    });
  }

  public stopAmbientSound(id: string): void {
    const node = this.activeAmbients.get(id);
    if (node) {
      node.stopFn();
      this.activeAmbients.delete(id);
    }
  }

  public stopAllAmbient(): void {
    for (const id of Array.from(this.activeAmbients.keys())) {
      this.stopAmbientSound(id);
    }
  }

  // Music Player Engine
  public playMusicTrack(
    track: MusicTrack,
    startAtSec = 0,
    onProgress?: (sec: number) => void,
    onEnded?: () => void
  ): void {
    this.ensureContext();
    this.stopMusicLoopOnly();
    this.currentTrack = track;
    this.musicElapsedSec = startAtSec;
    this.musicPlaying = true;
    this.onProgressCallback = onProgress ?? null;
    this.onTrackEndCallback = onEnded ?? null;

    const beatMs = Math.max(260, Math.round((60 / Math.max(40, track.bpm)) * 1000));
    let subTick = 0;

    this.triggerTrackNote(track, this.musicStepIdx++);
    this.musicInterval = window.setInterval(() => {
      if (!this.musicPlaying || !this.currentTrack) return;
      subTick += beatMs;
      if (subTick >= 1000) {
        this.musicElapsedSec += 1;
        subTick -= 1000;
        this.onProgressCallback?.(this.musicElapsedSec);
        if (this.musicElapsedSec >= this.currentTrack.durationSec) {
          this.onTrackEndCallback?.();
          return;
        }
      }
      this.triggerTrackNote(this.currentTrack, this.musicStepIdx++);
    }, beatMs);
  }

  private triggerTrackNote(track: MusicTrack, step: number): void {
    if (!this.ctx || !this.musicMaster) return;
    const now = this.ctx.currentTime;
    const notes = track.scaleNotes;
    const patternIdx = (step * 3 + (step % 2)) % notes.length;
    const freq = notes[patternIdx] ?? 261.63;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    if (track.synthTimbre === 'piano' || track.synthTimbre === 'acoustic') {
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(500, now + 1.1);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.22, now + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    } else if (track.synthTimbre === 'rhodes' || track.synthTimbre === 'minimal') {
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.2, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    } else {
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.value = 950;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.14, now + 0.25);
      env.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
    }

    osc.frequency.setValueAtTime(freq, now);
    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicMaster);
    osc.start(now);
    osc.stop(now + 2.2);

    // Gentle bass root every 4 steps
    if (step % 4 === 0) {
      const bass = this.ctx.createOscillator();
      const bEnv = this.ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime((notes[0] ?? 220) / 2, now);
      bEnv.gain.setValueAtTime(0.001, now);
      bEnv.gain.linearRampToValueAtTime(0.16, now + 0.06);
      bEnv.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
      bass.connect(bEnv);
      bEnv.connect(this.musicMaster);
      bass.start(now);
      bass.stop(now + 2.1);
    }
  }

  private stopMusicLoopOnly(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  public pauseMusic(): void {
    this.musicPlaying = false;
    this.stopMusicLoopOnly();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.musicElapsedSec = 0;
    this.stopMusicLoopOnly();
  }

  public getFrequencyBars(count = 20): number[] {
    if (!this.analyser || (this.activeAmbients.size === 0 && !this.musicPlaying)) {
      return Array.from({ length: count }, () => 8);
    }
    const buf = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(buf);
    const bars: number[] = [];
    for (let i = 0; i < count; i++) {
      const val = buf[i % buf.length] ?? 0;
      bars.push(Math.max(10, Math.min(100, Math.round((val / 255) * 100))));
    }
    return bars;
  }

  public playNotificationChime(style: 'chime' | 'bell' | 'warm-chord' = 'chime'): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const freqs =
      style === 'bell'
        ? [523.25, 659.25, 783.99]
        : style === 'warm-chord'
          ? [261.63, 329.63, 392.0, 493.88]
          : [587.33, 880.0];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 1.15);
    });
  }
}

export const audioEngine = new CadenceAudioEngine();
