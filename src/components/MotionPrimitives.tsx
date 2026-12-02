import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useOmnia } from '../context/OmniaContext';
import {
  computeCard3DTilt,
  computeMagneticPull,
  getSpringTransitionConfig,
  splitKineticTokens,
} from '../utils/omniaMotion';

export const ScrollProgressBar: React.FC = () => {
  const { settings } = useApp();
  const disabled = settings.reducedMotion || !settings.animationsEnabled;
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (disabled) return;
    return scrollYProgress.on('change', (v) => {
      document.documentElement.style.setProperty('--omnia-scroll-ratio', v.toFixed(4));
    });
  }, [disabled, scrollYProgress]);

  if (disabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] z-50 origin-left pointer-events-none"
      style={{
        scaleX,
        background: 'linear-gradient(90deg, var(--cadence-accent), #38bdf8, #14b8a6, #f59e0b)',
      }}
    />
  );
};

export type ScrollRevealVariant =
  | 'fade-up'
  | 'fade-in-out'
  | 'slide-left'
  | 'slide-right'
  | 'slide-down'
  | 'scale-in'
  | 'rotate-in'
  | 'blur-focus'
  | 'flip-3d'
  | 'clip-wipe'
  | 'circular-reveal'
  | 'diagonal-reveal'
  | 'vertical-wipe'
  | 'gradient-mask';

interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  variant?: ScrollRevealVariant;
  once?: boolean;
  className?: string;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  delay = 0,
  variant = 'fade-up',
  once = true,
  className = '',
}) => {
  const { settings } = useApp();
  const { omnia } = useOmnia();
  const disabled = settings.reducedMotion || !settings.animationsEnabled;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(disabled);

  useEffect(() => {
    if (disabled) {
      setVisible(true);
      return;
    }
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -16px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [disabled, once]);

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  const hiddenStyleByVariant: Record<ScrollRevealVariant, React.CSSProperties> = {
    'fade-up': { opacity: 0, transform: 'translate3d(0, 18px, 0) scale(0.99)' },
    'fade-in-out': { opacity: 0, transform: 'translate3d(0, 12px, 0) scale(0.97)' },
    'slide-left': { opacity: 0, transform: 'translate3d(-26px, 0, 0)' },
    'slide-right': { opacity: 0, transform: 'translate3d(26px, 0, 0)' },
    'slide-down': { opacity: 0, transform: 'translate3d(0, -20px, 0)' },
    'scale-in': { opacity: 0, transform: 'scale(0.92)' },
    'rotate-in': { opacity: 0, transform: 'rotate(-2.5deg) scale(0.96)' },
    'blur-focus': { opacity: 0, transform: 'translate3d(0, 12px, 0)', filter: 'blur(6px)' },
    'flip-3d': { opacity: 0, transform: 'perspective(900px) rotateX(9deg) translateY(14px)' },
    'clip-wipe': { opacity: 0, clipPath: 'inset(0 22% 0 0)' },
    'circular-reveal': { opacity: 0.2, clipPath: 'circle(12% at 50% 50%)' },
    'diagonal-reveal': { opacity: 0, clipPath: 'polygon(0 0, 30% 0, 0 30%, 0 0)' },
    'vertical-wipe': { opacity: 0, clipPath: 'inset(0 0 28% 0)' },
    'gradient-mask': { opacity: 0, transform: 'translate3d(0, 14px, 0)', filter: 'saturate(0.4) blur(2px)' },
  };

  const shownStyle: React.CSSProperties = {
    opacity: 1,
    transform: 'none',
    filter: 'blur(0px) saturate(1)',
    clipPath:
      variant === 'circular-reveal'
        ? 'circle(120% at 50% 50%)'
        : variant === 'diagonal-reveal'
          ? 'polygon(0 0, 140% 0, 140% 140%, 0 140%)'
          : 'inset(0 0 0 0)',
  };

  const durationMs = Math.max(220, Math.round((omnia.studio.transitionMs || 220) * 1.9));

  return (
    <div
      ref={hostRef}
      className={className}
      style={{
        ...(visible ? shownStyle : hiddenStyleByVariant[variant]),
        transitionProperty: 'opacity, transform, filter, clip-path',
        transitionDuration: `${durationMs}ms`,
        transitionTimingFunction: 'var(--omnia-easing, cubic-bezier(0.16, 1, 0.3, 1))',
        transitionDelay: `${Math.round(Math.min(delay, 0.32) * 1000)}ms`,
      }}
    >
      {children}
    </div>
  );
};

export const ScrollLinkedParallax: React.FC<{
  children: React.ReactNode;
  offsetPx?: number;
  scaleRange?: [number, number];
  className?: string;
}> = ({ children, offsetPx = 22, scaleRange = [0.97, 1.02], className = '' }) => {
  const { settings } = useApp();
  const ref = useRef<HTMLDivElement | null>(null);
  const disabled = settings.reducedMotion || !settings.animationsEnabled;

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [offsetPx, -offsetPx]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [scaleRange[0], scaleRange[1], scaleRange[0]]);

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div ref={ref} style={{ y, scale }} className={className}>
      {children}
    </motion.div>
  );
};

