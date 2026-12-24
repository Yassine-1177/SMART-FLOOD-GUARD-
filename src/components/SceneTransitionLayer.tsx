import React from 'react';
import { SceneId } from '../data/projectData';

export type TransitionKind = 'iris' | 'ribbon' | 'dive' | 'fade';

interface SceneTransitionLayerProps {
  active: boolean;
  kind: TransitionKind;
  targetScene: SceneId | null;
}

/**
 * Cinema-grade optical scene transitions coordinating with 3D camera sweeps
 * and progressive lighting transformations (no flat PowerPoint wipes).
 */
export const SceneTransitionLayer: React.FC<SceneTransitionLayerProps> = ({
  active,
  kind,
  targetScene,
}) => {
  const isWarm = targetScene === 'problematique' || targetScene === 'alerts';
  const accent = isWarm ? '#FF9D42' : '#00CFE8';

  if (kind === 'iris') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500"
        style={{ opacity: active ? 1 : 0 }}
      >
        {/* Outer volumetric lens vignette */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: active ? 0.92 : 0,
            background: isWarm
              ? 'radial-gradient(circle at 50% 50%, rgba(255,157,66,0.12) 0%, rgba(7,21,37,0.84) 52%, rgba(4,12,24,0.96) 100%)'
              : 'radial-gradient(circle at 50% 50%, rgba(0,207,232,0.14) 0%, rgba(16,43,70,0.84) 52%, rgba(7,21,37,0.96) 100%)',
          }}
        />
        {/* Counter-rotating optical aperture rings */}
        <div
          className="absolute left-1/2 top-1/2 h-[62vmax] w-[62vmax] -translate-x-1/2 -translate-y-1/2 rounded-full border transition-all duration-700"
          style={{
            borderColor: `${accent}55`,
            borderStyle: 'dashed',
            borderWidth: '1.5px',
            transform: active
              ? 'translate(-50%, -50%) scale(1.05) rotate(24deg)'
              : 'translate(-50%, -50%) scale(0.28) rotate(-42deg)',
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[42vmax] w-[42vmax] -translate-x-1/2 -translate-y-1/2 rounded-full border transition-all duration-700"
          style={{
            borderColor: `${accent}88`,
            borderWidth: '1px',
            transform: active
              ? 'translate(-50%, -50%) scale(1) rotate(-32deg)'
              : 'translate(-50%, -50%) scale(0.18) rotate(48deg)',
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </div>
    );
  }

  if (kind === 'ribbon') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500"
        style={{ opacity: active ? 1 : 0 }}
      >
        <div
          className="absolute -inset-y-14 w-[145%] transition-transform duration-700"
          style={{
            transform: active
              ? 'translateX(-14%) skewX(-16deg)'
              : 'translateX(-118%) skewX(-16deg)',
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            background:
              'linear-gradient(90deg, transparent 0%, rgba(72,169,255,0.2) 26%, rgba(0,207,232,0.44) 48%, rgba(16,43,70,0.68) 62%, rgba(7,21,37,0.94) 80%, rgba(7,21,37,0.98) 100%)',
          }}
        />
        {/* Crisp anamorphic edge flare line */}
        <div
          className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 transition-opacity duration-500"
          style={{
            opacity: active ? 0.72 : 0,
            background:
              'linear-gradient(90deg, transparent 8%, rgba(72,169,255,0.85) 50%, transparent 92%)',
          }}
        />
      </div>
    );
  }

  if (kind === 'dive') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden transition-opacity duration-500"
        style={{
          opacity: active ? 0.88 : 0,
          background:
            'linear-gradient(180deg, rgba(0,207,232,0.22) 0%, rgba(16,43,70,0.9) 46%, rgba(7,21,37,0.98) 100%)',
        }}
      >
        <div
          className="absolute inset-x-0 h-24 transition-transform duration-700"
          style={{
            transform: active ? 'translateY(65vh)' : 'translateY(-15vh)',
            background:
              'linear-gradient(180deg, transparent, rgba(72,169,255,0.42), transparent)',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-500"
      style={{
        opacity: active ? 0.62 : 0,
        background:
          'radial-gradient(circle at 50% 48%, rgba(16,43,70,0.58) 0%, rgba(7,21,37,0.95) 100%)',
      }}
    />
  );
};
