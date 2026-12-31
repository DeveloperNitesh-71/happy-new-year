import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Preloader({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let current = 0;
    const timer = setInterval(() => {
      const bump = current < 65 ? 4 + Math.random() * 6 : 2.5 + Math.random() * 4.5;
      current = Math.min(100, current + bump);
      setProgress(Math.floor(current));
      if (current >= 100) {
        clearInterval(timer);
        setTimeout(() => {
          setDone(true);
          onComplete?.();
        }, 380);
      }
    }, 52);

    return () => clearInterval(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="preloader-overlay"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.06,
            filter: 'blur(12px)',
            transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
          }}
          role="status"
          aria-live="polite"
          aria-label="Loading New Year 2027"
        >
          <div className="preloader-ring" />
          <div className="preloader-ring preloader-ring-inner" />

          <motion.span
            className="eyebrow"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            style={{ position: 'relative', zIndex: 2 }}
          >
            Entering The Celebration
          </motion.span>

          <div className="preloader-year-stack" aria-hidden="true">
            <div className="preloader-year-stroke">2027</div>
            <div
              className="preloader-year-fill"
              style={{ clipPath: `inset(${100 - progress}% 0 0 0)` }}
            >
              2027
            </div>
          </div>

          <div className="preloader-bar">
            <div className="preloader-bar-fill" style={{ width: `${progress}%` }} />
          </div>

          <div className="preloader-meta">
            <span>New Year 2027</span>
            <span>{String(progress).padStart(3, '0')}%</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
