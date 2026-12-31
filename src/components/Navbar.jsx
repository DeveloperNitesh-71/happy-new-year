import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Volume2, VolumeX, Menu, X } from 'lucide-react';
import { emitCelebration } from '../utils/celebrationBus.js';
import { soundEngine } from '../audio/soundEngine.js';

const CHAPTERS = [
  { id: 'intro', label: 'Intro' },
  { id: 'celebration', label: 'Sky' },
  { id: 'beginnings', label: 'Vision' },
  { id: 'wishes', label: 'Wishes' },
  { id: 'finale', label: 'Finale' },
];

export default function Navbar({ activeSection, onNavigate, soundOn, onToggleSound }) {
  const [menuOpen, setMenuOpen] = useState(false);

  // Prevent background scrolling while mobile menu drawer is open
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const handleNav = (id) => {
    soundEngine.playHover();
    setMenuOpen(false);
    onNavigate(id);
  };

  const handleQuickBurst = () => {
    soundEngine.playChime(880, 0.14);
    emitCelebration('salvo', { count: 3, palette: 'royal', style: 'mix' });
  };

  return (
    <>
      <header className="luxury-nav-shell">
        <motion.nav
          className="luxury-nav"
          initial={{ y: -32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Primary navigation"
        >
        <button className="nav-brand" onClick={() => handleNav('intro')} data-cursor="TOP">
          <span className="nav-brand-gem" aria-hidden="true">✦</span>
          <span>NEW YEAR 2027</span>
        </button>

        <ul className="nav-links">
          {CHAPTERS.map((ch) => {
            const active = activeSection === ch.id;
            return (
              <li key={ch.id}>
                <button
                  className={`nav-link-btn ${active ? 'active' : ''}`}
                  onClick={() => handleNav(ch.id)}
                  onMouseEnter={() => soundEngine.playHover()}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="nav-link-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    />
                  )}
                  {ch.label}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="nav-actions">
          <button
            className="nav-icon-btn"
            onClick={handleQuickBurst}
            aria-label="Launch fireworks burst"
            data-cursor="FIRE"
          >
            <Sparkles size={14} />
            <span className="label-text">Ignite</span>
          </button>

          <button
            className={`nav-icon-btn ${soundOn ? 'active' : ''}`}
            onClick={onToggleSound}
            aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
            aria-pressed={soundOn}
            data-cursor="AUDIO"
          >
            {soundOn ? (
              <>
                <Volume2 size={14} />
                <span className={`eq-bars playing`} aria-hidden="true">
                  <span className="eq-bar" />
                  <span className="eq-bar" />
                  <span className="eq-bar" />
                  <span className="eq-bar" />
                </span>
              </>
            ) : (
              <>
                <VolumeX size={14} />
                <span className="label-text">Sound</span>
              </>
            )}
          </button>

          <button
            className="nav-mobile-toggle"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
        </motion.nav>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="mobile-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            {CHAPTERS.map((ch, idx) => {
              const active = activeSection === ch.id;
              return (
                <motion.button
                  key={ch.id}
                  className={`mobile-drawer-btn ${active ? 'active' : ''}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  onClick={() => handleNav(ch.id)}
                >
                  <span className="mobile-drawer-index">{String(idx + 1).padStart(2, '0')}</span>
                  <span>{ch.label}</span>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
