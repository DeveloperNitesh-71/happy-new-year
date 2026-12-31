import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Check } from 'lucide-react';
import { emitCelebration } from '../utils/celebrationBus.js';
import { soundEngine } from '../audio/soundEngine.js';

const WISHES = [
  {
    id: 'dream',
    roman: '01',
    title: 'DREAM BIGGER',
    accent: '#c084fc',
    glow: 'rgba(168, 85, 247, 0.42)',
    orb: 'radial-gradient(circle, rgba(168,85,247,0.85), rgba(34,211,238,0.45), transparent 72%)',
    palette: 'dream',
    desc: 'Stretch your imagination past familiar borders. Chase visions that thrill you enough to reshape your horizon.',
    mantra: '“May your quietest daydreams become your brightest 2027 reality.”',
    emblem: (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <g className="emblem-orbit">
          <circle cx="60" cy="60" r="46" stroke="url(#gradDream1)" strokeWidth="1" strokeDasharray="6 6" />
          <circle cx="60" cy="14" r="3.5" fill="#67e8f9" />
          <circle cx="106" cy="60" r="2.5" fill="#c084fc" />
        </g>
        <g className="emblem-orbit-rev">
          <ellipse cx="60" cy="60" rx="34" ry="18" stroke="#67e8f9" strokeWidth="1" transform="rotate(-30 60 60)" opacity="0.8" />
          <ellipse cx="60" cy="60" rx="34" ry="18" stroke="#e879f9" strokeWidth="1" transform="rotate(30 60 60)" opacity="0.8" />
        </g>
        <path d="M60 32 L66 54 L88 60 L66 66 L60 88 L54 66 L32 60 L54 54 Z" fill="url(#gradDream1)" opacity="0.95" />
        <defs>
          <linearGradient id="gradDream1" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
            <stop stopColor="#67e8f9" />
            <stop offset="0.5" stopColor="#c084fc" />
            <stop offset="1" stopColor="#f472b6" />
          </linearGradient>
        </defs>
      </svg>
    ),
  },
  {
    id: 'live',
    roman: '02',
    title: 'LIVE BETTER',
    accent: '#f5d796',
    glow: 'rgba(245, 215, 150, 0.44)',
    orb: 'radial-gradient(circle, rgba(245,215,150,0.85), rgba(251,113,133,0.4), transparent 72%)',
    palette: 'live',
    desc: 'Savor slow mornings, deeper conversations, radiant health, and moments so vivid you never wish to rush them.',
    mantra: '“May grace, peace, and effortless warmth fill every season of 2027.”',
    emblem: (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <g className="emblem-orbit">
          <circle cx="60" cy="60" r="44" stroke="url(#gradLive)" strokeWidth="1.2" opacity="0.85" />
          <path d="M60 10 L60 22 M60 98 L60 110 M10 60 L22 60 M98 60 L110 60" stroke="#f5d796" strokeWidth="1.4" />
        </g>
        <g className="emblem-orbit-rev">
          <rect x="34" y="34" width="52" height="52" stroke="#fda4af" strokeWidth="0.9" transform="rotate(45 60 60)" opacity="0.7" />
        </g>
        <circle cx="60" cy="60" r="21" stroke="#fff0c4" strokeWidth="1.3" opacity="0.9" />
        <circle cx="60" cy="60" r="10" fill="url(#gradLive)" />
        <defs>
          <linearGradient id="gradLive" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff7d6" />
            <stop offset="0.55" stopColor="#f5d796" />
            <stop offset="1" stopColor="#fb7185" />
          </linearGradient>
        </defs>
      </svg>
    ),
  },
  {
    id: 'achieve',
    roman: '03',
    title: 'ACHIEVE MORE',
    accent: '#38bdf8',
    glow: 'rgba(236, 72, 153, 0.42)',
    orb: 'radial-gradient(circle, rgba(236,72,153,0.82), rgba(59,130,246,0.52), transparent 72%)',
    palette: 'achieve',
    desc: 'Turn bold ambition into undeniable momentum. Master your craft, break old ceilings, and celebrate every summit.',
    mantra: '“May your dedication compound into extraordinary triumphs in 2027.”',
    emblem: (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <g className="emblem-orbit">
          <polygon points="60,12 102,36 102,84 60,108 18,84 18,36" stroke="url(#gradAch)" strokeWidth="1.1" opacity="0.82" />
        </g>
        <g className="emblem-orbit-rev">
          <polygon points="60,24 90,78 30,78" stroke="#60a5fa" strokeWidth="1" opacity="0.8" />
        </g>
        <polygon points="60,30 78,60 60,90 42,60" fill="url(#gradAch)" opacity="0.95" />
        <line x1="60" y1="30" x2="60" y2="90" stroke="#ffffff" strokeWidth="0.9" opacity="0.7" />
        <defs>
          <linearGradient id="gradAch" x1="18" y1="12" x2="102" y2="108" gradientUnits="userSpaceOnUse">
            <stop stopColor="#22d3ee" />
            <stop offset="0.5" stopColor="#3b82f6" />
            <stop offset="1" stopColor="#ff2e93" />
          </linearGradient>
        </defs>
      </svg>
    ),
  },
];

