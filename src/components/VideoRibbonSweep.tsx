import React, { useEffect, useState } from 'react';

interface VideoRibbonSweepProps {
  mode: 'intro' | 'conclusion';
  onFinished?: () => void;
}

/**
 * Faithfully reproduces the iconic sculptural light-blue S-curve ribbon sweep
 * from the uploaded reference video (00:00-00:04 opening, 00:19-00:20 closing):
 * a large diagonal curved sky-blue band sweeps smoothly across the viewport,
 * briefly showcases bold 3D embossed lettering (NO "WELCOME", NO "THANKS"),
 * then glides open diagonally so the interactive 3D Smart Flood Guard stays front-and-center.
 */
export const VideoRibbonSweep: React.FC<VideoRibbonSweepProps> = ({
  mode,
  onFinished,
}) => {
  const [stage, setStage] = useState<'enter' | 'reveal' | 'retract' | 'done'>('enter');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setStage('done');
      onFinished?.();
      return;
    }
    setStage('enter');
    const t1 = window.setTimeout(() => setStage('reveal'), 80);
    const t2 = window.setTimeout(() => setStage('retract'), 1850);
    const t3 = window.setTimeout(() => {
      setStage('done');
      onFinished?.();
    }, 2750);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [mode, onFinished]);

  if (stage === 'done') return null;

  const isIntro = mode === 'intro';
  const isRetract = stage === 'retract';
  const isReveal = stage === 'reveal';

  const bandTransform = isRetract
    ? isIntro
      ? 'translate3d(0%, -115%, 0) rotate(-11deg) scale(1.12)'
      : 'translate3d(0%, 115%, 0) rotate(11deg) scale(1.12)'
    : isReveal
    ? isIntro
      ? 'translate3d(0%, 0%, 0) rotate(-8deg) scale(1.04)'
      : 'translate3d(0%, 0%, 0) rotate(8deg) scale(1.04)'
    : isIntro
    ? 'translate3d(-16%, 22%, 0) rotate(-14deg) scale(1.18)'
    : 'translate3d(16%, -22%, 0) rotate(14deg) scale(1.18)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      style={{
        opacity: isRetract ? 0 : 1,
        transition: 'opacity 760ms cubic-bezier(0.22, 1, 0.36, 1) 120ms',
      }}
    >
      {/* Sweeping diagonal sculptural sky-blue ribbon band */}
      <div
        className="absolute -inset-x-[18%] top-[10%] flex h-[80%] items-center justify-center"
        style={{
          transform: bandTransform,
          transition: 'transform 980ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
      >
        <svg
          viewBox="0 0 1440 620"
          preserveAspectRatio="none"
          className="h-full w-full drop-shadow-[0_32px_48px_rgba(7,21,37,0.68)]"
        >
          <defs>
            <linearGradient id={`sfgRibbonFill-${mode}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00CFE8" />
              <stop offset="48%" stopColor="#48A9FF" />
              <stop offset="100%" stopColor="#1B7BB8" />
            </linearGradient>
            <linearGradient id={`sfgWaveCrest-${mode}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#EAF5FF" stopOpacity="0.96" />
              <stop offset="42%" stopColor="#8EDBFF" stopOpacity="0.9" />
              <stop offset="82%" stopColor="#00A6C4" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#071525" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Main thick diagonal sky-blue plane */}
          <path
            d="M -60,88 C 320,10 680,145 1040,72 C 1220,34 1380,48 1500,90 L 1500,520 C 1240,590 880,475 510,552 C 260,602 90,555 -60,498 Z"
            fill={`url(#sfgRibbonFill-${mode})`}
          />

          {/* Sculpted 3D twisting undulating wave crest gliding across top edge */}
          <path
            d="M -60,96 C 260,188 520,-28 840,92 C 1110,192 1320,40 1500,118 L 1500,162 C 1310,92 1090,236 825,134 C 515,18 250,230 -60,136 Z"
            fill={`url(#sfgWaveCrest-${mode})`}
          />

          {/* Subtle recessed lower shadow fold for true 3D ribbon thickness */}
          <path
            d="M -60,496 C 250,558 515,606 865,522 C 1125,460 1325,512 1500,520 L 1500,548 C 1315,546 1115,496 865,556 C 515,640 245,594 -60,528 Z"
            fill="#071525"
            opacity="0.52"
          />
        </svg>

        {/* Bold 3D embossed extruded lettering */}
        <div
          className="absolute inset-0 flex select-none flex-col items-center justify-center px-6 text-center"
          style={{
            opacity: isReveal ? 1 : 0,
            transform: isReveal
              ? 'translate3d(0, 0, 0) scale(1)'
              : 'translate3d(0, 22px, 0) scale(0.94)',
            transition: 'opacity 520ms ease 240ms, transform 680ms cubic-bezier(0.22, 1, 0.36, 1) 200ms',
          }}
        >
          <span
            className="font-mono-num text-[11px] font-bold uppercase tracking-[0.28em]"
            style={{ color: '#071525' }}
          >
            {isIntro ? 'PROJET TECHNOLOGIQUE · 1S9 · LPA' : 'ANTICIPER LE DANGER'}
          </span>
          <span
            className="font-display mt-1 font-extrabold uppercase leading-none tracking-tight"
            style={{
              fontSize: isIntro ? 'clamp(2.4rem, 7.2vw, 5.8rem)' : 'clamp(1.9rem, 5.2vw, 4.1rem)',
              color: '#EAF5FF',
              textShadow:
                '0 2px 0 #48A9FF, 0 5px 0 #1B7BB8, 0 9px 0 #102B46, 0 18px 34px rgba(7, 21, 37, 0.48)',
            }}
          >
            {isIntro ? 'SMART FLOOD GUARD' : 'PROTÉGER LES VIES'}
          </span>
        </div>
      </div>
    </div>
  );
};
