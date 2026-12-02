import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { THEME_PRESETS } from '../data/seedData';

export const ParallaxBackground: React.FC = () => {
  const { settings } = useApp();
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);

  const motionDisabled = settings.reducedMotion || !settings.animationsEnabled || !settings.parallaxEnabled;

  useEffect(() => {
    if (motionDisabled || settings.backgroundIllustration === 'none') {
      setPointer({ x: 0, y: 0 });
      setScrollY(0);
      return;
    }

    let raf = 0;
    const onMouseMove = (e: MouseEvent) => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        setPointer({ x: nx, y: ny });
        raf = 0;
      });
    };

    const onScroll = () => {
      setScrollY(window.scrollY || 0);
    };

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 30));
      const ny = Math.max(-1, Math.min(1, (e.beta - 35) / 30));
      setPointer({ x: nx, y: ny });
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', onOrientation, { passive: true });
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll);
      if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        window.removeEventListener('deviceorientation', onOrientation);
      }
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [motionDisabled, settings.backgroundIllustration]);

  if (settings.backgroundIllustration === 'none') {
    return null;
  }

  const layerTransform = (depthX: number, depthY: number, scrollFactor: number): React.CSSProperties => {
    if (motionDisabled) return {};
    const tx = pointer.x * depthX;
    const ty = pointer.y * depthY - Math.min(80, scrollY * scrollFactor);
    return {
      transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(1.04)`,
      transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
    };
  };

  const preset = THEME_PRESETS.find((t) => t.id === settings.themeId) ?? THEME_PRESETS[0];
  const isDark =
    settings.colorModeChoice === 'dark' ||
    (settings.colorModeChoice === 'theme' &&
      (settings.themeId === 'custom'
        ? settings.colorMode === 'dark'
        : settings.colorMode === 'auto'
          ? window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? preset.mode === 'dark'
          : preset.mode === 'dark'));

  const bgKind = settings.backgroundIllustration;

  // Dynamic sky & mountain palette synced cleanly to White, Dark, and Theme modes
  const skyGrad =
    bgKind === 'aurora-peaks'
      ? isDark
        ? 'radial-gradient(circle at 22% 18%, rgba(45, 212, 191, 0.26), transparent 52%), radial-gradient(circle at 78% 24%, rgba(96, 165, 250, 0.24), transparent 55%), linear-gradient(180deg, #06101e 0%, #0b192c 52%, var(--cadence-bg) 100%)'
        : 'radial-gradient(circle at 25% 18%, rgba(56, 189, 248, 0.24), transparent 50%), radial-gradient(circle at 78% 22%, rgba(45, 212, 191, 0.2), transparent 52%), linear-gradient(180deg, #e0f2fe 0%, #eff6ff 55%, var(--cadence-bg) 100%)'
      : bgKind === 'misty-forest'
        ? isDark
          ? 'radial-gradient(circle at 72% 18%, rgba(52, 211, 153, 0.2), transparent 48%), linear-gradient(180deg, #07130e 0%, #0d2118 55%, var(--cadence-bg) 100%)'
          : 'radial-gradient(circle at 74% 18%, rgba(16, 185, 129, 0.18), transparent 50%), linear-gradient(180deg, #e6f2ec 0%, #f1f7f3 60%, var(--cadence-bg) 100%)'
        : bgKind === 'coastal-horizon'
          ? isDark
            ? 'radial-gradient(circle at 50% 28%, rgba(56, 189, 248, 0.24), transparent 52%), linear-gradient(180deg, #071728 0%, #0d263d 55%, var(--cadence-bg) 100%)'
            : 'radial-gradient(circle at 50% 24%, rgba(251, 191, 36, 0.22), transparent 50%), linear-gradient(180deg, #e0f2fe 0%, #fef3c7 48%, var(--cadence-bg) 100%)'
          : isDark
            ? 'radial-gradient(circle at 78% 18%, rgba(45, 212, 191, 0.22), transparent 48%), radial-gradient(circle at 22% 72%, rgba(59, 130, 246, 0.2), transparent 50%), linear-gradient(180deg, #060b16 0%, #0c172a 56%, var(--cadence-bg) 100%)'
            : 'radial-gradient(circle at 68% 26%, rgba(245, 158, 11, 0.22), transparent 48%), radial-gradient(circle at 86% 18%, rgba(59, 130, 246, 0.2), transparent 45%), linear-gradient(180deg, #f8fafc 0%, #eff6ff 52%, var(--cadence-bg) 100%)';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      style={{ background: skyGrad }}
    >
      {/* Diffused Ambient Bento Glow Orbs */}
      <div
        className="absolute -top-24 right-[10%] w-[520px] h-[520px] rounded-full blur-3xl opacity-55"
        style={{
          ...layerTransform(-10, -6, 0.04),
          background: isDark
            ? 'radial-gradient(circle, rgba(45, 212, 191, 0.22) 0%, rgba(56, 189, 248, 0.08) 55%, transparent 72%)'
            : 'radial-gradient(circle, rgba(245, 158, 11, 0.28) 0%, rgba(56, 189, 248, 0.14) 55%, transparent 72%)',
        }}
      />
      <div
        className="absolute top-[38%] -left-24 w-[440px] h-[440px] rounded-full blur-3xl opacity-45"
        style={{
          ...layerTransform(8, -5, 0.05),
          background: isDark
            ? 'radial-gradient(circle, rgba(59, 130, 246, 0.2) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(96, 165, 250, 0.2) 0%, transparent 70%)',
        }}
      />

      {/* Celestial Sun / Moon & Mist Orbs */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
        style={layerTransform(-6, -4, 0.03)}
      >
        <defs>
          <radialGradient id="cadence-celestial" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={isDark ? '#e0f2fe' : '#ffffff'}
              stopOpacity={isDark ? '0.55' : '0.88'}
            />
            <stop
              offset="55%"
              stopColor="var(--cadence-accent)"
              stopOpacity={isDark ? '0.18' : '0.16'}
            />
            <stop offset="100%" stopColor="var(--cadence-accent)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle
          cx={bgKind === 'coastal-horizon' ? 720 : 1080}
          cy={bgKind === 'coastal-horizon' ? 320 : 190}
          r={bgKind === 'coastal-horizon' ? 190 : 150}
          fill="url(#cadence-celestial)"
        />
        {bgKind === 'aurora-peaks' && (
          <path
            d="M0,210 C260,120 480,270 760,170 C1020,80 1240,220 1440,140 L1440,340 C1180,380 940,250 700,320 C420,400 220,280 0,340 Z"
            fill="var(--cadence-accent)"
            opacity={isDark ? '0.18' : '0.12'}
          />
        )}
      </svg>

      {/* Far Mountain / Canopy Ridge Layer */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 w-full h-full"
        style={layerTransform(-12, -8, 0.06)}
      >
        {bgKind === 'coastal-horizon' ? (
          <path
            d="M0,560 Q360,515 720,545 T1440,535 L1440,900 L0,900 Z"
            fill="var(--cadence-accent)"
            opacity={isDark ? '0.14' : '0.12'}
          />
        ) : (
          <path
            d="M0,620 L160,470 L310,555 L490,395 L670,540 L860,365 L1050,510 L1230,380 L1440,520 L1440,900 L0,900 Z"
            fill={isDark ? '#1e293b' : '#94a3b8'}
            opacity={isDark ? '0.35' : '0.24'}
          />
        )}
      </svg>

      {/* Mid Mountain / Forest Layer */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 w-full h-full"
        style={layerTransform(-22, -13, 0.1)}
      >
        {bgKind === 'coastal-horizon' ? (
          <path
            d="M0,645 C320,610 520,695 860,640 C1140,595 1290,665 1440,635 L1440,900 L0,900 Z"
            fill={isDark ? '#0f2942' : '#64748b'}
            opacity={isDark ? '0.42' : '0.2'}
          />
        ) : bgKind === 'misty-forest' ? (
          <path
            d="M0,670 L90,560 L150,640 L230,520 L310,635 L410,505 L510,625 L620,490 L740,635 L850,515 L970,640 L1080,500 L1200,630 L1320,530 L1440,640 L1440,900 L0,900 Z"
            fill={isDark ? '#113024' : '#6b8f7a'}
            opacity={isDark ? '0.52' : '0.26'}
          />
        ) : (
          <path
            d="M0,685 L190,530 L345,625 L540,460 L735,610 L930,445 L1120,595 L1305,470 L1440,580 L1440,900 L0,900 Z"
            fill={isDark ? '#142238' : '#64748b'}
            opacity={isDark ? '0.52' : '0.25'}
          />
        )}
      </svg>

      {/* Soft Atmospheric Mist Band */}
      <div
        className="absolute inset-x-0 bottom-0 h-[44vh]"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, transparent 0%, rgba(15, 23, 42, 0.35) 55%, var(--cadence-bg) 100%)'
            : 'linear-gradient(180deg, transparent 0%, rgba(255, 255, 255, 0.42) 58%, var(--cadence-bg) 100%)',
        }}
      />

      {/* Foreground Silhouette Ridge */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 w-full h-full"
        style={layerTransform(-34, -18, 0.14)}
      >
        {bgKind === 'coastal-horizon' ? (
          <path
            d="M0,745 Q280,705 560,750 T1120,735 T1440,755 L1440,900 L0,900 Z"
            fill="var(--cadence-accent)"
            opacity={isDark ? '0.22' : '0.14'}
          />
        ) : (
          <path
            d="M0,765 L140,665 L290,745 L470,615 L650,740 L840,625 L1030,750 L1240,635 L1440,735 L1440,900 L0,900 Z"
            fill={isDark ? '#091120' : '#475569'}
            opacity={isDark ? '0.68' : '0.18'}
          />
        )}
      </svg>
    </div>
  );
};