interface ViewTransitionProps {
  routeKey: string;
  children: React.ReactNode;
}

export const ViewTransition: React.FC<ViewTransitionProps> = ({ routeKey, children }) => {
  const { settings } = useApp();
  const { omnia } = useOmnia();
  const disabled = settings.reducedMotion || !settings.animationsEnabled;

  if (disabled) {
    return <>{children}</>;
  }

  const mode = omnia.studio.pageTransition;
  const springCfg = getSpringTransitionConfig(
    omnia.studio.motionProfile,
    omnia.studio.transitionMs,
    omnia.studio.motionIntensity
  );

  const transitionConfigs: Record<
    string,
    {
      initial: Record<string, number | string>;
      animate: Record<string, number | string>;
      exit: Record<string, number | string>;
      className?: string;
    }
  > = {
    'fade-slide': {
      initial: { opacity: 0, y: 10 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -6 },
    },
    'scale-blur': {
      initial: { opacity: 0, scale: 0.97, filter: 'blur(4px)' },
      animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
      exit: { opacity: 0, scale: 1.01, filter: 'blur(2px)' },
    },
    wipe: {
      initial: { opacity: 0.6 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      className: 'omnia-transition-wipe',
    },
    'perspective-3d': {
      initial: { opacity: 0.6 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      className: 'omnia-transition-perspective-3d',
    },
    circular: {
      initial: { opacity: 0.6 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      className: 'omnia-transition-circular',
    },
    diagonal: {
      initial: { opacity: 0.6 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      className: 'omnia-transition-diagonal',
    },
    'liquid-morph': {
      initial: { opacity: 0.6 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      className: 'omnia-transition-liquid-morph',
    },
  };

  const activeCfg = transitionConfigs[mode] || transitionConfigs['fade-slide'];

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        className={activeCfg.className}
        initial={activeCfg.initial}
        animate={activeCfg.animate}
        exit={activeCfg.exit}
        transition={{
          duration: Math.max(0.14, springCfg.duration * 0.85),
          ease: springCfg.ease,
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

export interface KineticTextProps {
  text: string;
  mode?: 'words' | 'chars' | 'blur-focus' | 'gradient-sweep' | 'weight-hover';
  className?: string;
}

export const KineticText: React.FC<KineticTextProps> = ({
  text,
  mode = 'words',
  className = '',
}) => {
  const { settings } = useApp();
  const { omnia } = useOmnia();
  const disabled =
    settings.reducedMotion || !settings.animationsEnabled || !omnia.studio.kineticTypography;

  const tokens = useMemo(
    () => splitKineticTokens(text, mode === 'chars' || mode === 'weight-hover' ? 'chars' : 'words'),
    [text, mode]
  );

  if (disabled) {
    return <span className={className}>{text}</span>;
  }

  if (mode === 'gradient-sweep') {
    return (
      <span className={`omnia-gradient-text ${className}`} aria-label={text}>
        {text}
      </span>
    );
  }

  if (mode === 'blur-focus') {
    return (
      <motion.span
        key={text}
        aria-label={text}
        className={`inline-block ${className}`}
        initial={{ opacity: 0, filter: 'blur(6px)', y: 6 }}
        animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      >
        {text}
      </motion.span>
    );
  }

  if (mode === 'weight-hover') {
    return (
      <span className={`inline-flex flex-wrap ${className}`} aria-label={text}>
        {tokens.map((tok) =>
          tok.isSpace ? (
            <span key={tok.id}>&nbsp;</span>
          ) : (
            <span
              key={tok.id}
              aria-hidden="true"
              className="inline-block transition-transform duration-200 hover:-translate-y-0.5 hover:scale-110 hover:text-[var(--cadence-accent)]"
            >
              {tok.value}
            </span>
          )
        )}
      </span>
    );
  }

  return (
    <span className={`inline-flex flex-wrap ${className}`} aria-label={text}>
      {tokens.map((tok, i) =>
        tok.isSpace ? (
          <span key={tok.id}>&nbsp;</span>
        ) : (
          <motion.span
            key={tok.id}
            aria-hidden="true"
            className="inline-block"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.32,
              delay: Math.min(0.4, i * (mode === 'chars' ? 0.016 : 0.035)),
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {tok.value}
          </motion.span>
        )
      )}
    </span>
  );
};

export const AnimatedCounter: React.FC<{ value: number; durationMs?: number; suffix?: string }> = ({
  value,
  durationMs = 520,
  suffix = '',
}) => {
  const { settings } = useApp();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (settings.reducedMotion || !settings.animationsEnabled) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }
    const startVal = prevRef.current;
    const diff = value - startVal;
    if (diff === 0) return;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (p < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        prevRef.current = value;
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [value, durationMs, settings.reducedMotion, settings.animationsEnabled]);

  return (
    <span className="font-mono-tabular">
      {display}
      {suffix}
    </span>
  );
};

interface InteractiveGlassCardProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  enableTilt?: boolean;
  featured?: boolean;
  as?: 'section' | 'div' | 'article';
}

export const InteractiveGlassCard: React.FC<InteractiveGlassCardProps> = ({
  children,
  className = '',
  enableTilt = true,
  featured = false,
  as = 'section',
  onMouseMove,
  onMouseLeave,
  style,
  ...rest
}) => {
  const { settings } = useApp();
  const { omnia } = useOmnia();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, glareOpacity: 0 });

  const tiltActive =
    enableTilt &&
    omnia.studio.card3DTilt &&
    !settings.reducedMotion &&
    settings.animationsEnabled;
  const sheenActive =
    omnia.studio.spotlightEnabled && !settings.reducedMotion && settings.animationsEnabled;

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    if (tiltActive || sheenActive) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      setTilt(computeCard3DTilt(nx, ny, omnia.studio.motionIntensity, 4.5));
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: React.MouseEvent<HTMLElement>) => {
    if (tiltActive || sheenActive) {
      setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, glareOpacity: 0 });
    }
    onMouseLeave?.(e);
  };

  const Tag = as;

  return (
    <Tag
      {...rest}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`glass-panel bento-card relative overflow-hidden ${featured ? 'glass-panel-featured' : ''} ${className}`}
      style={{
        ...style,
        transform:
          tiltActive && (tilt.rotateX !== 0 || tilt.rotateY !== 0)
            ? `perspective(960px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) translateY(-2px)`
            : undefined,
      }}
    >
      {sheenActive && tilt.glareOpacity > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-200"
          style={{
            background: `radial-gradient(280px circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255, 255, 255, ${tilt.glareOpacity}), transparent 68%)`,
          }}
        />
      )}
      <div className="relative z-[1] h-full">{children}</div>
    </Tag>
  );
};

