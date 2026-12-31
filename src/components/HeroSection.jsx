import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Sparkles, ArrowDown } from 'lucide-react';
import MagneticButton from './MagneticButton.jsx';
import { emitCelebration } from '../utils/celebrationBus.js';
import { soundEngine } from '../audio/soundEngine.js';

function useNewYearCountdown() {
  const [text, setText] = useState('COUNTING TO 2027');

  useEffect(() => {
    const update = () => {
      const target = new Date(2027, 0, 1, 0, 0, 0).getTime();
      const diff = target - Date.now();
      if (diff <= 0) {
        setText('WELCOME TO 2027 · CELEBRATE');
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      const pad = (n) => String(n).padStart(2, '0');
      setText(
        d > 0
          ? `${d}D ${pad(h)}H ${pad(m)}M ${pad(s)}S TO 2027`
          : `${pad(h)}:${pad(m)}:${pad(s)} TO MIDNIGHT 2027`
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return text;
}

const HEADLINE_WORDS = ['HAPPY', 'NEW', 'YEAR'];

export default function HeroSection({ ready, onExplore, reducedMotion }) {
  const sectionRef = useRef(null);
  const countdown = useNewYearCountdown();

  useEffect(() => {
    if (!ready || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      const chars = sectionRef.current.querySelectorAll('.hero-char');
      if (reducedMotion) {
        gsap.set(chars, { opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' });
        gsap.set('.hero-fade', { opacity: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        chars,
        { opacity: 0, y: 42, rotateX: -72, filter: 'blur(8px)' },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          filter: 'blur(0px)',
          duration: 1.05,
          stagger: 0.045,
          ease: 'power4.out',
          delay: 0.15,
        }
      );

      gsap.fromTo(
        '.hero-fade',
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 1, stagger: 0.12, ease: 'power3.out', delay: 0.5 }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [ready, reducedMotion]);

  const handleIgnite = (e) => {
    e.stopPropagation();
    soundEngine.playFinaleSwell();
    emitCelebration('salvo', { count: 6, palette: 'royal', style: 'mix' });
    emitCelebration('confetti', { count: 75 });
  };

  return (
    <section
      id="intro"
      ref={sectionRef}
      className="stage-section hero-section"
      aria-label="Grand Introduction — Happy New Year 2027"
    >
      <div className="hero-top-meta">
        <div className="hero-fade hero-countdown-pill">
          <span className="hero-pulse-dot" aria-hidden="true" />
          <span>{countdown}</span>
        </div>

        <div className="hero-title-wrap">
          <p className="hero-fade hero-edition-tag">2027 · CELESTIAL EDITION</p>
          <h1 className="hero-happy chrome-text" aria-label="Happy New Year 2027">
            {HEADLINE_WORDS.map((word) => (
              <span key={word} className="word-group" aria-hidden="true">
                {word.split('').map((ch, idx) => (
                  <span key={`${word}-${idx}`} className="hero-char">
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <div className="hero-fade hero-year-pill-label" aria-hidden="true">
            <span className="hero-hairline" />
            <span className="gold-metallic-text">WELCOME TO 2027</span>
            <span className="hero-hairline" />
          </div>
        </div>
      </div>

      {/* Generous clear stage framing the real extruded beveled 3D metallic "2027" sculpture */}
      <div className="hero-center-spacer" aria-hidden="true" />

      <div className="hero-bottom-deck">
        <p className="hero-fade hero-tagline">
          Step into a luminous new chapter forged in stardust, liquid chrome, and infinite promise.
        </p>

        <div className="hero-fade hero-actions">
          <MagneticButton
            className="btn-luxury btn-primary"
            onClick={handleIgnite}
            cursorLabel="IGNITE"
          >
            <Sparkles size={15} />
            Ignite 2027
          </MagneticButton>

          <MagneticButton
            className="btn-luxury btn-glass"
            onClick={(e) => {
              e.stopPropagation();
              onExplore?.();
            }}
            cursorLabel="SCROLL"
          >
            Explore Experience
            <ArrowDown size={15} />
          </MagneticButton>
        </div>

        <div className="hero-fade scroll-cue" aria-hidden="true">
          <span>Scroll To Journey</span>
          <div className="scroll-cue-line" />
        </div>
      </div>
    </section>
  );
}
