import React, { useEffect, useRef } from 'react';
import { onCelebration, emitCelebration, PALETTES } from '../utils/celebrationBus.js';
import { soundEngine } from '../audio/soundEngine.js';

const CONFETTI_COLORS = [
  '#f5d796',
  '#fff0c4',
  '#d4af37',
  '#ec4899',
  '#a855f7',
  '#22d3ee',
  '#3b82f6',
  '#f8fafc',
];

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export default function FireworksOverlay({ reducedMotion = false, isLowPower = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = isLowPower ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const rockets = [];
    const particles = [];
    const confetti = [];
    const shockwaves = [];
    const trail = [];
    let burstsTotal = 0;
    let rafId = null;
    let autoShowTimer = null;
    let autoShowActive = false;
    let lastEmitTime = 0;
    let wakeRef = () => {};

    const scale = isLowPower ? 0.42 : reducedMotion ? 0.35 : 1;

    const spawnConfetti = (count = 80, originX = width * 0.5, originY = height * 0.18) => {
      const n = Math.floor(count * scale);
      for (let i = 0; i < n; i++) {
        const spread = (Math.random() - 0.5) * width * 0.9;
        confetti.push({
          x: originX + spread * (Math.random() * 0.7),
          y: originY - Math.random() * 90,
          vx: (Math.random() - 0.5) * 7.5,
          vy: -Math.random() * 6.5 - 1.5,
          sizeW: 5 + Math.random() * 8,
          sizeH: 2.5 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          flip: Math.random() * Math.PI * 2,
          vFlip: 0.08 + Math.random() * 0.16,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          life: 1,
          decay: 0.0022 + Math.random() * 0.0025,
          wobble: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.04 + Math.random() * 0.06,
        });
      }
      soundEngine.playConfetti();
      wakeRef();
    };

    const explodeAt = (x, y, paletteKey = 'royal', style = 'chrysanthemum', power = 1) => {
      const palette = PALETTES[paletteKey] || PALETTES.royal;
      const baseColor = palette[Math.floor(Math.random() * palette.length)];
      const secondaryColor = palette[Math.floor(Math.random() * palette.length)];

      burstsTotal += 1;
      soundEngine.playFireworkBurst(power);

      // Emit flash + subtle shake to 3D scene
      emitCelebration('burstImpact', {
        nx: (x / width) * 2 - 1,
        ny: -((y / height) * 2 - 1),
        color: baseColor,
        power,
      });

      // Expanding shockwave halo
      shockwaves.push({
        x,
        y,
        r: 4,
        maxR: (style === 'willow' ? 145 : 115) * power,
        alpha: 0.65,
        color: baseColor,
      });

      const baseCount =
        style === 'willow' ? 105 :
        style === 'ring' ? 74 :
        style === 'double' ? 130 :
        style === 'prism' ? 112 :
        92;
      const count = Math.floor(baseCount * scale * power);

      for (let i = 0; i < count; i++) {
        let angle;
        let speed;
        let color = i % 3 === 0 ? secondaryColor : baseColor;
        let decay = 0.011 + Math.random() * 0.009;
        let gravity = 0.065;
        let drag = 0.968;
        let radius = 1.6 + Math.random() * 2.1;
        let twinkle = Math.random() > 0.55;

        if (style === 'ring') {
          angle = (Math.PI * 2 * i) / count;
          speed = (4.6 + Math.random() * 0.6) * power;
          color = palette[i % palette.length];
          drag = 0.962;
          decay = 0.013;
        } else if (style === 'double') {
          angle = Math.random() * Math.PI * 2;
          const isOuter = i < count * 0.58;
          speed = (isOuter ? 4.4 + Math.random() * 3.1 : 1.7 + Math.random() * 2.1) * power;
          color = isOuter ? baseColor : '#fff7d6';
          decay = isOuter ? 0.011 : 0.015;
          radius = isOuter ? 2.1 + Math.random() * 1.8 : 1.4 + Math.random() * 1.2;
        } else if (style === 'willow') {
          angle = Math.random() * Math.PI * 2;
          speed = (2.1 + Math.random() * 4.5) * power;
          color = i % 4 === 0 ? '#fff7d6' : '#f5d796';
          gravity = 0.088;
          drag = 0.956;
          decay = 0.0072 + Math.random() * 0.0045;
          twinkle = true;
          radius = 1.5 + Math.random() * 1.6;
        } else if (style === 'prism') {
          angle = Math.random() * Math.PI * 2;
          speed = (1.8 + Math.random() * 6.2) * power;
          color = palette[i % palette.length];
          gravity = 0.055;
          drag = 0.966;
          decay = 0.01 + Math.random() * 0.008;
        } else {
          angle = Math.random() * Math.PI * 2;
          speed = (1.5 + Math.pow(Math.random(), 0.72) * 6.4) * power;
          color = Math.random() > 0.72 ? '#ffffff' : palette[Math.floor(Math.random() * palette.length)];
        }

        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          life: 1,
          decay,
          gravity,
          drag,
          radius,
          twinkle,
          phase: Math.random() * Math.PI * 2,
          sparkleTrail: Math.random() > 0.35,
        });
      }

      // Secondary delicate golden shimmer dust
      const dustCount = Math.floor(24 * scale * power);
      for (let i = 0; i < dustCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2.4 * power;
        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: '#fff3c4',
          life: 0.9,
          decay: 0.009 + Math.random() * 0.008,
          gravity: 0.025,
          drag: 0.98,
          radius: 1.1 + Math.random() * 0.9,
          twinkle: true,
          phase: Math.random() * Math.PI * 2,
          sparkleTrail: false,
        });
      }
    };

    const launchRocket = (targetX, targetY, paletteKey = 'royal', style = 'chrysanthemum', power = 1) => {
      const startX = targetX + (Math.random() - 0.5) * 140;
      const startY = height + 18;
      const palette = PALETTES[paletteKey] || PALETTES.royal;
      const color = palette[Math.floor(Math.random() * palette.length)];
      const durationFrames = 26 + Math.floor(Math.random() * 14);

      soundEngine.playFireworkLaunch();

      rockets.push({
        x: startX,
        y: startY,
        startX,
        startY,
        targetX,
        targetY,
        progress: 0,
        step: 1 / durationFrames,
        color,
        paletteKey,
        style,
        power,
        history: [],
      });
      wakeRef();
    };

    const launchSalvo = (count = 5, paletteKey = 'royal', style = 'double') => {
      const styles = ['chrysanthemum', 'double', 'ring', 'willow', 'prism'];
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          const tx = width * (0.14 + Math.random() * 0.72);
          const ty = height * (0.14 + Math.random() * 0.42);
          const s = style === 'mix' ? styles[i % styles.length] : style;
          launchRocket(tx, ty, paletteKey, s, 0.95 + Math.random() * 0.35);
        }, i * 190 + Math.random() * 80);
      }
    };

    const launchFinale = () => {
      soundEngine.playFinaleSwell();
      const seq = [
        { delay: 0, pal: 'gold', style: 'willow', count: 3 },
        { delay: 420, pal: 'prism', style: 'ring', count: 3 },
        { delay: 860, pal: 'royal', style: 'double', count: 4 },
        { delay: 1400, pal: 'gold', style: 'willow', count: 4 },
        { delay: 1950, pal: 'achieve', style: 'mix', count: 5 },
      ];
      seq.forEach((wave) => {
        setTimeout(() => {
          launchSalvo(wave.count, wave.pal, wave.style);
        }, wave.delay);
      });
      setTimeout(() => spawnConfetti(120, width * 0.5, height * 0.08), 520);
      setTimeout(() => spawnConfetti(90, width * 0.5, height * 0.14), 1600);
    };

    const setAutoShow = (active) => {
      autoShowActive = active;
      if (autoShowTimer) {
        clearInterval(autoShowTimer);
        autoShowTimer = null;
      }
      if (active) {
        const palettes = ['royal', 'gold', 'prism', 'dream', 'achieve'];
        const styles = ['chrysanthemum', 'willow', 'ring', 'double', 'prism'];
        launchSalvo(2, 'royal', 'mix');
        autoShowTimer = setInterval(() => {
          if (!autoShowActive) return;
          const n = Math.random() > 0.62 ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const tx = width * (0.12 + Math.random() * 0.76);
            const ty = height * (0.12 + Math.random() * 0.48);
            const pal = palettes[Math.floor(Math.random() * palettes.length)];
            const st = styles[Math.floor(Math.random() * styles.length)];
            launchRocket(tx, ty, pal, st, 0.9 + Math.random() * 0.35);
          }
        }, 1250);
      }
    };

    let tick = 0;
    const hasActivity = () =>
      rockets.length > 0 ||
      particles.length > 0 ||
      confetti.length > 0 ||
      shockwaves.length > 0 ||
      trail.length > 0;

    const wake = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };
    wakeRef = wake;

    // Pointer stardust trail (desktop only — avoids mobile scroll/touch overhead)
    const onPointerMove = (e) => {
      if (reducedMotion || isLowPower) return;
      if (Math.random() > 0.42) {
        trail.push({
          x: e.clientX,
          y: e.clientY,
          vx: (Math.random() - 0.5) * 0.9,
          vy: (Math.random() - 0.5) * 0.9 - 0.25,
          life: 1,
          decay: 0.032 + Math.random() * 0.02,
          size: 1.2 + Math.random() * 1.8,
          color: Math.random() > 0.45 ? '#f5d796' : Math.random() > 0.5 ? '#67e8f9' : '#f9a8d4',
        });
        wake();
      }
    };

    // Subscribe to global celebration events
    const unsubs = [
      onCelebration('fire', ({ x, y, palette = 'royal', style = 'double', power = 1, instant = false }) => {
        const tx = x ?? width * (0.2 + Math.random() * 0.6);
        const ty = y ?? height * (0.18 + Math.random() * 0.36);
        if (instant) {
          explodeAt(tx, ty, palette, style, power);
        } else {
          launchRocket(tx, ty, palette, style, power);
        }
        wake();
      }),
      onCelebration('salvo', ({ count = 5, palette = 'royal', style = 'mix' }) => {
        launchSalvo(count, palette, style);
        wake();
      }),
      onCelebration('confetti', ({ count = 90, x, y }) => {
        spawnConfetti(count, x ?? width * 0.5, y ?? height * 0.16);
        wake();
      }),
      onCelebration('finale', () => {
        launchFinale();
        wake();
      }),
      onCelebration('autoShow', ({ active }) => {
        setAutoShow(active);
        if (active) wake();
      }),
    ];

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Animation loop — automatically pauses when idle (0 active particles) to save mobile GPU/battery
    function render() {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      // 1. Shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.14;
        sw.alpha *= 0.89;
        if (sw.alpha < 0.02) {
          shockwaves.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(sw.x, sw.y, sw.r * 0.55, sw.x, sw.y, sw.r);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.75, hexToRgba(sw.color, sw.alpha * 0.28));
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Rising rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.progress += r.step;
        const ease = 1 - Math.pow(1 - Math.min(r.progress, 1), 2.3);
        const nx = r.startX + (r.targetX - r.startX) * ease;
        const ny = r.startY + (r.targetY - r.startY) * ease;

        r.history.push({ x: r.x, y: r.y });
        if (r.history.length > 10) r.history.shift();
        r.x = nx;
        r.y = ny;

        // Glowing comet tail
        if (r.history.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.history[0].x, r.history[0].y);
          for (let j = 1; j < r.history.length; j++) {
            ctx.lineTo(r.history[j].x, r.history[j].y);
          }
          ctx.lineTo(r.x, r.y);
          ctx.strokeStyle = hexToRgba(r.color, 0.72);
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Rocket head glow
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff9e6';
        ctx.fill();

        // Sparkle shed
        if (Math.random() > 0.35) {
          particles.push({
            x: r.x,
            y: r.y,
            px: r.x,
            py: r.y,
            vx: (Math.random() - 0.5) * 1.1,
            vy: Math.random() * 1.4,
            color: '#f5d796',
            life: 0.65,
            decay: 0.04,
            gravity: 0.02,
            drag: 0.96,
            radius: 1.2,
            twinkle: false,
            phase: 0,
            sparkleTrail: false,
          });
        }

        if (r.progress >= 1) {
          explodeAt(r.targetX, r.targetY, r.paletteKey, r.style, r.power);
          rockets.splice(i, 1);
        }
      }

      // 3. Firework sparks
      ctx.globalCompositeOperation = 'lighter';
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.px = p.x;
        p.py = p.y;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle ? 0.62 + 0.38 * Math.sin(tick * 0.42 + p.phase) : 1;
        const alpha = Math.max(0, Math.min(1, p.life * flicker));

        if (p.sparkleTrail) {
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = hexToRgba(p.color, alpha * 0.78);
          ctx.lineWidth = p.radius * 1.1;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Core bright orb
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (0.45 + 0.55 * p.life), 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(p.color, alpha);
        ctx.fill();

        // Soft outer glow on larger bright sparks
        if (p.radius > 2.2 && p.life > 0.35) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.8, 0, Math.PI * 2);
          ctx.fillStyle = hexToRgba(p.color, alpha * 0.16);
          ctx.fill();
        }
      }

      // 4. Cursor stardust trail
      for (let i = trail.length - 1; i >= 0; i--) {
        const t = trail[i];
        t.x += t.vx;
        t.y += t.vy;
        t.life -= t.decay;
        if (t.life <= 0) {
          trail.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.size * t.life, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(t.color, t.life * 0.65);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // 5. Tumbling luxury foil confetti
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.wobble += c.wobbleSpeed;
        c.vx *= 0.992;
        c.vy = Math.min(c.vy + 0.085, 4.1);
        c.x += c.vx + Math.sin(c.wobble) * 1.1;
        c.y += c.vy;
        c.rot += c.vRot;
        c.flip += c.vFlip;
        c.life -= c.decay;

        if (c.life <= 0 || c.y > height + 40) {
          confetti.splice(i, 1);
          continue;
        }

        const scaleY = Math.cos(c.flip);
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(1, Math.abs(scaleY) < 0.15 ? 0.15 : scaleY);
        ctx.globalAlpha = Math.min(1, c.life * 1.3);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.sizeW / 2, -c.sizeH / 2, c.sizeW, c.sizeH);
        ctx.restore();
      }

      // Periodically report telemetry for Section 2 live display
      const now = performance.now();
      const active = hasActivity();
      if (!active || now - lastEmitTime > 180) {
        lastEmitTime = now;
        emitCelebration('telemetry', {
          bursts: burstsTotal,
          sparks: particles.length + confetti.length + rockets.length,
        });
      }

      if (active || autoShowActive) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (autoShowTimer) clearInterval(autoShowTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      unsubs.forEach((fn) => fn());
    };
  }, [reducedMotion, isLowPower]);

  return <canvas ref={canvasRef} className="fireworks-overlay" aria-hidden="true" />;
}
