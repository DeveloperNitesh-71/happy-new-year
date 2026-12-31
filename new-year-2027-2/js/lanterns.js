/* =====================================================================
   js/lanterns.js — Interactive Sky Lanterns Wish Release
   Visitors write a wish, select a jewel glow, and release a glowing
   lantern that floats upward across the midnight terrace sky.
   ===================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'gala2027_lantern_wishes';

  const LANTERN_THEMES = {
    gold: {
      core: '#fde68a', mid: '#f59e0b', edge: '#92400e', glow: 'rgba(246, 196, 83, 0.72)', label: 'Champagne Gold'
    },
    ruby: {
      core: '#fecdd3', mid: '#f43f5e', edge: '#881337', glow: 'rgba(244, 63, 94, 0.68)', label: 'Ruby Lotus'
    },
    emerald: {
      core: '#a7f3d0', mid: '#10b981', edge: '#064e3b', glow: 'rgba(16, 185, 129, 0.66)', label: 'Emerald Aura'
    },
    sapphire: {
      core: '#bfdbfe', mid: '#3b82f6', edge: '#1e3a8a', glow: 'rgba(96, 165, 250, 0.68)', label: 'Sapphire Star'
    }
  };

  const SEED_WISHES = [
    { text: 'May kindness guide every step we take in 2027', color: 'gold', meta: 'Gala Wish' },
    { text: 'May peace, joy, and radiant health grace every home', color: 'ruby', meta: 'Warm Blessing' },
    { text: 'Fearless curiosity and journeys worth remembering', color: 'sapphire', meta: 'Midnight Dream' },
    { text: 'Warm laughter around full tables all year long', color: 'emerald', meta: 'Blessed Home' },
    { text: 'Success rooted in grace, patience, and joy', color: 'gold', meta: 'Golden Hope' },
    { text: 'May every sunrise bring fresh light and new promise', color: 'gold', meta: 'New Year 2027' }
  ];

  class SkyLanterns {
    constructor() {
      this.sky = document.getElementById('lantern-sky');
      this.form = document.getElementById('lantern-form');
      this.input = document.getElementById('lantern-wish-input');
      this.charCount = document.getElementById('lantern-char-count');
      this.countEl = document.getElementById('lantern-count');
      this.tooltip = document.getElementById('lantern-tooltip');
      this.tooltipText = document.getElementById('lantern-tooltip-text');
      this.tooltipMeta = document.getElementById('lantern-tooltip-meta');

      if (!this.sky || !this.form) return;

      this.selectedColor = 'gold';
      this.activeLanterns = [];
      this.totalReleased = 0;

      this.bindUI();
      this.loadAndSeed();
    }

    bindUI() {
      // Character counter
      this.input.addEventListener('input', () => {
        this.charCount.textContent = `${this.input.value.length} / 110`;
      });

      // Swatches
      document.querySelectorAll('.lantern-swatch').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.lantern-swatch').forEach((b) => {
            b.classList.remove('is-selected');
            b.setAttribute('aria-checked', 'false');
          });
          btn.classList.add('is-selected');
          btn.setAttribute('aria-checked', 'true');
          this.selectedColor = btn.dataset.color || 'gold';
        });
      });

      // Quick wish chips
      document.querySelectorAll('.wish-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          this.input.value = chip.dataset.wish || '';
          this.charCount.textContent = `${this.input.value.length} / 110`;
          this.input.focus();
        });
      });

      // Submit / release lantern
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = this.input.value.trim();
        if (!text) {
          this.input.focus();
          if (window.showToast) window.showToast('Write a wish before releasing your lantern ✨');
          return;
        }
        this.releaseWish(text, this.selectedColor, true);
        this.input.value = '';
        this.charCount.textContent = '0 / 110';
      });

      // Hide tooltip on sky click outside lantern
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.sky-lantern') && this.tooltip) {
          this.tooltip.hidden = true;
        }
      });
    }

    loadAndSeed() {
      let saved = [];
      try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (!Array.isArray(saved)) saved = [];
      } catch (e) {
        saved = [];
      }

      const initial = [...saved.slice(-6), ...SEED_WISHES].slice(0, window.innerWidth < 640 ? 6 : 8);
      this.totalReleased = SEED_WISHES.length + saved.length;
      this.updateCount();

      initial.forEach((w, idx) => {
        this.spawnLantern(w.text, w.color || 'gold', w.meta || 'Gala Wish', {
          initialProgress: 0.12 + (idx / initial.length) * 0.72,
          leftPercent: 8 + ((idx * 17) % 82)
        });
      });
    }

    releaseWish(text, color, isUser = false) {
      const meta = isUser ? 'Your 2027 Wish' : 'Gala Wish';
      this.totalReleased++;
      this.updateCount();

      if (isUser) {
        try {
          const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
          saved.push({ text, color, meta: 'Your Wish' });
          localStorage.setItem(STORAGE_KEY, JSON.stringify(saved.slice(-18)));
        } catch (e) {}

        if (window.GalaAudio) window.GalaAudio.playLanternRelease();
        if (window.FireworksEngine) {
          const rect = this.sky.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = Math.max(120, Math.min(window.innerHeight - 160, rect.top + rect.height * 0.55));
          window.FireworksEngine.burstAt(cx, cy, { palette: color, count: 24, speed: 0.55, silent: true });
        }
        if (window.showToast) window.showToast('Your wish lantern is rising into the 2027 sky 🏮');
      }

      this.spawnLantern(text, color, meta, {
        initialProgress: 0.02,
        leftPercent: 22 + Math.random() * 56,
        highlight: true
      });
    }

    spawnLantern(text, colorKey, meta, opts = {}) {
      const theme = LANTERN_THEMES[colorKey] || LANTERN_THEMES.gold;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'sky-lantern';
      el.setAttribute('aria-label', `Sky lantern wish: ${text}`);

      const size = opts.highlight ? 58 : (34 + Math.random() * 22);
      const leftPct = opts.leftPercent !== undefined ? opts.leftPercent : (6 + Math.random() * 86);
      const duration = 26 + Math.random() * 18;
      const driftAmp = 14 + Math.random() * 24;
      const phase = Math.random() * Math.PI * 2;

      el.style.setProperty('--l-size', `${size}px`);
      el.style.setProperty('--l-core', theme.core);
      el.style.setProperty('--l-mid', theme.mid);
      el.style.setProperty('--l-edge', theme.edge);
      el.style.setProperty('--l-glow', theme.glow);
      el.style.left = `${leftPct}%`;

      el.innerHTML = `<div class="lantern-body"><span class="lantern-flame" aria-hidden="true"></span></div>`;

      // Show wish tooltip on click/tap/hover
      const showTip = (e) => {
        if (!this.tooltip) return;
        const r = el.getBoundingClientRect();
        this.tooltipText.textContent = `“${text}”`;
        this.tooltipMeta.textContent = `${meta} • ${theme.label}`;
        this.tooltip.style.left = `${Math.max(150, Math.min(window.innerWidth - 150, r.left + r.width / 2))}px`;
        this.tooltip.style.top = `${Math.max(100, r.top)}px`;
        this.tooltip.hidden = false;
        if (e && e.stopPropagation) e.stopPropagation();
      };

      el.addEventListener('click', showTip);
      el.addEventListener('mouseenter', showTip);
      el.addEventListener('mouseleave', () => {
        if (this.tooltip) this.tooltip.hidden = true;
      });
      el.addEventListener('focus', showTip);
      el.addEventListener('blur', () => {
        if (this.tooltip) this.tooltip.hidden = true;
      });

      this.sky.appendChild(el);

      const obj = {
        el,
        progress: opts.initialProgress || 0,
        duration,
        driftAmp,
        phase,
        baseLeft: leftPct
      };
      this.activeLanterns.push(obj);

      if (!this.rafRunning) {
        this.rafRunning = true;
        this.lastFrame = performance.now();
        this.tick();
      }
    }

    updateCount() {
      if (this.countEl) this.countEl.textContent = String(this.totalReleased);
    }

    tick() {
      const now = performance.now();
      const dt = Math.min((now - this.lastFrame) / 1000, 0.1);
      this.lastFrame = now;
      const skyH = this.sky.clientHeight || 680;
      const t = now * 0.001;

      for (let i = 0; i < this.activeLanterns.length; i++) {
        const l = this.activeLanterns[i];
        l.progress += dt / l.duration;
        if (l.progress >= 1.05) {
          l.progress = -0.04;
        }
        const y = l.progress * (skyH + 140);
        const swayX = Math.sin(t * 0.75 + l.phase) * l.driftAmp;
        const tilt = Math.cos(t * 0.75 + l.phase) * 5;
        const scale = 0.72 + (1 - Math.max(0, Math.min(1, l.progress))) * 0.36;
        const fadeIn = Math.min(1, (l.progress + 0.04) * 6);
        const fadeOut = l.progress > 0.85 ? Math.max(0, (1.02 - l.progress) / 0.17) : 1;

        l.el.style.transform = `translate3d(${swayX}px, ${-y}px, 0) rotate(${tilt}deg) scale(${scale})`;
        l.el.style.opacity = String(Math.max(0, Math.min(1, fadeIn * fadeOut)));
      }

      requestAnimationFrame(() => this.tick());
    }
  }

  window.SkyLanterns = new SkyLanterns();
})();
