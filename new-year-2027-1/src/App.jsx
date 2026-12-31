import React, { useCallback, useEffect, useRef, useState, Suspense, lazy } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import Preloader from './components/Preloader.jsx';
import Navbar from './components/Navbar.jsx';
import CustomCursor from './components/CustomCursor.jsx';
import FireworksOverlay from './components/FireworksOverlay.jsx';
import HeroSection from './components/HeroSection.jsx';
import CelebrationSection from './components/CelebrationSection.jsx';
import BeginningsSection from './components/BeginningsSection.jsx';
import WishesSection from './components/WishesSection.jsx';
import FinaleSection from './components/FinaleSection.jsx';

import { emitCelebration } from './utils/celebrationBus.js';
import { soundEngine } from './audio/soundEngine.js';

gsap.registerPlugin(ScrollTrigger);

// Lazy-load heavy WebGL 3D universe for fast initial shell render
const Scene3D = lazy(() => import('./components/Scene3D.jsx'));

const SECTION_IDS = ['intro', 'celebration', 'beginnings', 'wishes', 'finale'];

const SECTION_SPOTLIGHT_COLORS = {
  intro: 'rgba(124, 58, 237, 0.22)',
  celebration: 'rgba(236, 72, 153, 0.22)',
  beginnings: 'rgba(34, 211, 238, 0.2)',
  wishes: 'rgba(245, 215, 150, 0.18)',
  finale: 'rgba(168, 85, 247, 0.26)',
};

