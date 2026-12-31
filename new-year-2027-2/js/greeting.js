/* =====================================================================
   js/greeting.js — Bespoke Personalized Greeting Card Maker & PNG Exporter
   Live preview + Crisp 1200×800 Offscreen Canvas Download (zero dependencies)
   ===================================================================== */
(function () {
  'use strict';

  const THEMES = {
    champagne: {
      bgTop: '#2b1354', bgMid: '#0d1233', bgBot: '#050716',
      glowA: 'rgba(244, 213, 141, 0.24)', glowB: 'rgba(168, 85, 247, 0.22)',
      accent: '#f4d58d', border: '#e6c26e', spark: '#fff6dc'
    },
    ruby: {
      bgTop: '#5b102f', bgMid: '#200a21', bgBot: '#0b0410',
      glowA: 'rgba(244, 63, 94, 0.28)', glowB: 'rgba(244, 213, 141, 0.18)',
      accent: '#fb7185', border: '#f4d58d', spark: '#ffe4e6'
    },
    emerald: {
      bgTop: '#0c4438', bgMid: '#061f24', bgBot: '#030e13',
      glowA: 'rgba(16, 185, 129, 0.26)', glowB: 'rgba(244, 213, 141, 0.18)',
      accent: '#34d399', border: '#f4d58d', spark: '#d1fae5'
    },
    sapphire: {
      bgTop: '#16337a', bgMid: '#081536', bgBot: '#030816',
      glowA: 'rgba(96, 165, 250, 0.28)', glowB: 'rgba(244, 213, 141, 0.18)',
      accent: '#60a5fa', border: '#f4d58d', spark: '#dbeafe'
    }
  };

  const TONE_COPY = {
    classic: {
      heading: 'Happy New Year',
      sub: 'Midnight Gala Edition',
      showSub: true,
      salutation: 'Warmest wishes to',
      defaultMsg: 'May 2027 illuminate your days with golden opportunities, timeless joy, and cherished moments.'
    },
    poetic: {
      heading: 'Cheers to 2027',
      sub: 'Written in Starlight',
      showSub: true,
      salutation: 'With heartfelt joy for',
      defaultMsg: 'May every dawn arrive with quiet wonder, every dream take flight, and every season glow with warmth.'
    },
    minimal: {
      heading: 'Happy New Year',
      sub: '',
      showSub: false,
      salutation: 'For',
      defaultMsg: 'Wishing you a brilliant, healthy, and extraordinary year ahead.'
    }
  };

  class GreetingMaker {
    constructor() {
      this.nameInput = document.getElementById('greeting-name');
      this.senderInput = document.getElementById('greeting-sender');
      this.msgInput = document.getElementById('greeting-message');
      this.preview = document.getElementById('greeting-card-preview');
      this.headingEl = document.getElementById('gc-heading');
      this.subEl = document.getElementById('gc-hindi');
      this.salutationEl = document.getElementById('gc-salutation');
      this.nameEl = document.getElementById('gc-name');
      this.msgEl = document.getElementById('gc-message');
      this.senderEl = document.getElementById('gc-sender');
      this.downloadBtn = document.getElementById('download-card-btn');
      this.copyBtn = document.getElementById('copy-greeting-btn');

      if (!this.preview || !this.downloadBtn) return;

      this.theme = 'champagne';
      this.tone = 'classic';

      this.bindUI();
      this.updatePreview();
    }

    bindUI() {
      [this.nameInput, this.senderInput, this.msgInput].forEach((el) => {
        if (el) el.addEventListener('input', () => this.updatePreview());
      });

      document.querySelectorAll('.palette-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.palette-btn').forEach((b) => {
            b.classList.remove('is-selected');
            b.setAttribute('aria-checked', 'false');
          });
          btn.classList.add('is-selected');
          btn.setAttribute('aria-checked', 'true');
          this.theme = btn.dataset.theme || 'champagne';
          this.updatePreview();
        });
      });

      document.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.seg-btn').forEach((b) => {
            b.classList.remove('is-selected');
            b.setAttribute('aria-checked', 'false');
          });
          btn.classList.add('is-selected');
          btn.setAttribute('aria-checked', 'true');
          const nextTone = btn.dataset.lang || 'classic';
          const prevDefault = TONE_COPY[this.tone].defaultMsg;
          this.tone = nextTone;
          if (!this.msgInput.value.trim() || this.msgInput.value.trim() === prevDefault) {
            this.msgInput.value = TONE_COPY[this.tone].defaultMsg;
          }
          this.updatePreview();
        });
      });

      this.downloadBtn.addEventListener('click', () => this.downloadPNG());
      if (this.copyBtn) {
        this.copyBtn.addEventListener('click', () => this.copyMessage());
      }
    }

    updatePreview() {
      const copy = TONE_COPY[this.tone];
      const name = (this.nameInput.value || '').trim() || 'Dear Friend';
      const sender = (this.senderInput.value || '').trim();
      const message = (this.msgInput.value || '').trim() || copy.defaultMsg;

      this.preview.className = `greeting-card theme-${this.theme}`;
      this.headingEl.textContent = copy.heading;
      if (this.subEl) {
        this.subEl.textContent = copy.sub;
        this.subEl.hidden = !copy.showSub;
      }
      this.salutationEl.textContent = copy.salutation;
      this.nameEl.textContent = name;
      this.msgEl.textContent = message;

      if (sender) {
        this.senderEl.textContent = `— ${sender}`;
        this.senderEl.hidden = false;
      } else {
        this.senderEl.hidden = true;
      }
    }

    copyMessage() {
      const copy = TONE_COPY[this.tone];
      const name = (this.nameInput.value || '').trim() || 'Dear Friend';
      const sender = (this.senderInput.value || '').trim();
      const message = (this.msgInput.value || '').trim() || copy.defaultMsg;

      const text = `${copy.heading} 2027!\n\n${copy.salutation} ${name},\n${message}${sender ? `\n— ${sender}` : ''}\n✨ Midnight Gala 2027`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          if (window.showToast) window.showToast('Greeting copied to clipboard ✨');
        }).catch(() => {
          if (window.showToast) window.showToast('Could not copy automatically — please select text.');
        });
      }
    }

    wrapText(ctx, text, maxWidth) {
      const words = text.split(/\s+/);
      const lines = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
      return lines;
    }

    async downloadPNG() {
      const origLabel = this.downloadBtn.querySelector('span:not(.btn-sheen)');
      if (origLabel) origLabel.textContent = 'Crafting PNG…';
      this.downloadBtn.disabled = true;

      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch (e) {}

      const W = 1200;
      const H = 800;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      const t = THEMES[this.theme] || THEMES.champagne;
      const copy = TONE_COPY[this.tone];

      const name = (this.nameInput.value || '').trim() || 'Dear Friend';
      const sender = (this.senderInput.value || '').trim();
      const message = (this.msgInput.value || '').trim() || copy.defaultMsg;

      // 1. Background nebula gradient
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.28, 40, W * 0.5, H * 0.5, W * 0.78);
      bg.addColorStop(0, t.bgTop);
      bg.addColorStop(0.56, t.bgMid);
      bg.addColorStop(1, t.bgBot);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Soft ambient corner glows
      const gA = ctx.createRadialGradient(200, 160, 10, 200, 160, 420);
      gA.addColorStop(0, t.glowA);
      gA.addColorStop(1, 'transparent');
      ctx.fillStyle = gA;
      ctx.fillRect(0, 0, W, H);

      const gB = ctx.createRadialGradient(W - 180, H - 150, 10, W - 180, H - 150, 460);
      gB.addColorStop(0, t.glowB);
      gB.addColorStop(1, 'transparent');
      ctx.fillStyle = gB;
      ctx.fillRect(0, 0, W, H);

      // 2. Delicate procedural firework bursts & gold stardust
      const drawStarBurst = (cx, cy, r, color) => {
        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < 24; i++) {
          const ang = (i / 24) * Math.PI * 2;
          const len = r * (0.65 + Math.random() * 0.45);
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
          ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(Math.cos(ang) * len, Math.sin(ang) * len, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = t.spark;
          ctx.globalAlpha = 0.55;
          ctx.fill();
        }
        ctx.restore();
      };
      drawStarBurst(175, 190, 82, t.accent);
      drawStarBurst(W - 175, 205, 76, '#f4d58d');
      drawStarBurst(W - 190, H - 175, 64, t.accent);

      // Twinkling stars across canvas
      for (let i = 0; i < 95; i++) {
        const sx = Math.random() * W;
        const sy = Math.random() * H;
        const sr = Math.random() * 2 + 0.6;
        ctx.globalAlpha = 0.25 + Math.random() * 0.65;
        ctx.fillStyle = Math.random() > 0.35 ? '#fff6dc' : t.accent;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 3. Double Ornate Gold Filigree Borders
      ctx.strokeStyle = 'rgba(244, 213, 141, 0.58)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(36, 36, W - 72, H - 72);

      ctx.strokeStyle = 'rgba(244, 213, 141, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(50, 50, W - 100, H - 100);

      // Corner Art Deco brackets
      const drawCorner = (x, y, dx, dy) => {
        ctx.strokeStyle = '#f4d58d';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(x + dx * 48, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * 48);
        ctx.stroke();

        ctx.fillStyle = '#fff6dc';
        ctx.beginPath();
        ctx.arc(x + dx * 12, y + dy * 12, 3.2, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCorner(36, 36, 1, 1);
      drawCorner(W - 36, 36, -1, 1);
      drawCorner(36, H - 36, 1, -1);
      drawCorner(W - 36, H - 36, -1, -1);

      // Gold foil text gradient
      const goldGrad = ctx.createLinearGradient(250, 120, W - 250, 320);
      goldGrad.addColorStop(0, '#c89b2b');
      goldGrad.addColorStop(0.28, '#f7df9d');
      goldGrad.addColorStop(0.5, '#fff8df');
      goldGrad.addColorStop(0.75, '#d4af37');
      goldGrad.addColorStop(1, '#f4d58d');

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Crest
      ctx.fillStyle = '#f4d58d';
      ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('✦   MIDNIGHT GALA   ✦', W / 2, 118);

      // Heading
      ctx.fillStyle = goldGrad;
      ctx.font = '700 72px "Cinzel", "Cormorant Garamond", Georgia, serif';
      ctx.fillText(copy.heading, W / 2, 200);

      // Subtitle
      let nextY = 266;
      if (copy.showSub) {
        ctx.fillStyle = t.accent;
        ctx.font = 'italic 400 34px "Cormorant Garamond", Georgia, serif';
        ctx.fillText(copy.sub, W / 2, 266);
        nextY = 330;
      }

      // 2027 badge
      ctx.fillStyle = '#fff6dc';
      ctx.font = '600 54px "Cinzel", Georgia, serif';
      ctx.fillText('2  0  2  7', W / 2, nextY);

      // Ornamental divider
      const divY = nextY + 56;
      ctx.strokeStyle = 'rgba(244, 213, 141, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W * 0.28, divY);
      ctx.lineTo(W * 0.46, divY);
      ctx.moveTo(W * 0.54, divY);
      ctx.lineTo(W * 0.72, divY);
      ctx.stroke();
      ctx.fillStyle = '#f4d58d';
      ctx.font = '400 20px Georgia, serif';
      ctx.fillText('✦', W / 2, divY + 1);

      // Salutation & Recipient Name
      ctx.fillStyle = 'rgba(243, 236, 220, 0.8)';
      ctx.font = 'italic 400 28px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(copy.salutation, W / 2, divY + 58);

      ctx.fillStyle = '#fff6dc';
      ctx.font = '600 52px "Cinzel", "Cormorant Garamond", Georgia, serif';
      ctx.fillText(name, W / 2, divY + 114);

      // Wrapped Personal Message
      ctx.fillStyle = 'rgba(243, 236, 220, 0.88)';
      ctx.font = '400 28px "Cormorant Garamond", Georgia, serif';
      const lines = this.wrapText(ctx, message, W - 280).slice(0, 3);
      let msgY = divY + 178;
      lines.forEach((line) => {
        ctx.fillText(line, W / 2, msgY);
        msgY += 38;
      });

      // Sender signature
      if (sender) {
        ctx.fillStyle = t.accent;
        ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(`— ${sender.toUpperCase()}`, W / 2, Math.min(H - 96, msgY + 30));
      }

      // Trigger download
      const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'friend';
      const link = document.createElement('a');
      link.download = `Happy-New-Year-2027-${safeName}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (window.FireworksEngine) {
        window.FireworksEngine.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.45, {
          palette: this.theme === 'champagne' ? 'gold' : this.theme,
          count: 42,
          speed: 0.78
        });
      }
      if (window.showToast) window.showToast(`Card downloaded for ${name} ✨`);

      setTimeout(() => {
        if (origLabel) origLabel.textContent = 'Download Card (PNG)';
        this.downloadBtn.disabled = false;
      }, 450);
    }
  }

  window.GreetingMaker = new GreetingMaker();
})();
