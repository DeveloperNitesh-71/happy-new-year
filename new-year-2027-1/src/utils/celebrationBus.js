// Lightweight event bus to coordinate 3D fireworks, 2D sparks/confetti,
// screen-shake impulses, sound cues, and UI telemetry without React churn.

const listeners = new Map();

export function onCelebration(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
  return () => listeners.get(event)?.delete(handler);
}

export function emitCelebration(event, payload = {}) {
  const set = listeners.get(event);
  if (!set) return;
  for (const handler of set) {
    try {
      handler(payload);
    } catch {
      // keep event dispatch resilient
    }
  }
}

export const PALETTES = {
  royal: ['#f5d796', '#a855f7', '#ec4899', '#22d3ee', '#3b82f6'],
  gold: ['#fff7d6', '#f5d796', '#ffd166', '#d4af37', '#ff9f43'],
  prism: ['#22d3ee', '#67e8f9', '#ec4899', '#ff2e93', '#a855f7', '#3b82f6'],
  dream: ['#a855f7', '#67e8f9', '#818cf8', '#e879f9', '#c4b5fd'],
  live: ['#fff0c4', '#f5d796', '#fbbf24', '#fda4af', '#fde68a'],
  achieve: ['#ff2e93', '#3b82f6', '#22d3ee', '#f472b6', '#60a5fa'],
};