export const MagneticButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  children,
  className = '',
  onMouseMove,
  onMouseLeave,
  style,
  ...rest
}) => {
  const { settings } = useApp();
  const { omnia } = useOmnia();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const enabled = omnia.studio.magneticButtons && !settings.reducedMotion && settings.animationsEnabled;

  return (
    <button
      {...rest}
      onMouseMove={(e) => {
        if (enabled) {
          const rect = e.currentTarget.getBoundingClientRect();
          const dx = e.clientX - (rect.left + rect.width / 2);
          const dy = e.clientY - (rect.top + rect.height / 2);
          const pull = computeMagneticPull(dx, dy, omnia.studio.magneticRadiusPx || 72, 7);
          setOffset({ x: pull.x, y: pull.y });
        }
        onMouseMove?.(e);
      }}
      onMouseLeave={(e) => {
        if (enabled) setOffset({ x: 0, y: 0 });
        onMouseLeave?.(e);
      }}
      style={{
        ...style,
        transform: enabled ? `translate3d(${offset.x}px, ${offset.y}px, 0)` : undefined,
        transition: 'transform 170ms var(--omnia-easing, ease-out)',
      }}
      className={`omnia-btn-sheen ${className}`}
    >
      {children}
    </button>
  );
};

export const OmniaLoader: React.FC<{
  variant?: 'morph-logo' | 'ring' | 'liquid' | 'wave' | 'gradient-line' | 'skeleton';
  label?: string;
}> = ({ variant = 'liquid', label }) => {
  if (variant === 'skeleton') {
    return (
      <div className="space-y-2.5 w-full" role="status" aria-label={label || 'Loading'}>
        <div className="h-4 w-1/3 rounded-lg omnia-skeleton-shimmer" />
        <div className="h-24 w-full rounded-xl omnia-skeleton-shimmer" />
      </div>
    );
  }
  if (variant === 'gradient-line') {
    return (
      <div className="w-full space-y-1.5" role="status" aria-label={label || 'Loading'}>
        <div className="h-1.5 w-full rounded-full overflow-hidden bg-[var(--cadence-surface-muted)]">
          <div
            className="h-full w-1/2 rounded-full omnia-skeleton-shimmer"
            style={{ backgroundImage: 'linear-gradient(90deg, var(--cadence-accent), #38bdf8, #14b8a6)' }}
          />
        </div>
        {label && <div className="text-[11px] text-[var(--cadence-text-muted)]">{label}</div>}
      </div>
    );
  }
  if (variant === 'morph-logo') {
    return (
      <div className="inline-flex items-center gap-2.5" role="status">
        <svg viewBox="0 0 32 32" className="w-7 h-7" aria-hidden="true">
          <motion.rect
            x="4"
            y="4"
            width="24"
            height="24"
            rx={8}
            fill="none"
            stroke="var(--cadence-accent)"
            strokeWidth="2.5"
            animate={{ scale: [1, 0.88, 1], rotate: [0, 90, 180] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '16px 16px' }}
          />
          <motion.circle
            cx="16"
            cy="16"
            r="4.5"
            fill="var(--cadence-accent)"
            animate={{ scale: [0.85, 1.2, 0.85] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
        {label && <span className="text-xs text-[var(--cadence-text-muted)]">{label}</span>}
      </div>
    );
  }
  if (variant === 'wave') {
    return (
      <div className="inline-flex items-end gap-1 h-6" role="status" aria-label={label || 'Loading'}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="w-1 h-full rounded-full bg-[var(--cadence-accent)] omnia-wave-bar"
            style={{ animationDelay: `${i * 0.12}s` }}
          />
        ))}
        {label && <span className="ml-2 text-xs text-[var(--cadence-text-muted)]">{label}</span>}
      </div>
    );
  }
  if (variant === 'ring') {
    return (
      <div className="inline-flex items-center gap-2" role="status">
        <div className="w-5 h-5 rounded-full border-2 border-[var(--cadence-accent)]/25 border-t-[var(--cadence-accent)] animate-spin" />
        {label && <span className="text-xs text-[var(--cadence-text-muted)]">{label}</span>}
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-2.5" role="status">
      <div className="w-6 h-6 bg-[var(--cadence-accent)]/80 omnia-liquid-orb shadow-sm" />
      {label && <span className="text-xs text-[var(--cadence-text-muted)]">{label}</span>}
    </div>
  );
};
