/* =====================================================================
   js/audio.js — Optional Web Audio Midnight Gala Soundscape & Fireworks SFX
   OFF by default. Zero external audio dependencies. Gracefully silent if blocked.
   ===================================================================== */
(function () {
  'use strict';

  class GalaAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.enabled = false;
      this.chordTimer = null;
      this.chimeTimer = null;
      this.chordIndex = 0;
      this.noiseBuffer = null;

      // Dreamy royal gala chord progression (Dmaj9 -> Bm9 -> Gmaj9 -> A13sus4)
      this.chords = [
        [146.83, 220.00, 277.18, 329.63, 369.99],
        [123.47, 185.00, 220.00, 277.18, 293.66],
        [98.00,  146.83, 185.00, 220.00, 246.94],
        [110.00, 164.81, 196.00, 246.94, 293.66]
      ];
      this.celestaNotes = [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66, 1318.51];
    }

    init() {
      if (this.ctx) return true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.0001;
        this.master.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.34;
        this.musicGain.connect(this.master);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.65;
        this.sfxGain.connect(this.master);

        // Pre-bake white noise buffer for firework crackles & booms
        const len = this.ctx.sampleRate * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        return true;
      } catch (e) {
        return false;
      }
    }

    toggle() {
      if (!this.enabled) {
        if (!this.init()) return false;
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        this.enabled = true;
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(0.85, now, 0.25);
        this.startAmbient();
        this.playChime(1.0);
        return true;
      } else {
        this.enabled = false;
        if (this.ctx && this.master) {
          const now = this.ctx.currentTime;
          this.master.gain.cancelScheduledValues(now);
          this.master.gain.setTargetAtTime(0.0001, now, 0.2);
        }
        this.stopAmbient();
        return false;
      }
    }

    startAmbient() {
      this.stopAmbient();
      this.playPadChord();
      this.chordTimer = setInterval(() => {
        if (this.enabled) this.playPadChord();
      }, 6800);

      this.chimeTimer = setInterval(() => {
        if (this.enabled && Math.random() > 0.32) {
          this.playChime(0.45);
        }
      }, 2400);
    }

    stopAmbient() {
      if (this.chordTimer) { clearInterval(this.chordTimer); this.chordTimer = null; }
      if (this.chimeTimer) { clearInterval(this.chimeTimer); this.chimeTimer = null; }
    }

    playPadChord() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const freqs = this.chords[this.chordIndex % this.chords.length];
      this.chordIndex++;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(980, now + 3.2);
      filter.frequency.exponentialRampToValueAtTime(420, now + 7.2);
      filter.connect(this.musicGain);

      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);

        const peak = idx === 0 ? 0.14 : 0.065;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 1.8);
        g.gain.linearRampToValueAtTime(peak * 0.72, now + 4.8);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 7.5);

        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 7.6);
      });
    }

    playChime(vol = 0.6) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const freq = this.celestaNotes[Math.floor(Math.random() * this.celestaNotes.length)];
      const osc = this.ctx.createOscillator();
      const over = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      over.type = 'triangle';
      over.frequency.setValueAtTime(freq * 2, now);

      const overG = this.ctx.createGain();
      overG.gain.value = 0.18;

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.08 * vol, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

      osc.connect(g);
      over.connect(overG);
      overG.connect(g);
      g.connect(this.musicGain);

      osc.start(now);
      over.start(now);
      osc.stop(now + 2.3);
      over.stop(now + 2.3);
    }

    playFireworkLaunch() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(1150 + Math.random() * 350, now + 0.36);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.035, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }

    playFireworkBurst(intensity = 1) {
      if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const clampI = Math.min(1.4, Math.max(0.3, intensity));

      // Low resonant thump
      const boomOsc = this.ctx.createOscillator();
      const boomGain = this.ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(120 + Math.random() * 30, now);
      boomOsc.frequency.exponentialRampToValueAtTime(32, now + 0.48);

      boomGain.gain.setValueAtTime(0.001, now);
      boomGain.gain.linearRampToValueAtTime(0.28 * clampI, now + 0.015);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      boomOsc.connect(boomGain);
      boomGain.connect(this.sfxGain);
      boomOsc.start(now);
      boomOsc.stop(now + 0.58);

      // Filtered noise burst + shimmer crackle
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400 + Math.random() * 900, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.9);
      filter.Q.value = 0.8;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.2 * clampI, now + 0.018);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxGain);
      src.start(now, Math.random() * 0.5, 1.0);

      // Sparkling high crackles
      for (let i = 0; i < 3; i++) {
        const delay = 0.14 + Math.random() * 0.35;
        const cSrc = this.ctx.createBufferSource();
        cSrc.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 3200 + Math.random() * 1800;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, now + delay);
        cg.gain.linearRampToValueAtTime(0.045 * clampI, now + delay + 0.008);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.07);

        cSrc.connect(hp);
        hp.connect(cg);
        cg.connect(this.sfxGain);
        cSrc.start(now + delay, Math.random(), 0.08);
      }
    }

    playLanternRelease() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        g.gain.setValueAtTime(0.0001, now + i * 0.09);
        g.gain.linearRampToValueAtTime(0.06, now + i * 0.09 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 1.4);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 1.5);
      });
    }
  }

  window.GalaAudio = new GalaAudio();
})();
