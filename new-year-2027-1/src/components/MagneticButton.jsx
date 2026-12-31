import React, { useRef } from 'react';
import { soundEngine } from '../audio/soundEngine.js';

export default function MagneticButton({
  children,
  className = 'btn-luxury btn-primary',
  onClick,
  strength = 0.28,
  cursorLabel,
  type = 'button',
  ...rest
}) {
  const ref = useRef(null);

  const handleMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - (rect.left + rect.width / 2);
    const y = e.clientY - (rect.top + rect.height / 2);
    el.style.transform = `translate3d(${x * strength}px, ${y * strength}px, 0)`;
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'translate3d(0px, 0px, 0)';
  };

  const handleEnter = () => {
    soundEngine.playHover();
  };

  return (
    <button
      ref={ref}
      type={type}
      className={className}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onMouseEnter={handleEnter}
      onClick={onClick}
      data-cursor={cursorLabel}
      {...rest}
    >
      {children}
    </button>
  );
}
