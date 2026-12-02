import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useOmnia } from '../../context/OmniaContext';
import { audioEngine } from '../../audio/audioEngine';
import { computeAudioBandEnergy } from '../../utils/omniaMotion';
import { ThreeAmbientBackdrop } from './ThreeAmbientBackdrop';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

export const EnvironmentCanvas: React.FC = () => {
  const { settings, musicState, ambientLevels } = useApp();
  const { omnia } = useOmnia();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const [spotlightPos, setSpotlightPos] = useState<{ x: number; y: number } | null>(null);
  const [trailPos, setTrailPos] = useState<{ x: number; y: number; label: string; kind: 'default' | 'action' | 'drag' | 'text' } | null>(null);
  const [clickBurst, setClickBurst] = useState<{ id: number; x: number; y: number } | null>(null);

  const s = omnia.studio;
  const reducedMotion =
    settings.reducedMotion ||
    !settings.animationsEnabled ||
    s.performanceMode === 'battery' ||
    s.backgroundPaused;

  const hasAudioActive =
    musicState.playing || Object.values(ambientLevels).some((v) => v > 0);

  const isThreeScene = s.ambientScene === 'liquid-glass-orb' || s.ambientScene === 'aurora-3d';

  const needsCanvas =
    !reducedMotion &&
    ((s.ambientScene !== 'none' && !isThreeScene) ||
      s.particleMode !== 'none' ||
      (s.soundReactive && hasAudioActive) ||
      omnia.experimentFlags.constellationEasterEgg);

  const needsPointerTracker =
    !reducedMotion &&
    (s.spotlightEnabled ||
      s.cursorStyle === 'spotlight' ||
      s.cursorEngine !== 'off' ||
      s.parallaxStrength > 0);

  // Pointer tracker for spotlight, optional desktop custom cursor ring/trail/context, and parallax
  useEffect(() => {
    if (!needsPointerTracker) {
      setSpotlightPos(null);
      setTrailPos(null);
      return;
    }
    let raf = 0;
    let lastTarget: HTMLElement | null = null;
    const onMove = (e: MouseEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      lastTarget = e.target as HTMLElement | null;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        const pt = pointerRef.current;
        if (pt) {
          if (s.spotlightEnabled || s.cursorStyle === 'spotlight') {
            setSpotlightPos(pt);
          }
          if (s.cursorEngine !== 'off') {
            let kind: 'default' | 'action' | 'drag' | 'text' = 'default';
            let label = '';
            if (lastTarget) {
              const explicit = lastTarget.closest('[data-cursor-label]') as HTMLElement | null;
              if (explicit) {
                label = explicit.getAttribute('data-cursor-label') || '';
                kind = 'action';
              } else if (lastTarget.closest('[draggable="true"]')) {
                kind = 'drag';
                label = 'Drag';
              } else if (lastTarget.closest('button, a, select')) {
                kind = 'action';
              } else if (lastTarget.closest('input, textarea')) {
                kind = 'text';
              }
            }
            setTrailPos({ x: pt.x, y: pt.y, kind, label });
          }
          if (s.parallaxStrength > 0) {
            const nx = (pt.x / Math.max(1, window.innerWidth) - 0.5) * (s.parallaxStrength / 100) * 18;
            const ny = (pt.y / Math.max(1, window.innerHeight) - 0.5) * (s.parallaxStrength / 100) * 18;
            document.documentElement.style.setProperty('--omnia-px', `${nx.toFixed(1)}px`);
            document.documentElement.style.setProperty('--omnia-py', `${ny.toFixed(1)}px`);
          }
        }
        raf = 0;
      });
    };

    const onDown = (e: MouseEvent) => {
      if (s.cursorEngine === 'off') return;
      setClickBurst({ id: Date.now(), x: e.clientX, y: e.clientY });
      window.setTimeout(() => setClickBurst(null), 380);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [needsPointerTracker, s.spotlightEnabled, s.cursorStyle, s.cursorEngine, s.parallaxStrength]);

  // Canvas ambient, interactive particle field & opt-in audio-reactive visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !needsCanvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      const dpr = s.performanceMode === 'ultra' ? Math.min(2, window.devicePixelRatio || 1) : 1;
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const intensityScale = Math.max(0.25, (s.motionIntensity ?? 85) / 100);
    const count = Math.round((s.performanceMode === 'ultra' ? 78 : 44) * intensityScale);
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.6,
      vy:
        s.ambientScene === 'rain'
          ? 7 + Math.random() * 5
          : s.ambientScene === 'snow'
            ? 0.6 + Math.random() * 1.1
            : s.ambientScene === 'fireplace'
              ? -(0.5 + Math.random() * 1.3)
              : (Math.random() - 0.5) * 0.45,
      r: s.ambientScene === 'rain' ? 1.2 : 1.5 + Math.random() * 2.5,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    let tick = 0;
    const render = () => {
      tick += 0.025 * intensityScale;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const ptr = pointerRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (ptr && (s.particleMode === 'constellation' || s.particleMode === 'repulsion')) {
          const dx = ptr.x - p.x;
          const dy = ptr.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (s.particleMode === 'constellation' && d2 > 200 && d2 < 26000) {
            p.x += dx * 0.0022;
            p.y += dy * 0.0022;
          } else if (s.particleMode === 'repulsion' && d2 > 40 && d2 < 24000) {
            p.x -= dx * 0.014;
            p.y -= dy * 0.014;
          }
        }

        p.x += p.vx + (s.ambientScene === 'snow' ? Math.sin(tick + p.phase) * 0.35 : 0);
        p.y += p.vy;

        if (p.y > h + 20) {
          p.y = -15;
          p.x = Math.random() * w;
        } else if (p.y < -20) {
          p.y = h + 15;
          p.x = Math.random() * w;
        }
        if (p.x > w + 20) p.x = -15;
        if (p.x < -20) p.x = w + 15;

        if (s.ambientScene === 'rain') {
          ctx.strokeStyle = `rgba(125, 211, 252, ${p.alpha * 0.45})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 1.5, p.y + 14);
          ctx.stroke();
        } else if (s.ambientScene === 'snow') {
          ctx.fillStyle = `rgba(241, 245, 249, ${p.alpha * 0.7})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.ambientScene === 'fireflies') {
          const glow = 0.3 + 0.7 * Math.abs(Math.sin(tick * 1.4 + p.phase));
          ctx.fillStyle = `rgba(163, 230, 53, ${glow * 0.55})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + 1, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.ambientScene === 'fireplace') {
          ctx.fillStyle = `rgba(251, 146, 60, ${p.alpha * 0.55})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.ambientScene === 'ocean') {
          ctx.fillStyle = `rgba(56, 189, 248, ${p.alpha * 0.35})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.r * 3, p.r * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (
          s.ambientScene === 'starfield' ||
          s.particleMode !== 'none' ||
          omnia.experimentFlags.constellationEasterEgg
        ) {
          ctx.fillStyle = `rgba(148, 163, 184, ${p.alpha * 0.45})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }

        if (s.particleMode === 'constellation' || omnia.experimentFlags.constellationEasterEgg) {
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 11000) {
              ctx.strokeStyle = `rgba(96, 165, 250, ${(1 - distSq / 11000) * 0.18})`;
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }
        }
      }

      // Opt-in real audio-reactive frequency visualizer
      if (s.soundReactive && hasAudioActive) {
        const bars = audioEngine.getFrequencyBars(36);
        const energy = computeAudioBandEnergy(bars, s.soundSensitivity || 100);
        const sensMul = Math.max(0.35, Math.min(2.2, (s.soundSensitivity || 100) / 100));

        if (s.visualizerStyle === 'wave') {
          ctx.strokeStyle = `rgba(56, 189, 248, ${(0.25 + energy.average * 0.35).toFixed(2)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let b = 0; b < bars.length; b++) {
            const x = (b / (bars.length - 1)) * w;
            const y = h - 32 - Math.min(90, (bars[b] / 100) * 44 * sensMul);
            if (b === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        } else if (s.visualizerStyle === 'circular') {
          const cx = w - 88;
          const cy = h - 140;
          const baseR = 26 + energy.bass * 6;
          for (let b = 0; b < bars.length; b++) {
            const a = (b / bars.length) * Math.PI * 2;
            const len = Math.min(40, (bars[b] / 100) * 24 * sensMul);
            ctx.strokeStyle = 'rgba(59, 130, 246, 0.38)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * baseR, cy + Math.sin(a) * baseR);
            ctx.lineTo(cx + Math.cos(a) * (baseR + len), cy + Math.sin(a) * (baseR + len));
            ctx.stroke();
          }
        } else {
          const barW = w / bars.length;
          ctx.fillStyle = `rgba(37, 99, 235, ${(0.12 + energy.bass * 0.12).toFixed(2)})`;
          for (let b = 0; b < bars.length; b++) {
            const bh = Math.min(96, (bars[b] / 100) * 56 * sensMul);
            ctx.fillRect(b * barW + 2, h - bh, Math.max(2, barW - 4), bh);
          }
        }
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [
    needsCanvas,
    s.ambientScene,
    s.particleMode,
    s.performanceMode,
    s.soundReactive,
    s.soundSensitivity,
    s.visualizerStyle,
    s.motionIntensity,
    hasAudioActive,
    omnia.experimentFlags.constellationEasterEgg,
  ]);

  const opacity01 = Math.max(0.05, Math.min(0.85, s.wallpaperOpacity / 100));

  const meshBackdrop =
    s.meshGradient === 'aurora'
      ? 'radial-gradient(at 15% 20%, rgba(16,185,129,0.14), transparent 45%), radial-gradient(at 85% 25%, rgba(56,189,248,0.14), transparent 45%)'
      : s.meshGradient === 'sunset'
        ? 'radial-gradient(at 20% 25%, rgba(244,63,94,0.14), transparent 48%), radial-gradient(at 80% 75%, rgba(245,158,11,0.15), transparent 50%)'
        : s.meshGradient === 'ocean'
          ? 'radial-gradient(at 20% 80%, rgba(14,165,233,0.16), transparent 50%), radial-gradient(at 80% 20%, rgba(37,99,235,0.14), transparent 50%)'
          : s.meshGradient === 'midnight'
            ? 'radial-gradient(at 30% 20%, rgba(99,102,241,0.14), transparent 50%), radial-gradient(at 75% 80%, rgba(14,116,144,0.14), transparent 50%)'
            : s.meshGradient === 'iridescent'
              ? 'radial-gradient(at 20% 20%, rgba(168,85,247,0.12), transparent 45%), radial-gradient(at 80% 30%, rgba(45,212,191,0.12), transparent 45%)'
              : s.meshGradient === 'pastel'
                ? 'radial-gradient(at 25% 20%, rgba(244,114,182,0.12), transparent 45%), radial-gradient(at 80% 75%, rgba(125,211,252,0.14), transparent 48%)'
                : s.meshGradient === 'metallic'
                  ? 'linear-gradient(135deg, rgba(148,163,184,0.1) 0%, transparent 45%, rgba(203,213,225,0.12) 100%)'
                  : '';

  return (
    <>
      {meshBackdrop && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-500"
          style={{
            backgroundImage: meshBackdrop,
            transform: s.parallaxStrength > 0 ? 'translate3d(var(--omnia-px, 0px), var(--omnia-py, 0px), 0)' : undefined,
          }}
        />
      )}

      {!reducedMotion && isThreeScene && (
        <ThreeAmbientBackdrop
          mode={s.ambientScene === 'aurora-3d' ? 'aurora-3d' : 'liquid-glass-orb'}
          accentHex="#2563eb"
          intensityPct={s.motionIntensity ?? 85}
          parallaxPct={s.parallaxStrength ?? 65}
          soundReactive={s.soundReactive}
          soundSensitivity={s.soundSensitivity ?? 100}
          hasAudioActive={hasAudioActive}
        />
      )}

      {s.wallpaperUrl && !s.lowBandwidthMode && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center transition-opacity duration-300"
          style={{
            backgroundImage: `url(${s.wallpaperUrl})`,
            opacity: opacity01,
          }}
        />
      )}

      {s.videoUrl && !s.lowBandwidthMode && (
        <video
          aria-hidden="true"
          src={s.videoUrl}
          autoPlay
          loop
          muted
          playsInline
          className="fixed inset-0 z-0 w-full h-full object-cover pointer-events-none"
          style={{ opacity: opacity01 }}
        />
      )}

      {needsCanvas && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="fixed inset-0 z-[1] pointer-events-none w-full h-full"
        />
      )}

      {spotlightPos && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[2] pointer-events-none"
          style={{
            background: `radial-gradient(360px circle at ${spotlightPos.x}px ${spotlightPos.y}px, rgba(59, 130, 246, 0.11), transparent 70%)`,
          }}
        />
      )}

      {clickBurst && (
        <div
          key={clickBurst.id}
          aria-hidden="true"
          className="hidden md:block fixed z-[59] pointer-events-none w-9 h-9 rounded-full border border-[var(--cadence-accent)]/60 animate-ping"
          style={{
            left: clickBurst.x,
            top: clickBurst.y,
            transform: 'translate(-50%, -50%)',
          }}
        />
      )}

      {trailPos && s.cursorEngine !== 'off' && (
        <div
          aria-hidden="true"
          className="hidden md:flex items-center gap-1.5 fixed z-[60] pointer-events-none transition-transform duration-75"
          style={{
            left: trailPos.x,
            top: trailPos.y,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {s.cursorEngine === 'ring' && (
            <div
              className={`rounded-full border border-[var(--cadence-accent)]/60 bg-[var(--cadence-accent)]/10 transition-all duration-150 ${
                trailPos.kind === 'action' ? 'w-9 h-9 scale-110' : 'w-7 h-7'
              }`}
            />
          )}
          {s.cursorEngine === 'glow-trail' && (
            <div className="w-10 h-10 rounded-full bg-[var(--cadence-accent)]/20 blur-md" />
          )}
          {s.cursorEngine === 'magnetic-dot' && (
            <div
              className={`rounded-full bg-[var(--cadence-accent)]/80 shadow-sm transition-all duration-150 ${
                trailPos.kind === 'action' ? 'w-4 h-4' : 'w-2.5 h-2.5'
              }`}
            />
          )}
          {s.cursorEngine === 'contextual' && (
            <div className="flex items-center gap-1.5">
              <div
                className={`rounded-full border-2 border-[var(--cadence-accent)]/70 transition-all duration-150 ${
                  trailPos.kind === 'action'
                    ? 'w-9 h-9 bg-[var(--cadence-accent)]/12'
                    : trailPos.kind === 'drag'
                      ? 'w-8 h-8 border-dashed'
                      : trailPos.kind === 'text'
                        ? 'w-1 h-5 rounded-none bg-[var(--cadence-accent)] border-0'
                        : 'w-6 h-6'
                }`}
              />
              {trailPos.label && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)] shadow-sm">
                  {trailPos.label}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};
