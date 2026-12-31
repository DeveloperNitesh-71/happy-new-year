import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Flame, Rainbow, PartyPopper, Play, Pause } from 'lucide-react';
import { emitCelebration, onCelebration } from '../utils/celebrationBus.js';
import { soundEngine } from '../audio/soundEngine.js';

export default function CelebrationSection() {
  const [autoShow, setAutoShow] = useState(false);
  const [stats, setStats] = useState({ bursts: 0, sparks: 0 });

  useEffect(() => {
    const unsub = onCelebration('telemetry', ({ bursts, sparks }) => {
      setStats({ bursts, sparks });
    });
    return unsub;
  }, []);

  useEffect(() => {
    emitCelebration('autoShow', { active: autoShow });
    return () => emitCelebration('autoShow', { active: false });
  }, [autoShow]);

  const fireSalvo = (e) => {
    e.stopPropagation();
    soundEngine.playChime(659.25, 0.14);
    emitCelebration('salvo', { count: 6, palette: 'royal', style: 'mix' });
  };

  const fireWillow = (e) => {
    e.stopPropagation();
    soundEngine.playChime(587.33, 0.14);
    emitCelebration('salvo', { count: 4, palette: 'gold', style: 'willow' });
  };

  const firePrism = (e) => {
    e.stopPropagation();
    soundEngine.playChime(880, 0.14);
    emitCelebration('salvo', { count: 5, palette: 'prism', style: 'ring' });
  };

  const fireConfetti = (e) => {
    e.stopPropagation();
    emitCelebration('confetti', { count: 130 });
  };

  const toggleAuto = (e) => {
    e.stopPropagation();
    soundEngine.playHover();
    setAutoShow((prev) => !prev);
  };

  return (
    <section
      id="celebration"
      className="stage-section celebration-section"
      aria-label="The Celebration — Interactive Fireworks"
    >
      <motion.div
        className="section-header"
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="eyebrow">Chapter 02 · The Celebration</span>
        <h2 className="section-title chrome-text">Command The Midnight Sky</h2>
        <p className="section-subtitle">
          Paint the horizon with golden willows, prismatic rings, and cascading foil confetti.
          Click anywhere across the sky to launch custom fireworks in real time.
        </p>
      </motion.div>

      <div className="sky-tap-zone" aria-hidden="true">
        <div className="sky-hint-badge">
          <Sparkles size={13} />
          Click Anywhere In The Sky To Detonate
        </div>
      </div>

      <motion.div
        className="celebration-console glass-panel"
        initial={{ opacity: 0, y: 42 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="console-buttons">
          <button
            className="console-action-btn"
            onClick={fireSalvo}
            onMouseEnter={() => soundEngine.playHover()}
            data-cursor="BURST"
          >
            <Flame size={18} color="#f5d796" />
            <span>Launch Burst</span>
          </button>

          <button
            className="console-action-btn"
            onClick={fireWillow}
            onMouseEnter={() => soundEngine.playHover()}
            data-cursor="GOLD"
          >
            <Sparkles size={18} color="#ffd166" />
            <span>Golden Willow</span>
          </button>

          <button
            className="console-action-btn"
            onClick={firePrism}
            onMouseEnter={() => soundEngine.playHover()}
            data-cursor="PRISM"
          >
            <Rainbow size={18} color="#67e8f9" />
            <span>Prism Rings</span>
          </button>

          <button
            className="console-action-btn"
            onClick={fireConfetti}
            onMouseEnter={() => soundEngine.playHover()}
            data-cursor="BURST"
          >
            <PartyPopper size={18} color="#f9a8d4" />
            <span>Confetti Storm</span>
          </button>

          <button
            className={`console-action-btn ${autoShow ? 'active' : ''}`}
            onClick={toggleAuto}
            onMouseEnter={() => soundEngine.playHover()}
            aria-pressed={autoShow}
            data-cursor={autoShow ? 'PAUSE' : 'SHOW'}
          >
            {autoShow ? <Pause size={18} color="#67e8f9" /> : <Play size={18} color="#c4b5fd" />}
            <span>{autoShow ? 'Auto-Show On' : 'Auto-Show'}</span>
          </button>
        </div>

        <div className="console-telemetry">
          <div className="telemetry-group">
            <div className="telemetry-item">
              <span className="telemetry-label">Detonations</span>
              <span className="telemetry-value">{String(stats.bursts).padStart(3, '0')}</span>
            </div>
            <div className="telemetry-item">
              <span className="telemetry-label">Live Sparks</span>
              <span className="telemetry-value" style={{ color: '#67e8f9' }}>
                {String(stats.sparks).padStart(4, '0')}
              </span>
            </div>
            <div className="telemetry-item">
              <span className="telemetry-label">Symphony Mode</span>
              <span className="telemetry-value" style={{ color: autoShow ? '#f9a8d4' : '#e2e8f0' }}>
                {autoShow ? 'CHOREOGRAPHED' : 'INTERACTIVE'}
              </span>
            </div>
          </div>

          <span className="telemetry-label" style={{ color: 'rgba(245,215,150,0.72)' }}>
            Tip: Tap or double-tap the sky for fireworks
          </span>
        </div>
      </motion.div>
    </section>
  );
}
