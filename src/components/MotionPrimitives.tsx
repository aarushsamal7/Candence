import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';

export const ScrollProgressBar: React.FC = () => {
  const { settings } = useApp();
  const barRef = useRef<HTMLDivElement | null>(null);
  const disabled = settings.reducedMotion || !settings.animationsEnabled;

  useEffect(() => {
    if (disabled) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = barRef.current;
      if (!el) return;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      el.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] z-50 origin-left pointer-events-none"
      style={{
        transform: 'scaleX(0)',
        transition: 'transform 90ms linear',
        background:
          'linear-gradient(90deg, var(--cadence-accent), #38bdf8, #f59e0b)',
      }}
    />
  );
};

interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  delay = 0,
  className = '',
}) => {
  const { settings } = useApp();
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
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -20px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [disabled]);

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={hostRef}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'none' : 'translate3d(0, 18px, 0) scale(0.99)',
        transitionProperty: 'opacity, transform',
        transitionDuration: '440ms',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        transitionDelay: `${Math.round(Math.min(delay, 0.28) * 1000)}ms`,
      }}
    >
      {children}
    </div>
  );
};

interface ViewTransitionProps {
  routeKey: string;
  children: React.ReactNode;
}

export const ViewTransition: React.FC<ViewTransitionProps> = ({ routeKey, children }) => {
  const { settings } = useApp();
  const disabled = settings.reducedMotion || !settings.animationsEnabled;

  if (disabled) {
    return <>{children}</>;
  }

  return (
    <div key={routeKey} className="cadence-view-enter">
      {children}
    </div>
  );
};
