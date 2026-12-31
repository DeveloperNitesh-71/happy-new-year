import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RotateCcw, Share2, Check } from 'lucide-react';
import MagneticButton from './MagneticButton.jsx';
import { emitCelebration } from '../utils/celebrationBus.js';
import { soundEngine } from '../audio/soundEngine.js';

export default function FinaleSection({ onReplay }) {
  const sectionRef = useRef(null);
  const firedRef = useRef(false);
  const [copied, setCopied] = useState(false);

  // Trigger dramatic automatic Grand Finale cascade once the visitor arrives
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !firedRef.current) {
            firedRef.current = true;
            emitCelebration('finale');
          }
        });
      },
      { threshold: 0.38 }
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleGrandSalute = (e) => {
    e.stopPropagation();
    emitCelebration('finale');
  };

  const handleCopyGreeting = async (e) => {
    e.stopPropagation();
    soundEngine.playChime(1046.5, 0.14);
    try {
      await navigator.clipboard.writeText(
        'Happy New Year 2027! May this year bring you bolder dreams, radiant days, and unforgettable triumphs. ✨'
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <section
      id="finale"
      ref={sectionRef}
      className="stage-section finale-section"
      aria-label="Final Celebration — Make 2027 Unforgettable"
    >
      <div className="section-inner">
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="eyebrow">Chapter 05 · Grand Finale</span>

          <h2 className="finale-headline">
            <span className="finale-line-top chrome-text light-sweep" data-text="MAKE 2027">
              MAKE 2027
            </span>
            <span className="finale-line-main gold-metallic-text light-sweep" data-text="UNFORGETTABLE.">
              UNFORGETTABLE.
            </span>
          </h2>

          <p className="finale-message">
            Happy New Year 2027. May every sunrise invite wonder, every leap carry courage, and
            every memory shine brighter than the midnight sky tonight.
          </p>

          <div className="finale-actions">
            <MagneticButton
              className="btn-luxury btn-primary"
              onClick={handleGrandSalute}
              cursorLabel="FINALE"
            >
              <Sparkles size={15} />
              Grand Finale Salute
            </MagneticButton>

            <MagneticButton
              className="btn-luxury btn-iridescent"
              onClick={handleCopyGreeting}
              cursorLabel="SHARE"
            >
              {copied ? <Check size={15} /> : <Share2 size={15} />}
              {copied ? 'Greeting Copied' : 'Copy 2027 Greeting'}
            </MagneticButton>

            <MagneticButton
              className="btn-luxury btn-glass"
              onClick={(e) => {
                e.stopPropagation();
                onReplay?.();
              }}
              cursorLabel="REPLAY"
            >
              <RotateCcw size={15} />
              Replay Journey
            </MagneticButton>
          </div>
        </motion.div>

        <footer className="luxury-footer">
          <span>✦ New Year 2027 Edition</span>
          <span>Happy New Year · 2027</span>
          <span>Crafted With WebGL, Motion &amp; Light</span>
        </footer>
      </div>

      <AnimatePresence>
        {copied && (
          <motion.div
            className="finale-toast"
            initial={{ opacity: 0, y: 24, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 18, x: '-50%' }}
            role="status"
          >
            ✦ 2027 Wish Copied To Clipboard
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
