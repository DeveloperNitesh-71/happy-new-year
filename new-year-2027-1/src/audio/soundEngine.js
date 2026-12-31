// Pure Web Audio API Celestial Sound Engine
// Never autoplays — only initializes & starts after explicit user interaction.

class LuxurySoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambientGain = null;
    this.ambientNodes = [];
    this.enabled = false;
    this.noiseBuffer = null;
    this.lfo = null;
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;

    // Gentle compressor to keep stacked explosions silky & distortion-free
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.25;

    this.master.connect(compressor);
    compressor.connect(this.ctx.destination);

    // Pre-generate stereo white/pink-ish noise buffer for fireworks & crackle
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2.5;
    this.noiseBuffer = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = this.noiseBuffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.28) * 0.55;
      }
    }

    return this.ctx;
  }

  startAmbient() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientNodes.length > 0) return;

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.0001;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 1.6;

    // Slow breathing filter modulation
    this.lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    this.lfo.frequency.value = 0.075;
    lfoGain.gain.value = 220;
    this.lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    this.lfo.start();

    // Lush celestial Lydian chord (D3, A3, E4, F#4, C#5, G#4)
    const freqs = [146.83, 220.0, 293.66, 329.63, 369.99, 554.37];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 2.5) * 4.5;
      oscGain.gain.value = idx === 0 ? 0.12 : 0.048 / (1 + idx * 0.25);

      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      this.ambientNodes.push({ osc, oscGain });
    });

    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.master);

    const now = ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(0.0001, now);
    this.ambientGain.gain.exponentialRampToValueAtTime(0.28, now + 2.4);
  }

  async toggle() {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.enabled = !this.enabled;
    const now = ctx.currentTime;

    if (this.enabled) {
      this.startAmbient();
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
      this.master.gain.exponentialRampToValueAtTime(0.72, now + 0.8);
      this.playChime(587.33, 0.28);
      setTimeout(() => this.playChime(880, 0.2), 110);
    } else {
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
      this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }

    return this.enabled;
  }

  isEnabled() {
    return this.enabled;
  }

  playChime(freq = 659.25, volume = 0.16) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const hGain = this.ctx.createGain();
    hGain.gain.value = 0.22;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 1.2);
    harmonic.stop(now + 1.2);
  }

  playHover() {
    if (!this.enabled || !this.ctx) return;
    const notes = [587.33, 659.25, 739.99, 880, 1108.73];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    this.playChime(freq, 0.055);
  }

  playFireworkLaunch() {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(920 + Math.random() * 340, now + 0.42);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playFireworkBurst(intensity = 1) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const clamped = Math.min(1.4, Math.max(0.45, intensity));

    // 1. Deep cinematic bass thump
    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(118 + Math.random() * 26, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    boomGain.gain.setValueAtTime(0.0001, now);
    boomGain.gain.exponentialRampToValueAtTime(0.28 * clamped, now + 0.015);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    boom.connect(boomGain);
    boomGain.connect(this.master);
    boom.start(now);
    boom.stop(now + 0.55);

    // 2. Airy burst crackle tail
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 + Math.random() * 900, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 1.05);
    filter.Q.value = 0.7;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.22 * clamped, now + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.master);
    noise.start(now, Math.random() * 0.4, 1.2);

    // 3. Delicate sparkle chime shimmer
    if (Math.random() > 0.35) {
      const shimmerFreqs = [1174.66, 1318.51, 1479.98, 1760, 2217.46];
      const f = shimmerFreqs[Math.floor(Math.random() * shimmerFreqs.length)];
      this.playChime(f, 0.045 * clamped);
    }
  }

  playFinaleSwell() {
    if (!this.enabled || !this.ctx) return;
    const chord = [293.66, 369.99, 440, 554.37, 659.25, 880];
    chord.forEach((freq, i) => {
      setTimeout(() => this.playChime(freq, 0.14), i * 85);
    });
  }

  playConfetti() {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.master);
    src.start(now, 0.2, 0.7);
  }
}

export const soundEngine = new LuxurySoundEngine();
