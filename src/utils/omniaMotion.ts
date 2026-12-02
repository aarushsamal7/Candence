import type { OmniaMotionProfile } from '../types/omnia';

export interface MagneticPullResult {
  x: number;
  y: number;
  active: boolean;
}

export function computeMagneticPull(
  dx: number,
  dy: number,
  radiusPx: number,
  maxShiftPx = 9
): MagneticPullResult {
  if (radiusPx <= 0 || maxShiftPx <= 0) {
    return { x: 0, y: 0, active: false };
  }
  const dist = Math.hypot(dx, dy);
  if (dist > radiusPx || dist === 0) {
    return { x: 0, y: 0, active: dist === 0 };
  }
  const falloff = 1 - dist / radiusPx;
  const strength = Math.pow(falloff, 0.75);
  const scale = (maxShiftPx * strength) / dist;
  return {
    x: Number((dx * scale).toFixed(2)),
    y: Number((dy * scale).toFixed(2)),
    active: true,
  };
}

export interface CardTiltResult {
  rotateX: number;
  rotateY: number;
  glareX: number; // percentage 0..100
  glareY: number; // percentage 0..100
  glareOpacity: number;
}

export function computeCard3DTilt(
  normX: number,
  normY: number,
  intensityPct = 85,
  maxTiltDeg = 6
): CardTiltResult {
  const clampedX = Math.max(-1, Math.min(1, normX));
  const clampedY = Math.max(-1, Math.min(1, normY));
  const scale = Math.max(0, Math.min(1, intensityPct / 100));
  const rotateY = Number((clampedX * maxTiltDeg * scale).toFixed(2));
  const rotateX = Number((-clampedY * maxTiltDeg * scale).toFixed(2));
  const glareX = Number(((clampedX * 0.5 + 0.5) * 100).toFixed(1));
  const glareY = Number(((clampedY * 0.5 + 0.5) * 100).toFixed(1));
  const glareOpacity = Number((0.18 * scale).toFixed(3));
  return { rotateX, rotateY, glareX, glareY, glareOpacity };
}

export function computeScrollLinkedProgress(
  scrollY: number,
  viewportHeight: number,
  sectionTop: number,
  sectionHeight: number
): number {
  const span = Math.max(1, viewportHeight + sectionHeight);
  const raw = (scrollY + viewportHeight - sectionTop) / span;
  return Math.max(0, Math.min(1, Number(raw.toFixed(4))));
}

export interface SpringPhysicsPreset {
  type: 'spring' | 'tween';
  stiffness?: number;
  damping?: number;
  mass?: number;
  duration: number;
  ease: [number, number, number, number];
}

export function getSpringTransitionConfig(
  profile: OmniaMotionProfile,
  transitionMs = 220,
  intensityPct = 85
): SpringPhysicsPreset {
  const dur = Math.max(0.08, Math.min(0.65, transitionMs / 1000));
  const iScale = Math.max(0.35, Math.min(1.15, intensityPct / 100));

  switch (profile) {
    case 'snappy':
      return {
        type: 'spring',
        stiffness: Math.round(420 * iScale),
        damping: 32,
        mass: 0.75,
        duration: dur,
        ease: [0.2, 0.9, 0.3, 1],
      };
    case 'elastic':
      return {
        type: 'spring',
        stiffness: Math.round(340 * iScale),
        damping: 16,
        mass: 0.9,
        duration: dur * 1.2,
        ease: [0.34, 1.56, 0.64, 1],
      };
    case 'editorial':
      return {
        type: 'tween',
        duration: dur * 1.15,
        ease: [0.16, 1, 0.3, 1],
      };
    case 'minimal':
      return {
        type: 'tween',
        duration: Math.max(0.08, dur * 0.6),
        ease: [0.25, 0.1, 0.25, 1],
      };
    case 'liquid-spring':
    default:
      return {
        type: 'spring',
        stiffness: Math.round(290 * iScale),
        damping: 24,
        mass: 0.85,
        duration: dur,
        ease: [0.22, 1.15, 0.36, 1],
      };
  }
}

export interface KineticToken {
  id: string;
  value: string;
  isSpace: boolean;
}

export function splitKineticTokens(
  text: string,
  mode: 'chars' | 'words'
): KineticToken[] {
  if (!text) return [];
  if (mode === 'words') {
    const parts = text.split(/(\s+)/);
    return parts
      .filter((p) => p.length > 0)
      .map((value, idx) => ({
        id: `w-${idx}`,
        value,
        isSpace: /^\s+$/.test(value),
      }));
  }
  return Array.from(text).map((ch, idx) => ({
    id: `c-${idx}`,
    value: ch,
    isSpace: ch === ' ',
  }));
}

export interface AudioEnergySummary {
  bass: number;
  mid: number;
  treble: number;
  average: number;
}

export function computeAudioBandEnergy(
  bars: number[],
  sensitivityPct = 100
): AudioEnergySummary {
  if (!bars || bars.length === 0) {
    return { bass: 0, mid: 0, treble: 0, average: 0 };
  }
  const sens = Math.max(0.25, Math.min(2.5, sensitivityPct / 100));
  const third = Math.max(1, Math.floor(bars.length / 3));

  const avgSlice = (arr: number[]) => {
    if (arr.length === 0) return 0;
    const sum = arr.reduce((a, b) => a + Math.max(0, b), 0);
    return Math.min(1, (sum / arr.length / 100) * sens);
  };

  const bass = avgSlice(bars.slice(0, third));
  const mid = avgSlice(bars.slice(third, third * 2));
  const treble = avgSlice(bars.slice(third * 2));
  const average = avgSlice(bars);

  return {
    bass: Number(bass.toFixed(3)),
    mid: Number(mid.toFixed(3)),
    treble: Number(treble.toFixed(3)),
    average: Number(average.toFixed(3)),
  };
}
