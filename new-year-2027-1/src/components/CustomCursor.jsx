import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function CustomCursor({ reducedMotion = false }) {
  const arrowRef = useRef(null);
  const auraRef = useRef(null);
  const badgeRef = useRef(null);
  const rippleLayerRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    // Enable on non-touch desktop/laptop pointers (safe fallback for touchscreen laptops)
    const isTouchOnly =
      window.matchMedia('(hover: none) and (pointer: coarse)').matches &&
      !window.matchMedia('(any-pointer: fine)').matches;
    if (isTouchOnly) return;

    setEnabled(true);
    document.body.classList.add('custom-cursor-active');

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let pressed = false;
    let rafId;
    let visible = false;

    const show = () => {
      if (visible) return;
      visible = true;
      if (arrowRef.current) arrowRef.current.style.opacity = '1';
      if (auraRef.current) auraRef.current.style.opacity = '1';
    };

    const hide = () => {
      visible = false;
      if (arrowRef.current) arrowRef.current.style.opacity = '0';
      if (auraRef.current) auraRef.current.style.opacity = '0';
      if (badgeRef.current) badgeRef.current.classList.remove('show');
    };

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      show();

      // Update immediately for zero-lag pointer precision
      if (arrowRef.current) {
        const s = pressed ? 0.86 : 1;
        arrowRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0) scale(${s})`;
      }

      const target = e.target;
      const labeled = target?.closest?.('[data-cursor]');
      const interactive = target?.closest?.('button, a, [role="button"]');

      if (auraRef.current) {
        auraRef.current.classList.toggle('hovering', Boolean(interactive || labeled));
      }

      if (badgeRef.current) {
        if (labeled) {
          const text = labeled.getAttribute('data-cursor') || '';
          badgeRef.current.textContent = text;
          badgeRef.current.classList.toggle('show', Boolean(text));
        } else {
          badgeRef.current.classList.remove('show');
        }
      }
    };

    const onDown = (e) => {
      pressed = true;
      show();
      if (arrowRef.current) {
        arrowRef.current.classList.add('pressed');
        arrowRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) scale(0.86)`;
      }
      if (auraRef.current) auraRef.current.classList.add('pressed');

      if (rippleLayerRef.current) {
        const rip = document.createElement('span');
        rip.className = 'cursor-click-ripple';
        rip.style.left = `${e.clientX}px`;
        rip.style.top = `${e.clientY}px`;
        rippleLayerRef.current.appendChild(rip);
        setTimeout(() => rip.remove(), 580);
      }
    };

    const onUp = () => {
      pressed = false;
      if (arrowRef.current) {
        arrowRef.current.classList.remove('pressed');
        arrowRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0) scale(1)`;
      }
      if (auraRef.current) auraRef.current.classList.remove('pressed');
    };

    const tick = () => {
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      }
      if (badgeRef.current) {
        badgeRef.current.style.transform = `translate3d(${mx + 22}px, ${my + 22}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', hide);
    rafId = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', hide);
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (!enabled) return null;

  return createPortal(
    <>
      <div ref={rippleLayerRef} className="cursor-ripple-layer" aria-hidden="true" />

      {/* Trailing high-contrast champagne halo ring */}
      <div ref={auraRef} className="cursor-aura" style={{ opacity: 0 }} aria-hidden="true" />

      {/* Ultra-crisp high-contrast luxury pointer arrow (visible on dark AND bright surfaces) */}
      <div ref={arrowRef} className="cursor-arrow" style={{ opacity: 0 }} aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
          {/* Dark outer stroke ensures instant legibility over gold buttons & bright bursts */}
          <path
            d="M3.5 2.5 L22.5 11.4 L13.4 13.7 L10.8 22.8 Z"
            fill="#ffffff"
            stroke="#05040c"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Subtle inner champagne-gold accent bevel */}
          <path
            d="M5.6 5.2 L18.9 11.3 L12.3 12.9 L10.5 19.3 Z"
            fill="url(#luxuryArrowFill)"
          />
          <defs>
            <linearGradient id="luxuryArrowFill" x1="4" y1="3" x2="19" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#ffe7a8" />
              <stop offset="100%" stopColor="#67e8f9" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Side action pill badge (never obscures hovered text) */}
      <div ref={badgeRef} className="cursor-action-pill" aria-hidden="true" />
    </>,
    document.body
  );
}