const CHAPTER_LABELS = {
  intro: '01 · Intro',
  celebration: '02 · Sky',
  beginnings: '03 · Vision',
  wishes: '04 · Wishes',
  finale: '05 · Finale',
};

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [activeSection, setActiveSection] = useState('intro');
  const [soundOn, setSoundOn] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isLowPower, setIsLowPower] = useState(() => {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    return (
      window.innerWidth <= 900 ||
      Boolean(coarse) ||
      Boolean(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
    );
  });

  const scrollProgressRef = useRef(0);
  const progressFillRef = useRef(null);
  const lenisRef = useRef(null);
  const spotlightRef = useRef(null);
  const activeSectionRef = useRef('intro');

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  // Detect reduced motion & mobile/low-power heuristic
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onMq = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onMq);

    const checkPower = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
      const lowPowerCheck =
        window.innerWidth <= 900 ||
        Boolean(coarse) ||
        Boolean(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
      setIsLowPower(lowPowerCheck);
    };
    checkPower();
    window.addEventListener('resize', checkPower, { passive: true });

    return () => {
      mq.removeEventListener?.('change', onMq);
      window.removeEventListener('resize', checkPower);
    };
  }, []);

  // Scroll sync: native OS momentum scroll on mobile/touch/reduced-motion, Lenis on desktop
  useEffect(() => {
    const updateProgressDom = (p) => {
      scrollProgressRef.current = p;
      if (progressFillRef.current) {
        progressFillRef.current.style.height = `${Math.max(6, p * 100)}%`;
      }
    };

    if (reducedMotion || isLowPower) {
      let ticking = false;
      const onScrollNative = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const doc = document.documentElement;
          const max = Math.max(1, doc.scrollHeight - window.innerHeight);
          const p = Math.min(1, Math.max(0, window.scrollY / max));
          updateProgressDom(p);
          ScrollTrigger.update();
          ticking = false;
        });
      };
      onScrollNative();
      window.addEventListener('scroll', onScrollNative, { passive: true });
      return () => window.removeEventListener('scroll', onScrollNative);
    }

    const lenis = new Lenis({
      duration: 1.35,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.92,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ({ progress }) => {
      updateProgressDom(progress);
      ScrollTrigger.update();
    });

    const raf = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion, isLowPower]);

  // Track active section for navbar highlight & ambient lighting mood
  useEffect(() => {
    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        let best = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) {
              best = entry;
            }
          }
        }
        if (best?.target?.id) {
          setActiveSection(best.target.id);
        }
      },
      { threshold: [0.25, 0.45, 0.65] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Mouse-following ambient colored spotlight (desktop only)
  useEffect(() => {
    if (reducedMotion || isLowPower) return;
    const onMove = (e) => {
      if (!spotlightRef.current) return;
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      const color = SECTION_SPOTLIGHT_COLORS[activeSectionRef.current] || SECTION_SPOTLIGHT_COLORS.intro;
      spotlightRef.current.style.background = `radial-gradient(640px circle at ${x}% ${y}%, ${color}, transparent 68%)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion, isLowPower]);

  // Opening celebratory salvo shortly after preloader dissolves
  const handleLoaded = useCallback(() => {
    setLoaded(true);
    setTimeout(() => {
      emitCelebration('salvo', { count: 3, palette: 'royal', style: 'double' });
    }, 650);
  }, []);

  const handleNavigate = useCallback((sectionId) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.45 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleToggleSound = useCallback(async () => {
    const next = await soundEngine.toggle();
    setSoundOn(next);
  }, []);

  // Click anywhere outside controls to launch an interactive firework right there!
  const handleGlobalClick = useCallback((e) => {
    const interactive = e.target?.closest?.('button, a, [role="button"], .celebration-console, .wish-card');
    if (interactive) return;
    const palettes = ['royal', 'gold', 'prism', 'dream', 'achieve'];
    const styles = ['chrysanthemum', 'double', 'ring', 'willow', 'prism'];
    const palette = palettes[Math.floor(Math.random() * palettes.length)];
    const style = styles[Math.floor(Math.random() * styles.length)];
    emitCelebration('fire', { x: e.clientX, y: e.clientY, palette, style, power: 1.08 });
  }, []);

  const handleGlobalDoubleClick = useCallback((e) => {
    const interactive = e.target?.closest?.('button, a, [role="button"], .celebration-console, .wish-card');
    if (interactive) return;
    [-90, 0, 90].forEach((offset, i) => {
      setTimeout(() => {
        emitCelebration('fire', {
          x: Math.min(window.innerWidth - 60, Math.max(60, e.clientX + offset)),
          y: Math.min(window.innerHeight - 80, Math.max(80, e.clientY - i * 24)),
          palette: i === 1 ? 'gold' : 'prism',
          style: i === 1 ? 'willow' : 'ring',
          power: 1.18,
          instant: true,
        });
      }, i * 110);
    });
  }, []);

  return (
    <div
      className="nocturne-root"
      onClick={handleGlobalClick}
      onDoubleClick={handleGlobalDoubleClick}
    >
      {/* Preloader Curtain */}
      <Preloader onComplete={handleLoaded} />

      {/* Custom Magnetic Cursor (desktop fine pointers) */}
      <CustomCursor reducedMotion={reducedMotion} />

      {/* Persistent 3D WebGL Universe */}
      <Suspense fallback={null}>
        <Scene3D
          scrollProgressRef={scrollProgressRef}
          reducedMotion={reducedMotion}
          isLowPower={isLowPower}
        />
      </Suspense>

      {/* Atmospheric Post Layers (skipped on mobile/low-power for 60fps) */}
      {!isLowPower && <div ref={spotlightRef} className="ambient-spotlight" aria-hidden="true" />}
      {!isLowPower && <div className="film-grain" aria-hidden="true" />}
      <div className="vignette-layer" aria-hidden="true" />

      {/* Interactive High-DPI Fireworks, Spark Trails & Foil Confetti Canvas */}
      <FireworksOverlay reducedMotion={reducedMotion} isLowPower={isLowPower} />

      {/* Minimal Floating Luxury Navigation */}
      <Navbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
      />

      {/* Vertical Right-Edge Scroll Progress Rail */}
      <aside className="progress-rail" aria-hidden="true">
        <div className="progress-track">
          <div
            ref={progressFillRef}
            className="progress-fill"
            style={{ height: '6%' }}
          />
        </div>
        <span className="progress-chapter-label">{CHAPTER_LABELS[activeSection]}</span>
      </aside>

      {/* Seamless 5-Chapter Cinematic Scroll Experience */}
      <main className="experience-shell">
        <HeroSection
          ready={loaded}
          onExplore={() => handleNavigate('celebration')}
          reducedMotion={reducedMotion}
        />

        <CelebrationSection />

        <BeginningsSection reducedMotion={reducedMotion} />

        <WishesSection reducedMotion={reducedMotion} />

        <FinaleSection onReplay={() => handleNavigate('intro')} />
      </main>
    </div>
  );
}
