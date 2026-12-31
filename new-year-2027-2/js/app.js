/* =====================================================================
   js/app.js — Master Orchestrator for Midnight Gala 2027
   1. Golden Ring Preloader (0-100%) + Curtain Open
   2. Lenis Smooth Scroll + GSAP ScrollTrigger Integration
   3. SplitType 3D Letter-by-Letter Hero & Section Headings
   4. Real-Time 3D Flip-Clock to Jan 1, 2027 12:00 AM + Grand Fireworks
   5. Scroll-Driven 3D Star Tunnel Journey Section
   6. 3D Tilt Wish Cards with Glare & Blessing Burst
   7. Finale "Happy New Year" Fireworks Trigger
   8. Click/Tap 3D+2D Fireworks, Magnetic Buttons, Glowing Cursor Trail
   9. Optional Audio Toggle (OFF by default) & Graceful Error Resilience
   ===================================================================== */
(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  if (reducedMotion) {
    document.body.classList.add('reduce-motion');
  }

  /* -------------------------------------------------------------------
     Toast Notification Helper
     ------------------------------------------------------------------- */
  let toastTimer = null;
  window.showToast = function (message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
  };

  /* -------------------------------------------------------------------
     1. Preloader: Golden Ring fills 0 -> 100%, then curtains open
     ------------------------------------------------------------------- */
  function runPreloader(onOpened) {
    const preloader = document.getElementById('preloader');
    const ring = document.getElementById('preloader-progress-ring');
    const pctEl = document.getElementById('preloader-percent');
    const statusEl = document.getElementById('preloader-status');

    if (!preloader) {
      document.body.classList.remove('is-loading');
      onOpened();
      return;
    }

    const circumference = 2 * Math.PI * 90; // 565.487
    const messages = [
      'Illuminating the starlight…',
      'Pouring golden champagne…',
      'Tuning midnight fireworks…',
      'Opening the velvet curtains…'
    ];

    const duration = reducedMotion ? 400 : 1850;
    const start = performance.now();
    let opened = false;

    const finish = () => {
      if (opened) return;
      opened = true;
      if (ring) ring.style.strokeDashoffset = '0';
      if (pctEl) pctEl.textContent = '100%';
      if (statusEl) statusEl.textContent = 'Welcome to 2027 ✦';

      setTimeout(() => {
        preloader.classList.add('is-opening');
        document.body.classList.remove('is-loading');
        onOpened();
        setTimeout(() => preloader.classList.add('is-done'), 1250);
      }, 220);
    };

    const step = (now) => {
      const raw = Math.min(1, (now - start) / duration);
      // Smooth luxury easing
      const eased = 1 - Math.pow(1 - raw, 2.4);
      const pct = Math.round(eased * 100);

      if (ring) ring.style.strokeDashoffset = String(circumference * (1 - eased));
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (statusEl) {
        const msgIdx = Math.min(messages.length - 1, Math.floor(raw * messages.length));
        statusEl.textContent = messages[msgIdx];
      }

      if (raw < 1) {
        requestAnimationFrame(step);
      } else {
        finish();
      }
    };

    requestAnimationFrame(step);
    // Hard safety timeout so page never stays locked
    setTimeout(finish, 3400);
  }

  /* -------------------------------------------------------------------
     2. Lenis Smooth Scroll + GSAP ScrollTrigger
     ------------------------------------------------------------------- */
  let lenis = null;

  function initScrollAndMotion() {
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    if (typeof Lenis !== 'undefined' && !reducedMotion) {
      try {
        lenis = new Lenis({
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.5
        });

        if (typeof ScrollTrigger !== 'undefined') {
          lenis.on('scroll', ScrollTrigger.update);
          gsap.ticker.add((time) => lenis.raf(time * 1000));
          gsap.ticker.lagSmoothing(0);
        } else {
          const raf = (time) => {
            lenis.raf(time);
            requestAnimationFrame(raf);
          };
          requestAnimationFrame(raf);
        }
      } catch (e) {}
    }

    // Smooth anchor navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        closeMobileDrawer();
        if (lenis) {
          lenis.scrollTo(target, { offset: 0, duration: 1.1 });
        } else {
          target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      });
    });

    // Sticky header glass darken
    const header = document.getElementById('site-header');
    window.addEventListener('scroll', () => {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 40);
    }, { passive: true });
  }

  /* -------------------------------------------------------------------
     3. SplitType 3D Hero Entrance & Section Reveals
     ------------------------------------------------------------------- */
  function initHeroEntrance() {
    // Trigger Three.js "2027" golden particle formation!
    if (window.GalaScene && typeof window.GalaScene.startYearMorph === 'function') {
      window.GalaScene.startYearMorph();
    }

    // Gentle celebratory opening fireworks + rhythmic ambient sparks while Hero is on screen
    if (!reducedMotion && window.FireworksEngine) {
      setTimeout(() => {
        window.FireworksEngine.launchRocket(window.innerWidth * 0.22, window.innerHeight * 0.26, { palette: 'gold', silent: true });
      }, 420);
      setTimeout(() => {
        window.FireworksEngine.launchRocket(window.innerWidth * 0.78, window.innerHeight * 0.24, { palette: 'sapphire', silent: true });
      }, 780);

      // Ambient living sky bursts on desktop & mobile while viewing the Hero
      const ambientPalettes = ['gold', 'ruby', 'sapphire', 'emerald', 'amethyst'];
      let ambIdx = 0;
      setInterval(() => {
        if (document.hidden || window.scrollY > window.innerHeight * 0.75) return;
        if (window.FireworksEngine.rockets && window.FireworksEngine.rockets.length >= 2) return;
        const pal = ambientPalettes[ambIdx % ambientPalettes.length];
        ambIdx++;
        const tx = window.innerWidth * (0.14 + Math.random() * 0.72);
        const ty = window.innerHeight * (0.14 + Math.random() * 0.24);
        window.FireworksEngine.launchRocket(tx, ty, {
          palette: pal,
          silent: true,
          burstOpts: {
            count: window.innerWidth < 768 ? 38 : 68,
            speed: window.innerWidth < 768 ? 0.78 : 0.96
          }
        });
      }, 3400);
    }

    const heroTitle = document.querySelector('.hero-line[data-split="chars"]');
    if (heroTitle && typeof SplitType !== 'undefined' && typeof gsap !== 'undefined' && !reducedMotion) {
      try {
        const split = new SplitType(heroTitle, { types: 'words,chars' });
        heroTitle.classList.add('is-split');
        gsap.from(split.chars, {
          opacity: 0,
          y: 42,
          rotateX: -85,
          rotateY: 18,
          scale: 0.78,
          transformOrigin: '50% 50% -26px',
          duration: 1.05,
          stagger: 0.045,
          ease: 'power4.out',
          delay: 0.1,
          clearProps: 'transform,opacity'
        });
      } catch (e) {}
    }

    // Hero supporting elements
    if (typeof gsap !== 'undefined' && !reducedMotion) {
      gsap.from('.hero-inner [data-reveal]', {
        opacity: 0,
        y: 24,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out',
        delay: 0.45,
        clearProps: 'transform,opacity'
      });
    }
  }

  function initScrollReveals() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || reducedMotion) return;

    // Split section titles by word for editorial entrances
    document.querySelectorAll('[data-split="words"]').forEach((el) => {
      try {
        if (typeof SplitType !== 'undefined') {
          const s = new SplitType(el, { types: 'words' });
          el.classList.add('is-split');
          gsap.fromTo(
            s.words,
            { opacity: 0, y: 26, rotateX: -28 },
            {
              opacity: 1,
              y: 0,
              rotateX: 0,
              duration: 0.75,
              stagger: 0.055,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: el,
                start: 'top 92%',
                once: true
              }
            }
          );
        }
      } catch (e) {}
    });

    // General reveal elements outside hero (skip .section-header wrapper if it holds a split heading so text never double-fades)
    document.querySelectorAll('main section:not(#hero) [data-reveal]').forEach((el) => {
      if (el.classList.contains('section-header') && el.querySelector('[data-split="words"]')) {
        const siblings = el.querySelectorAll('.section-kicker, .section-hindi, .section-lead');
        if (siblings.length) {
          gsap.fromTo(
            siblings,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: el,
                start: 'top 92%',
                once: true
              }
            }
          );
        }
        return;
      }

      gsap.fromTo(
        el,
        { opacity: 0, y: 28 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true
          }
        }
      );
    });

    // Recalculate trigger positions once fonts settle and after pin setup
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
      }).catch(() => {});
    }
  }

  /* -------------------------------------------------------------------
     4. Real-Time 3D Flip-Clock Countdown to Jan 1, 2027 12:00 AM
     ------------------------------------------------------------------- */
  function initCountdown() {
    const target = new Date('2027-01-01T00:00:00').getTime();
    const banner = document.getElementById('midnight-banner');
    const statusEl = document.getElementById('midnight-status');
    const subtitleEl = document.getElementById('countdown-subtitle');
    const celebrateBtn = document.getElementById('celebrate-now-btn');
    const toastBtn = document.getElementById('confetti-toast-btn');

    const prevDigits = {};
    let midnightFired = false;

    const setDigit = (key, digit) => {
      const card = document.querySelector(`.flip-card[data-digit="${key}"]`);
      if (!card) return;
      const oldDigit = prevDigits[key];
      const faceTop = card.querySelector('.card-top span');
      const faceBot = card.querySelector('.card-bottom span');
      const leafTop = card.querySelector('.leaf-top span');
      const leafBot = card.querySelector('.leaf-bottom span');

      if (oldDigit === undefined) {
        faceTop.textContent = faceBot.textContent = leafTop.textContent = leafBot.textContent = digit;
        prevDigits[key] = digit;
        return;
      }
      if (oldDigit === digit) return;

      // Setup flip animation
      leafTop.textContent = oldDigit;
      faceBot.textContent = oldDigit;
      faceTop.textContent = digit;
      leafBot.textContent = digit;

      card.classList.remove('is-flipping');
      void card.offsetWidth; // trigger reflow
      card.classList.add('is-flipping');

      setTimeout(() => {
        faceBot.textContent = digit;
        leafTop.textContent = digit;
        card.classList.remove('is-flipping');
      }, 580);

      prevDigits[key] = digit;
    };

    const pad2 = (n) => String(Math.max(0, Math.min(99, Math.floor(n)))).padStart(2, '0');

    const fireConfettiBurst = () => {
      if (typeof confetti !== 'function') return;
      const colors = ['#f4d58d', '#fff6dc', '#d4af37', '#f43f5e', '#10b981', '#60a5fa'];
      confetti({ particleCount: 70, spread: 75, origin: { y: 0.65 }, colors });
      setTimeout(() => {
        confetti({ particleCount: 45, angle: 60, spread: 62, origin: { x: 0.06, y: 0.72 }, colors });
        confetti({ particleCount: 45, angle: 120, spread: 62, origin: { x: 0.94, y: 0.72 }, colors });
      }, 260);
    };

    const triggerGrandCelebration = (isPreview = false) => {
      if (banner) {
        banner.hidden = false;
        // Refresh ScrollTrigger measurements whenever page height grows
        if (typeof ScrollTrigger !== 'undefined') {
          requestAnimationFrame(() => ScrollTrigger.refresh());
        }
      }
      if (statusEl) statusEl.textContent = isPreview ? 'Grand Celebration Preview ✨' : '2027 Has Arrived! 🎉';
      if (subtitleEl && !isPreview) {
        subtitleEl.textContent = 'The midnight bells have chimed — Happy New Year 2027 to you and everyone you love!';
      }
      if (window.FireworksEngine) window.FireworksEngine.startGrandShow(11500);
      fireConfettiBurst();
      if (window.showToast) {
        window.showToast(isPreview ? 'Grand Midnight Fireworks Show launched! 🎆' : 'Happy New Year 2027! Cheers to new beginnings! 🎉');
      }
    };

    const updateClock = () => {
      const now = Date.now();
      const diff = target - now;

      if (diff <= 0) {
        setDigit('days-0', '0'); setDigit('days-1', '0');
        setDigit('hours-0', '0'); setDigit('hours-1', '0');
        setDigit('minutes-0', '0'); setDigit('minutes-1', '0');
        setDigit('seconds-0', '0'); setDigit('seconds-1', '0');
        if (!midnightFired) {
          midnightFired = true;
          triggerGrandCelebration(false);
        }
        return;
      }

      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);

      const ds = pad2(d);
      const hs = pad2(h);
      const ms = pad2(m);
      const ss = pad2(s);

      setDigit('days-0', ds[0]); setDigit('days-1', ds[1]);
      setDigit('hours-0', hs[0]); setDigit('hours-1', hs[1]);
      setDigit('minutes-0', ms[0]); setDigit('minutes-1', ms[1]);
      setDigit('seconds-0', ss[0]); setDigit('seconds-1', ss[1]);
    };

    updateClock();
    setInterval(updateClock, 1000);

    if (celebrateBtn) {
      celebrateBtn.addEventListener('click', () => triggerGrandCelebration(true));
    }
    if (toastBtn) {
      toastBtn.addEventListener('click', () => {
        fireConfettiBurst();
        if (window.GalaAudio) window.GalaAudio.playChime(1.0);
        if (window.showToast) window.showToast('Cheers to a radiant, unforgettable 2027! 🥂');
      });
    }
  }

  /* -------------------------------------------------------------------
     5. Journey Section — Scroll-Driven 3D Star Tunnel
     ------------------------------------------------------------------- */
  function initJourneyTunnel() {
    const section = document.getElementById('journey');
    const pin = document.getElementById('journey-pin');
    const wishes = Array.from(document.querySelectorAll('.journey-wish'));
    const fill = document.getElementById('journey-track-fill');
    const counter = document.getElementById('journey-step-counter');

    if (!section || !pin || wishes.length === 0) return;

    if (reducedMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      document.body.classList.add('journey-stacked');
      return;
    }

    const total = wishes.length;
    let currentIdx = -1;

    const setStep = (idx) => {
      if (idx === currentIdx) return;
      currentIdx = idx;
      wishes.forEach((w, i) => w.classList.toggle('is-active', i === idx));
      if (fill) fill.style.width = `${((idx + 1) / total) * 100}%`;
      if (counter) counter.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    };

    setStep(0);

    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.4,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const p = self.progress;
        const idx = Math.min(total - 1, Math.floor(p * total));
        setStep(idx);

        // Smooth fade in/out of the 3D star tunnel
        const edgeFade = Math.min(1, p * 8, (1 - p) * 8);
        if (window.GalaScene && typeof window.GalaScene.setTunnelState === 'function') {
          window.GalaScene.setTunnelState(edgeFade, p);
        }
      },
      onLeave: () => {
        if (window.GalaScene) window.GalaScene.setTunnelState(0, 1);
      },
      onLeaveBack: () => {
        if (window.GalaScene) window.GalaScene.setTunnelState(0, 0);
      }
    });

    // Keep ScrollTrigger offsets accurate whenever layout height changes (e.g. midnight banner reveal)
    if ('ResizeObserver' in window) {
      const mainEl = document.getElementById('main-content');
      if (mainEl) {
        let refreshTimer = null;
        let lastH = mainEl.offsetHeight;
        const ro = new ResizeObserver(() => {
          if (Math.abs(mainEl.offsetHeight - lastH) > 8) {
            lastH = mainEl.offsetHeight;
            if (refreshTimer) clearTimeout(refreshTimer);
            refreshTimer = setTimeout(() => {
              if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
            }, 120);
          }
        });
        ro.observe(mainEl);
      }
    }
  }

  /* -------------------------------------------------------------------
     6. 3D Tilt Wish Cards with Glare & Claim Sparkles
     ------------------------------------------------------------------- */
  function initWishCards() {
    document.querySelectorAll('.tilt-card').forEach((card) => {
      if (!isTouch && !reducedMotion) {
        card.addEventListener('mousemove', (e) => {
          const r = card.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          const rx = ((y / r.height) - 0.5) * -14;
          const ry = ((x / r.width) - 0.5) * 16;
          card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(8px)`;
          card.style.setProperty('--mx', `${(x / r.width) * 100}%`);
          card.style.setProperty('--my', `${(y / r.height) * 100}%`);
        });
        card.addEventListener('mouseleave', () => {
          card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
        });
      }

      const btn = card.querySelector('.wish-claim-btn');
      if (btn) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const title = card.dataset.wishTitle || 'Blessing';
          btn.classList.add('is-claimed');
          btn.innerHTML = `Claimed for 2027 <span>✓</span>`;
          if (window.GalaAudio) window.GalaAudio.playChime(0.8);
          if (window.FireworksEngine) {
            const r = btn.getBoundingClientRect();
            const palMap = { Success: 'sapphire', Health: 'emerald', Love: 'ruby', Prosperity: 'gold' };
            window.FireworksEngine.burstAt(r.left + r.width / 2, r.top, {
              palette: palMap[title] || 'gold',
              count: 34,
              speed: 0.72,
              silent: true
            });
          }
          if (window.showToast) window.showToast(`May ${title} shine upon you all through 2027 ✨`);
        });
      }
    });
  }

  /* -------------------------------------------------------------------
     7. Finale Section ("Happy New Year" Fireworks Trigger)
     ------------------------------------------------------------------- */
  function initFinale() {
    const finale = document.getElementById('finale');
    const replayBtn = document.getElementById('replay-finale-btn');
    if (!finale) return;

    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        if (window.FireworksEngine) window.FireworksEngine.launchFinaleMessage();
        if (window.showToast) window.showToast('Happy New Year 2027 lighting up the sky ✨');
      });
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && window.FireworksEngine && !window.FireworksEngine.hasPlayedFinale) {
            setTimeout(() => window.FireworksEngine.launchFinaleMessage(), 380);
          }
        });
      }, { threshold: 0.42 });
      observer.observe(finale);
    }
  }

  /* -------------------------------------------------------------------
     8. Click/Tap Anywhere Fireworks (2D + 3D)
     ------------------------------------------------------------------- */
  function initTapFireworks() {
    document.addEventListener('pointerdown', (e) => {
      // Ignore interactions with controls/inputs/cards/lanterns
      if (e.target.closest('button, a, input, textarea, select, label, .sky-lantern, .glass-panel, .site-header, .mobile-drawer, .preloader')) {
        return;
      }
      if (window.FireworksEngine) {
        window.FireworksEngine.burstAt(e.clientX, e.clientY, { audioIntensity: 0.78 });
      }
      if (window.GalaScene) {
        window.GalaScene.spawn3DFirework(e.clientX, e.clientY);
      }
    });
  }

  /* -------------------------------------------------------------------
     9. Desktop Magnetic Buttons & Glowing Cursor Trail
     ------------------------------------------------------------------- */
  function initCursorAndMagnetics() {
    if (isTouch || reducedMotion) return;

    document.body.classList.add('has-custom-cursor');
    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    const cCanvas = document.getElementById('cursor-canvas');
    const ctx = cCanvas ? cCanvas.getContext('2d') : null;

    let mouseX = -100, mouseY = -100;
    let ringX = -100, ringY = -100;
    const trail = [];

    const resize = () => {
      if (!cCanvas) return;
      cCanvas.width = window.innerWidth;
      cCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const jewelTrailColors = ['#f4d58d', '#fff6dc', '#f9a8d4', '#93c5fd', '#6ee7b7'];

    const spawnSparkle = (x, y, burst = false) => {
      const count = burst ? 7 : 1;
      for (let i = 0; i < count; i++) {
        const ang = burst ? (i / count) * Math.PI * 2 + Math.random() * 0.4 : Math.random() * Math.PI * 2;
        const spd = burst ? (1.2 + Math.random() * 1.8) : (0.25 + Math.random() * 0.65);
        trail.push({
          x: x + (Math.random() - 0.5) * (burst ? 4 : 8),
          y: y + (Math.random() - 0.5) * (burst ? 4 : 8),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (burst ? 0.15 : 0.35),
          life: 1,
          size: burst ? (3.6 + Math.random() * 2.8) : (2.6 + Math.random() * 3.0),
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.12,
          color: Math.random() > 0.2 ? jewelTrailColors[Math.floor(Math.random() * 2)] : jewelTrailColors[2 + Math.floor(Math.random() * 3)]
        });
      }
      while (trail.length > 56) trail.shift();
    };

    const drawSparkle = (x, y, r, rot, color, alpha) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      const inner = r * 0.26;
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(inner, -inner, r, 0);
      ctx.quadraticCurveTo(inner, inner, 0, r);
      ctx.quadraticCurveTo(-inner, inner, -r, 0);
      ctx.quadraticCurveTo(-inner, -inner, 0, -r);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      document.body.classList.add('cursor-visible');

      if (dot) {
        dot.style.left = `${mouseX}px`;
        dot.style.top = `${mouseY}px`;
      }

      if (Math.random() > 0.22) {
        spawnSparkle(mouseX, mouseY, false);
      }
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      document.body.classList.add('cursor-active');
      spawnSparkle(e.clientX, e.clientY, true);
    });
    window.addEventListener('pointerup', () => {
      document.body.classList.remove('cursor-active');
    });

    document.addEventListener('mouseleave', () => {
      document.body.classList.remove('cursor-visible');
    });

    // Hover ring expansion
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest('a, button, .wish-card, .sky-lantern, input, textarea, [role="radio"]')) {
        document.body.classList.add('cursor-hover');
      } else {
        document.body.classList.remove('cursor-hover');
      }
    });

    const tick = () => {
      ringX += (mouseX - ringX) * 0.14;
      ringY += (mouseY - ringY) * 0.14;
      if (ring) {
        ring.style.left = `${ringX}px`;
        ring.style.top = `${ringY}px`;
      }

      if (ctx && cCanvas) {
        ctx.clearRect(0, 0, cCanvas.width, cCanvas.height);
        for (let i = trail.length - 1; i >= 0; i--) {
          const p = trail[i];
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vrot;
          p.life -= 0.03;
          if (p.life <= 0) {
            trail.splice(i, 1);
            continue;
          }
          drawSparkle(p.x, p.y, p.size * (0.45 + p.life * 0.65), p.rot, p.color, p.life * 0.9);
        }
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(tick);
    };
    tick();

    // Magnetic Buttons
    document.querySelectorAll('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = 'translate3d(0, 0, 0)';
      });
    });
  }

  /* -------------------------------------------------------------------
     10. Audio Toggle, Mobile Drawer & Active Chapter Indicator
     ------------------------------------------------------------------- */
  function initNavigationAndAudio() {
    // Sound toggle (OFF by default)
    const audioBtn = document.getElementById('audio-toggle');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        const isOn = window.GalaAudio ? window.GalaAudio.toggle() : false;
        audioBtn.setAttribute('aria-pressed', String(isOn));
        audioBtn.setAttribute('aria-label', isOn ? 'Mute celebration sound' : 'Turn celebration sound on');
        if (window.showToast) {
          window.showToast(isOn ? 'Gala music & firework sounds enabled 🎵' : 'Sound muted');
        }
      });
    }

    // Mobile drawer
    const menuBtn = document.getElementById('menu-toggle');
    const closeBtn = document.getElementById('menu-close');
    const drawer = document.getElementById('mobile-drawer');

    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', () => {
        drawer.classList.add('is-open');
        drawer.setAttribute('aria-hidden', 'false');
        menuBtn.setAttribute('aria-expanded', 'true');
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeMobileDrawer);

    // Active section observer for nav links & right chapter dots
    const sections = document.querySelectorAll('main section[id]');
    const dots = document.querySelectorAll('.chapter-dots a');
    const navLinks = document.querySelectorAll('.nav-links a');

    if ('IntersectionObserver' in window && sections.length) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          dots.forEach((d) => d.classList.toggle('active', d.dataset.section === id));
          navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
        });
      }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
      sections.forEach((s) => obs.observe(s));
    }
  }

  function closeMobileDrawer() {
    const drawer = document.getElementById('mobile-drawer');
    const menuBtn = document.getElementById('menu-toggle');
    if (drawer) {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
    }
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  /* -------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------- */
  function boot() {
    initScrollAndMotion();
    initNavigationAndAudio();
    initCountdown();
    initWishCards();
    initTapFireworks();
    initCursorAndMagnetics();
    initFinale();

    runPreloader(() => {
      initHeroEntrance();
      initJourneyTunnel();
      initScrollReveals();
      if (typeof ScrollTrigger !== 'undefined') {
        requestAnimationFrame(() => ScrollTrigger.refresh());
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
