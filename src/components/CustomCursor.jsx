import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function CustomCursor({ reducedMotion = false }) {
  const starRef = useRef(null);
  const ringRef = useRef(null);
  const rippleLayerRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    setEnabled(true);
    document.body.classList.add('custom-cursor-active');

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let lastX = mx;
    let lastY = my;
    let angle = 0;
    let pressed = false;
    let rafId;
    let visible = false;

    const labelEl = () => ringRef.current?.querySelector('.cursor-label');

    const updateVisibility = (show) => {
      if (visible === show) return;
      visible = show;
      const op = show ? '1' : '0';
      if (starRef.current) starRef.current.style.opacity = op;
      if (ringRef.current) ringRef.current.style.opacity = op;
    };

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      updateVisibility(true);

      const target = e.target;
      const labeled = target?.closest?.('[data-cursor]');
      const interactive = target?.closest?.('button, a, [role="button"]');
      const ring = ringRef.current;
      const lbl = labelEl();

      if (ring) {
        if (labeled) {
          const text = labeled.getAttribute('data-cursor') || '';
          ring.classList.add('hovering', 'labeled');
          if (lbl) lbl.textContent = text;
        } else if (interactive) {
          ring.classList.add('hovering');
          ring.classList.remove('labeled');
          if (lbl) lbl.textContent = '';
        } else {
          ring.classList.remove('hovering', 'labeled');
          if (lbl) lbl.textContent = '';
        }
      }
    };

    const onLeave = () => updateVisibility(false);

    const onDown = (e) => {
      pressed = true;
      starRef.current?.classList.add('pressed');
      ringRef.current?.classList.add('pressed');

      // Spawn a crisp expanding golden click ripple
      if (rippleLayerRef.current) {
        const rip = document.createElement('span');
        rip.className = 'cursor-click-ripple';
        rip.style.left = `${e.clientX}px`;
        rip.style.top = `${e.clientY}px`;
        rippleLayerRef.current.appendChild(rip);
        setTimeout(() => rip.remove(), 650);
      }
    };

    const onUp = () => {
      pressed = false;
      starRef.current?.classList.remove('pressed');
      ringRef.current?.classList.remove('pressed');
    };

    const tick = () => {
      const vx = mx - lastX;
      const vy = my - lastY;
      lastX = mx;
      lastY = my;

      const speed = Math.min(24, Math.hypot(vx, vy));
      // Gentle living spin that accelerates slightly when sweeping fast
      angle += 0.55 + speed * 0.14;

      rx += (mx - rx) * 0.15;
      ry += (my - ry) * 0.15;

      const scaleStar = pressed ? 0.72 : 1 + speed * 0.008;

      if (starRef.current) {
        starRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0) rotate(${angle}deg) scale(${scaleStar})`;
      }

      if (ringRef.current) {
        const stretch = 1 + Math.min(0.18, speed * 0.006);
        const moveAngle = speed > 0.6 ? Math.atan2(vy, vx) * (180 / Math.PI) : 0;
        const isLabeled = ringRef.current.classList.contains('labeled');
        ringRef.current.style.transform = isLabeled
          ? `translate3d(${rx}px, ${ry}px, 0)`
          : `translate3d(${rx}px, ${ry}px, 0) rotate(${moveAngle}deg) scaleX(${stretch})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (!enabled) return null;

  return createPortal(
    <>
      <div ref={rippleLayerRef} className="cursor-ripple-layer" aria-hidden="true" />

      {/* Center rotating four-point celestial star */}
      <div ref={starRef} className="cursor-star" style={{ opacity: 0 }} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M12 1.5 L14.1 9.9 L22.5 12 L14.1 14.1 L12 22.5 L9.9 14.1 L1.5 12 L9.9 9.9 Z"
            fill="url(#cursorStarGrad)"
          />
          <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
          <defs>
            <linearGradient id="cursorStarGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff7d6" />
              <stop offset="50%" stopColor="#f5d796" />
              <stop offset="100%" stopColor="#67e8f9" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Trailing precision astrolabe ring / magnetic action lens */}
      <div ref={ringRef} className="cursor-ring" style={{ opacity: 0 }} aria-hidden="true">
        <span className="cursor-tick t-top" />
        <span className="cursor-tick t-bottom" />
        <span className="cursor-tick t-left" />
        <span className="cursor-tick t-right" />
        <span className="cursor-label" />
      </div>
    </>,
    document.body
  );
}