function WishCard({ wish, index, sealed, onSeal, reducedMotion }) {
  const cardRef = useRef(null);
  const spotRef = useRef(null);

  const handleMove = (e) => {
    if (reducedMotion || !cardRef.current) return;
    if (window.matchMedia('(hover: none)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 18;
    const rotX = (0.5 - py) * 16;

    cardRef.current.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(12px)`;
    if (spotRef.current) {
      spotRef.current.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, ${wish.glow}, transparent 62%)`;
    }
  };

  const handleLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px)';
  };

  const handleClick = (e) => {
    e.stopPropagation();
    const rect = cardRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? rect.top + rect.height * 0.3 : window.innerHeight / 2;

    onSeal(wish.id);
    soundEngine.playChime(index === 0 ? 587.33 : index === 1 ? 739.99 : 880, 0.2);
    emitCelebration('fire', { x: cx, y: cy, palette: wish.palette, style: 'double', power: 1.15, instant: true });
    emitCelebration('confetti', { count: 48, x: cx, y: cy });
  };

  return (
    <motion.div
      className="wish-card-outer"
      initial={{ opacity: 0, y: 56 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.9, delay: index * 0.14, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        ref={cardRef}
        className="wish-card"
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleClick(e);
        }}
        onMouseMove={handleMove}
        onMouseEnter={() => soundEngine.playHover()}
        onMouseLeave={handleLeave}
        data-cursor={sealed ? 'REFIRE' : 'WISH'}
        style={{
          '--wish-accent': wish.accent,
          '--wish-glow': wish.glow,
          transition: 'transform 0.22s ease-out, box-shadow 0.4s ease, border-color 0.4s ease',
        }}
      >
        <div className="wish-card-bg-orb" style={{ background: wish.orb }} aria-hidden="true" />
        <div ref={spotRef} className="wish-card-spotlight" aria-hidden="true" />
        <div className="wish-card-border-glow" aria-hidden="true" />

        <div className="wish-card-top">
          <span className="wish-roman">WISH {wish.roman}</span>
          <span className={`wish-sealed-badge ${sealed ? 'active' : ''}`}>
            {sealed ? (
              <>
                <Check size={11} /> Sealed
              </>
            ) : (
              <>
                <Sparkles size={11} /> Tap To Seal
              </>
            )}
          </span>
        </div>

        <div className="wish-emblem">{wish.emblem}</div>

        <div className="wish-card-body">
          <h3 className="wish-title">{wish.title}</h3>
          <p className="wish-desc">{wish.desc}</p>

          <AnimatePresence>
            {sealed && (
              <motion.div
                className="wish-mantra"
                initial={{ opacity: 0, height: 0, y: 10 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                {wish.mantra}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="wish-card-cta">
          <Sparkles size={13} />
          <span>{sealed ? 'Ignite This Wish Again' : 'Seal Wish Into 2027'}</span>
        </div>
      </div>
    </motion.div>
  );
}

export default function WishesSection({ reducedMotion }) {
  const [sealedIds, setSealedIds] = useState({});

  const handleSeal = (id) => {
    setSealedIds((prev) => ({ ...prev, [id]: true }));
  };

  const countSealed = Object.keys(sealedIds).length;

  return (
    <section
      id="wishes"
      className="stage-section wishes-section"
      aria-label="Three Wishes for 2027"
    >
      <div className="section-inner">
        <motion.div
          className="section-header"
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="eyebrow">Chapter 04 · Three Wishes</span>
          <h2 className="section-title gold-metallic-text">Intentions Forged In Light</h2>
          <p className="section-subtitle">
            Select each crystal monolith to seal your intention for the coming year and trigger a
            custom constellation burst.{' '}
            {countSealed > 0 && (
              <strong style={{ color: '#f5d796' }}>({countSealed}/3 wishes sealed)</strong>
            )}
          </p>
        </motion.div>

        <div className="wishes-grid">
          {WISHES.map((w, idx) => (
            <WishCard
              key={w.id}
              wish={w}
              index={idx}
              sealed={Boolean(sealedIds[w.id])}
              onSeal={handleSeal}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
