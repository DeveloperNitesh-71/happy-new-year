/* =====================================================================
   js/fireworks.js — Luxury 2D Canvas Fireworks Engine
   - Interactive click/tap bursts anywhere
   - Grand Midnight Countdown barrage
   - Finale sky-writing fireworks spelling "Happy New Year" & "2027"
   ===================================================================== */
(function () {
  'use strict';

  const PALETTES = {
    gold:     ['#fff8dc', '#f4d58d', '#d4af37', '#fbbf24'],
    ruby:     ['#ffe4e6', '#fb7185', '#f43f5e', '#f4d58d'],
    emerald:  ['#d1fae5', '#34d399', '#10b981', '#fef08a'],
    sapphire: ['#dbeafe', '#60a5fa', '#3b82f6', '#fff6dc'],
    amethyst: ['#f3e8ff', '#c084fc', '#a855f7', '#f4d58d'],
    royal:    ['#fff6dc', '#f4d58d', '#f43f5e', '#60a5fa', '#10b981']
  };
  const PALETTE_KEYS = Object.keys(PALETTES);

  class FireworksEngine {
    constructor(canvasId) {
      this.canvas = document.getElementById(canvasId);
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.isMobile = window.innerWidth < 768;
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.rockets = [];
      this.particles = [];
      this.textParticles = [];
      this.showTimer = null;
      this.showEndAt = 0;
      this.rafId = null;
      this.lastTime = 0;
      this.hasPlayedFinale = false;

      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.start();
    }

    resize() {
      if (!this.canvas) return;
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.isMobile = this.width < 768;
      this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = this.width + 'px';
      this.canvas.style.height = this.height + 'px';
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    pickPalette(name) {
      if (name && PALETTES[name]) return PALETTES[name];
      const key = PALETTE_KEYS[Math.floor(Math.random() * PALETTE_KEYS.length)];
      return PALETTES[key];
    }

    burstAt(x, y, opts = {}) {
      if (!this.canvas) return;
      const palette = this.pickPalette(opts.palette);
      const count = opts.count || (this.isMobile ? 46 : 86);
      const speedScale = opts.speed || (this.isMobile ? 0.85 : 1.05);
      const ring = opts.ring ?? Math.random() > 0.65;

      // Soft central flash ring
      this.particles.push({
        x, y, vx: 0, vy: 0,
        size: 32 * speedScale,
        alpha: 0.72,
        decay: 0.06,
        color: palette[0],
        gravity: 0,
        isFlash: true
      });

      for (let i = 0; i < count; i++) {
        const angle = ring
          ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08
          : Math.random() * Math.PI * 2;
        const speed = (ring
          ? (2.6 + Math.random() * 1.4)
          : (Math.pow(Math.random(), 0.55) * 5.2 + 0.6)) * speedScale;
        const color = palette[Math.floor(Math.random() * palette.length)];

        this.particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: (Math.random() * 2.1 + 1.1) * (this.isMobile ? 0.9 : 1.05),
          alpha: 1,
          decay: 0.011 + Math.random() * 0.012,
          color,
          gravity: 0.045 + Math.random() * 0.025,
          drag: 0.968 + Math.random() * 0.012,
          twinkle: Math.random() > 0.45,
          trail: []
        });
      }

      if (!opts.silent && window.GalaAudio) {
        window.GalaAudio.playFireworkBurst(opts.audioIntensity || 0.85);
      }
    }

    launchRocket(targetX, targetY, opts = {}) {
      if (!this.canvas) return;
      const startX = targetX + (Math.random() - 0.5) * 90;
      const startY = this.height + 16;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const frames = 34 + Math.random() * 14;
      const palette = this.pickPalette(opts.palette);

      this.rockets.push({
        x: startX,
        y: startY,
        vx: dx / frames,
        vy: dy / frames,
        targetY,
        color: palette[0],
        palette: opts.palette,
        onExplode: opts.onExplode || null,
        burstOpts: opts.burstOpts || {},
        trail: [],
        life: 0,
        maxLife: frames
      });

      if (!opts.silent && window.GalaAudio) {
        window.GalaAudio.playFireworkLaunch();
      }
    }

    startGrandShow(durationMs = 11000) {
      if (this.showTimer) clearInterval(this.showTimer);
      this.showEndAt = performance.now() + durationMs;

      // Opening triple volley
      [0.2, 0.5, 0.8].forEach((ratio, idx) => {
        setTimeout(() => {
          this.launchRocket(
            this.width * ratio,
            this.height * (0.2 + Math.random() * 0.16),
            { palette: idx === 1 ? 'gold' : idx === 0 ? 'ruby' : 'sapphire' }
          );
        }, idx * 180);
      });

      this.showTimer = setInterval(() => {
        if (performance.now() >= this.showEndAt) {
          clearInterval(this.showTimer);
          this.showTimer = null;
          return;
        }
        const x = this.width * (0.12 + Math.random() * 0.76);
        const y = this.height * (0.14 + Math.random() * 0.34);
        this.launchRocket(x, y, {
          burstOpts: {
            count: this.isMobile ? 54 : 105,
            speed: this.isMobile ? 0.95 : 1.2,
            audioIntensity: 0.95
          }
        });
      }, this.isMobile ? 520 : 380);
    }

    /**
     * Choreographed fireworks that launch and write "Happy New Year"
     * in shimmering golden, ruby, emerald, and sapphire sparks across the sky.
     */
    launchFinaleMessage() {
      if (!this.canvas) return;
      this.hasPlayedFinale = true;
      this.textParticles = [];

      const fallbackTitle = document.getElementById('finale-fallback-title');
      if (fallbackTitle) {
        fallbackTitle.classList.add('is-dimmed');
        setTimeout(() => fallbackTitle.classList.remove('is-dimmed'), 7200);
      }

      // Compute sky center relative to viewport
      const centerX = this.width * 0.5;
      const centerY = this.height * (this.isMobile ? 0.38 : 0.41);

      // Launch synchronized lead rockets up into the word band
      const launchCount = this.isMobile ? 3 : 5;
      for (let i = 0; i < launchCount; i++) {
        const tx = this.width * (0.18 + (0.64 * i) / (launchCount - 1));
        setTimeout(() => {
          this.launchRocket(tx, centerY + (Math.random() - 0.5) * 35, {
            palette: i % 2 === 0 ? 'gold' : 'royal',
            burstOpts: { count: this.isMobile ? 28 : 48, speed: 0.85, audioIntensity: 0.7 }
          });
        }, i * 110);
      }

      // Sample crisp pixels from an offscreen canvas for "Happy New Year" + "2027"
      const off = document.createElement('canvas');
      const octx = off.getContext('2d');
      const offW = Math.min(1100, Math.max(360, Math.floor(this.width * 0.92)));
      const offH = this.isMobile ? 250 : 280;
      off.width = offW;
      off.height = offH;

      octx.fillStyle = '#ffffff';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';

      const mainFontSize = this.isMobile
        ? Math.min(62, Math.floor(offW * 0.145))
        : Math.min(92, Math.floor(offW * 0.088));
      const subFontSize = this.isMobile
        ? Math.min(34, Math.floor(offW * 0.085))
        : Math.min(48, Math.floor(offW * 0.048));

      octx.font = `700 ${mainFontSize}px "Cinzel", "Cormorant Garamond", Georgia, serif`;
      if (this.isMobile) {
        octx.fillText('Happy', offW / 2, offH * 0.28);
        octx.fillText('New Year', offW / 2, offH * 0.56);
        octx.font = `600 ${subFontSize}px "Cinzel", Georgia, serif`;
        octx.fillText('• 2027 •', offW / 2, offH * 0.82);
      } else {
        octx.fillText('Happy New Year', offW / 2, offH * 0.39);
        octx.font = `600 ${subFontSize}px "Cinzel", Georgia, serif`;
        octx.fillText('✦  2027  ✦', offW / 2, offH * 0.74);
      }

      const img = octx.getImageData(0, 0, offW, offH).data;
      const step = this.isMobile ? 4 : 5;
      const offsetX = centerX - offW / 2;
      const offsetY = centerY - offH / 2;
      const jewelColors = ['#fff8dc', '#f4d58d', '#f5c542', '#fb7185', '#60a5fa', '#34d399'];

      const spawnText = () => {
        if (window.GalaAudio) window.GalaAudio.playFireworkBurst(1.1);
        const startDelayMax = 550;
        for (let y = 0; y < offH; y += step) {
          for (let x = 0; x < offW; x += step) {
            const alpha = img[(y * offW + x) * 4 + 3];
            if (alpha > 135) {
              const targetX = offsetX + x;
              const targetY = offsetY + y;
              const isLowerBand = y > offH * (this.isMobile ? 0.68 : 0.58);
              const color = isLowerBand
                ? jewelColors[Math.floor(Math.random() * 3)]
                : (Math.random() > 0.22 ? jewelColors[Math.floor(Math.random() * 3)] : jewelColors[3 + Math.floor(Math.random() * 3)]);

              this.textParticles.push({
                x: targetX + (Math.random() - 0.5) * 46,
                y: targetY + (Math.random() - 0.5) * 46,
                tx: targetX,
                ty: targetY,
                vx: 0,
                vy: 0,
                size: this.isMobile ? 1.85 : 2.25,
                color,
                age: -Math.random() * (startDelayMax / 16.6),
                holdFrames: 260 + Math.random() * 90,
                driftVx: (Math.random() - 0.5) * 0.45,
                driftVy: 0.25 + Math.random() * 0.75,
                alpha: 0,
                twinklePhase: Math.random() * Math.PI * 2
              });
            }
          }
        }

        // Flanking celebratory jewel bursts
        setTimeout(() => {
          this.burstAt(this.width * 0.14, centerY - 60, { palette: 'ruby', count: this.isMobile ? 35 : 64 });
          this.burstAt(this.width * 0.86, centerY - 60, { palette: 'sapphire', count: this.isMobile ? 35 : 64 });
        }, 420);
        setTimeout(() => {
          this.burstAt(this.width * 0.24, centerY + 90, { palette: 'emerald', count: this.isMobile ? 32 : 56 });
          this.burstAt(this.width * 0.76, centerY + 90, { palette: 'amethyst', count: this.isMobile ? 32 : 56 });
        }, 1250);
      };

      setTimeout(spawnText, 620);
    }

    start() {
      this.lastTime = performance.now();
      const tick = (now) => {
        this.rafId = requestAnimationFrame(tick);
        const dt = Math.min((now - this.lastTime) / 16.666, 2.2);
        this.lastTime = now;
        this.render(dt);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    render(dt) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      if (this.rockets.length === 0 && this.particles.length === 0 && this.textParticles.length === 0) {
        return;
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Update & draw rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.life += dt;

        // Draw rocket tail
        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let j = 1; j < r.trail.length; j++) {
            ctx.lineTo(r.trail[j].x, r.trail[j].y);
          }
          ctx.strokeStyle = 'rgba(255, 232, 168, 0.75)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Rocket head glow
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = r.color;
        ctx.fill();

        if (r.life >= r.maxLife || r.y <= r.targetY) {
          this.burstAt(r.x, r.y, { palette: r.palette, ...r.burstOpts });
          if (typeof r.onExplode === 'function') r.onExplode(r.x, r.y);
          this.rockets.splice(i, 1);
        }
      }

      // Update & draw burst particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        if (p.isFlash) {
          p.alpha -= p.decay * dt;
          p.size += 3.2 * dt;
          if (p.alpha <= 0) {
            this.particles.splice(i, 1);
            continue;
          }
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          grad.addColorStop(0, `rgba(255, 250, 224, ${p.alpha})`);
          grad.addColorStop(1, 'rgba(244, 213, 141, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 5) p.trail.shift();

        p.vx *= Math.pow(p.drag, dt);
        p.vy = p.vy * Math.pow(p.drag, dt) + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= p.decay * dt;

        if (p.alpha <= 0.01) {
          this.particles.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle ? (0.65 + Math.random() * 0.45) : 1;
        const a = Math.max(0, Math.min(1, p.alpha * flicker));

        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let j = 1; j < p.trail.length; j++) {
            ctx.lineTo(p.trail[j].x, p.trail[j].y);
          }
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = a * 0.45;
          ctx.lineWidth = p.size * 0.85;
          ctx.stroke();
        }

        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw "Happy New Year" sky-writing firework particles
      for (let i = this.textParticles.length - 1; i >= 0; i--) {
        const tp = this.textParticles[i];
        tp.age += dt;
        if (tp.age < 0) continue;

        if (tp.age < tp.holdFrames) {
          // Ease into crisp glowing letter position
          tp.x += (tp.tx - tp.x) * 0.14 * dt;
          tp.y += (tp.ty - tp.y) * 0.14 * dt;
          tp.alpha = Math.min(1, tp.alpha + 0.08 * dt);
        } else {
          // Drift gracefully down as fading golden embers
          tp.x += tp.driftVx * dt;
          tp.y += tp.driftVy * dt;
          tp.driftVy += 0.012 * dt;
          tp.alpha -= 0.011 * dt;
        }

        if (tp.alpha <= 0.01) {
          this.textParticles.splice(i, 1);
          continue;
        }

        tp.twinklePhase += 0.18 * dt;
        const sparkle = 0.72 + Math.sin(tp.twinklePhase) * 0.28;
        ctx.globalAlpha = Math.min(1, tp.alpha * sparkle);
        ctx.fillStyle = tp.color;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, tp.size * (0.9 + sparkle * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  window.FireworksEngine = new FireworksEngine('fireworks-canvas');
})();
