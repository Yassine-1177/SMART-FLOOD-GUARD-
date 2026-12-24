import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileText,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ORIGINAL_TEXT,
  PROBLEMATIQUE_POINTS,
  SceneId,
  SOLUTION_STEPS,
} from '../data/projectData';

export type FanVariant = 'problematique' | 'solution' | 'comparison';

interface FanSector {
  id: string;
  num: string;
  title: string;
  text: string;
  accentHex: string;
  accentSoft: string;
  darkTint: string;
  angleDeg: number;
}

interface RadialFanStageProps {
  variant: FanVariant;
  closing?: boolean;
  onNavigateScene?: (sceneId: SceneId) => void;
  onOpenSheets?: () => void;
  onCloseOverlay?: () => void;
}

const PROBLEMATIQUE_SECTORS: FanSector[] = [
  {
    id: 'p1',
    num: PROBLEMATIQUE_POINTS[0].num,
    title: PROBLEMATIQUE_POINTS[0].title,
    text: PROBLEMATIQUE_POINTS[0].text,
    accentHex: '#FF9D42',
    accentSoft: '#FFD1A1',
    darkTint: '#23130F',
    angleDeg: -56,
  },
  {
    id: 'p2',
    num: PROBLEMATIQUE_POINTS[1].num,
    title: PROBLEMATIQUE_POINTS[1].title,
    text: PROBLEMATIQUE_POINTS[1].text,
    accentHex: '#F04444',
    accentSoft: '#FCA5A5',
    darkTint: '#241016',
    angleDeg: -19,
  },
  {
    id: 'p3',
    num: PROBLEMATIQUE_POINTS[2].num,
    title: PROBLEMATIQUE_POINTS[2].title,
    text: PROBLEMATIQUE_POINTS[2].text,
    accentHex: '#F04444',
    accentSoft: '#FCA5A5',
    darkTint: '#241016',
    angleDeg: 19,
  },
  {
    id: 'p4',
    num: PROBLEMATIQUE_POINTS[3].num,
    title: PROBLEMATIQUE_POINTS[3].title,
    text: PROBLEMATIQUE_POINTS[3].text,
    accentHex: '#FF9D42',
    accentSoft: '#FFD1A1',
    darkTint: '#23130F',
    angleDeg: 56,
  },
];

const SOLUTION_SECTORS: FanSector[] = [
  {
    id: 's1',
    num: SOLUTION_STEPS[0].num,
    title: SOLUTION_STEPS[0].title,
    text: SOLUTION_STEPS[0].text,
    accentHex: '#00CFE8',
    accentSoft: '#BAE6FD',
    darkTint: '#0B243B',
    angleDeg: -56,
  },
  {
    id: 's2',
    num: SOLUTION_STEPS[1].num,
    title: SOLUTION_STEPS[1].title,
    text: SOLUTION_STEPS[1].text,
    accentHex: '#48A9FF',
    accentSoft: '#EAF5FF',
    darkTint: '#102B46',
    angleDeg: -19,
  },
  {
    id: 's3',
    num: SOLUTION_STEPS[2].num,
    title: SOLUTION_STEPS[2].title,
    text: SOLUTION_STEPS[2].text,
    accentHex: '#00CFE8',
    accentSoft: '#BAE6FD',
    darkTint: '#0B243B',
    angleDeg: 19,
  },
  {
    id: 's4',
    num: '04',
    title: 'SMART FLOOD GUARD',
    text: 'Surveillance hydrique autonome reliant capteurs étagés, LED graduées et alerte sonore immédiate.',
    accentHex: '#48A9FF',
    accentSoft: '#EAF5FF',
    darkTint: '#102B46',
    angleDeg: 56,
  },
];

const COMPARISON_SECTORS: FanSector[] = [
  {
    id: 'cp1',
    num: 'P1',
    title: 'Montée soudaine',
    text: PROBLEMATIQUE_POINTS[0].text,
    accentHex: '#FF9D42',
    accentSoft: '#FFD1A1',
    darkTint: '#23130F',
    angleDeg: -56,
  },
  {
    id: 'cp2',
    num: 'P2',
    title: 'Absence d’alerte',
    text: PROBLEMATIQUE_POINTS[2].text,
    accentHex: '#F04444',
    accentSoft: '#FCA5A5',
    darkTint: '#241016',
    angleDeg: -19,
  },
  {
    id: 'cs1',
    num: 'S1',
    title: '3 capteurs gradués',
    text: SOLUTION_STEPS[0].text,
    accentHex: '#48A9FF',
    accentSoft: '#EAF5FF',
    darkTint: '#102B46',
    angleDeg: 19,
  },
  {
    id: 'cs2',
    num: 'S2',
    title: 'LED & alerte sonore',
    text: SOLUTION_STEPS[2].text,
    accentHex: '#00CFE8',
    accentSoft: '#BAE6FD',
    darkTint: '#0B243B',
    angleDeg: 56,
  },
];

/**
 * High-precision industrial 3D machined radial armor blade.
 * Renders brushed steel outer rim, chamfered recessed titanium core,
 * milled structural louvers, micro-fasteners, glowing optical conduit,
 * and specular highlight sweep — while keeping the exact pivot rotation logic intact.
 */
const IndustrialBladeSvg: React.FC<{
  sector: FanSector;
  selected: boolean;
}> = ({ sector, selected }) => {
  const gradId = `blade-body-${sector.id}`;
  const steelId = `blade-steel-${sector.id}`;
  const sheenId = `blade-sheen-${sector.id}`;
  const glowId = `blade-glow-${sector.id}`;
  const clipId = `blade-clip-${sector.id}`;

  return (
    <svg
      viewBox="0 0 184 268"
      className="pointer-events-none block h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={steelId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={selected ? '#E2E8F0' : '#94A3B8'} />
          <stop offset="28%" stopColor="#334155" />
          <stop offset="56%" stopColor={selected ? '#CBD5E1' : '#64748B'} />
          <stop offset="82%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>

        <linearGradient id={gradId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor={sector.darkTint} stopOpacity="0.98" />
          <stop offset="48%" stopColor="#091A2E" stopOpacity="0.97" />
          <stop offset="100%" stopColor="#050F1E" stopOpacity="0.99" />
        </linearGradient>

        <linearGradient id={sheenId} x1="15%" y1="0%" x2="85%" y2="75%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={selected ? '0.26' : '0.16'} />
          <stop offset="32%" stopColor={sector.accentHex} stopOpacity="0.08" />
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={glowId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor={sector.accentSoft} stopOpacity="1" />
          <stop offset="42%" stopColor={sector.accentHex} stopOpacity="0.88" />
          <stop offset="100%" stopColor={sector.accentHex} stopOpacity="0.22" />
        </linearGradient>

        <clipPath id={clipId}>
          <path d="M 10,16 Q 92,0 174,16 L 116,262 Q 92,266 68,262 Z" />
        </clipPath>
      </defs>

      {/* Outer machined brushed-steel chassis silhouette */}
      <path
        d="M 5,13 Q 92,-4 179,13 L 118,264 Q 92,268 66,264 Z"
        fill={`url(#${steelId})`}
        stroke={selected ? sector.accentHex : 'rgba(148,163,184,0.5)'}
        strokeWidth={selected ? '2' : '1.2'}
      />

      {/* Inner recessed dark titanium armor plate */}
      <path
        d="M 12,18 Q 92,3 172,18 L 114,258 Q 92,262 70,258 Z"
        fill={`url(#${gradId})`}
        stroke="rgba(2,6,23,0.9)"
        strokeWidth="1.5"
      />

      {/* Milled industrial details clipped inside the armor cavity */}
      <g clipPath={`url(#${clipId})`}>
        {/* Specular brushed-metal sweep */}
        <path
          d="M -4,0 L 118,0 L 76,268 L -4,268 Z"
          fill={`url(#${sheenId})`}
        />

        {/* Horizontal precision concentric ribs */}
        {[58, 92, 126, 160, 194, 224].map((ry) => (
          <path
            key={ry}
            d={`M 18,${ry} Q 92,${ry - 9} 166,${ry}`}
            fill="none"
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="1"
          />
        ))}

        {/* Machined lateral truss ribs */}
        <path
          d="M 38,34 L 78,244"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="2.5"
        />
        <path
          d="M 146,34 L 106,244"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="2.5"
        />

        {/* Recessed telemetry louver vents inside lower-mid section */}
        {[142, 152, 162, 172].map((ly, i) => {
          const halfW = 28 - i * 3;
          return (
            <line
              key={ly}
              x1={92 - halfW}
              y1={ly}
              x2={92 + halfW}
              y2={ly}
              stroke={sector.accentHex}
              strokeOpacity={selected ? 0.48 : 0.24}
              strokeWidth="2"
              strokeLinecap="round"
            />
          );
        })}

        {/* Upper bevel armor plate flange */}
        <path
          d="M 16,20 Q 92,5 168,20 L 160,54 Q 92,42 24,54 Z"
          fill="rgba(255,255,255,0.045)"
          stroke={sector.accentHex}
          strokeOpacity={selected ? '0.68' : '0.32'}
          strokeWidth="1"
        />

        {/* Precision lower mounting collar bracket */}
        <path
          d="M 64,218 Q 92,213 120,218 L 114,258 L 70,258 Z"
          fill="rgba(30,41,59,0.88)"
          stroke="rgba(148,163,184,0.38)"
          strokeWidth="1"
        />
      </g>

      {/* Luminous curved outer bezel rail */}
      <path
        d="M 10,16 Q 92,0 174,16"
        fill="none"
        stroke={sector.accentHex}
        strokeWidth={selected ? '4' : '2.8'}
        strokeLinecap="round"
        style={{
          filter: selected ? `drop-shadow(0 0 8px ${sector.accentHex})` : undefined,
        }}
      />

      {/* Central optical power conduit linking turbine shaft to beacon node */}
      <line
        x1="92"
        y1="252"
        x2="92"
        y2="68"
        stroke={`url(#${glowId})`}
        strokeWidth={selected ? '2.6' : '1.8'}
        strokeDasharray={selected ? undefined : '8 5'}
      />

      {/* Precision dual side accent bars */}
      <path
        d="M 18,30 L 34,92"
        stroke={sector.accentHex}
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 166,30 L 150,92"
        stroke={sector.accentHex}
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Machined titanium corner hex rivets */}
      {[
        [24, 24],
        [160, 24],
        [52, 118],
        [132, 118],
        [75, 226],
        [109, 226],
      ].map(([rx, ry]) => (
        <g key={`${rx}-${ry}`}>
          <circle
            cx={rx}
            cy={ry}
            r="3.2"
            fill="#0F172A"
            stroke="#94A3B8"
            strokeWidth="0.9"
          />
          <circle cx={rx} cy={ry} r="1.1" fill={sector.accentHex} opacity={selected ? 1 : 0.72} />
        </g>
      ))}
    </svg>
  );
};

/**
 * Multi-ring machined turbine housing SVG for the shared central pivot hub.
 */
const TurbineHubRingsSvg: React.FC<{
  expanded: boolean;
  primaryAccent: string;
  secondaryAccent: string;
}> = ({ expanded, primaryAccent, secondaryAccent }) => {
  const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';
  return (
    <svg
      viewBox="0 0 200 200"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hub-bezel-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="35%" stopColor="#1E293B" />
          <stop offset="70%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>

      {/* Outer heavy notched gear ring rotating smoothly with blade sweep */}
      <g
        style={{
          transformOrigin: '100px 100px',
          transform: expanded ? 'rotate(36deg)' : 'rotate(-108deg)',
          transition: `transform 1050ms ${ease}`,
        }}
      >
        <circle
          cx="100"
          cy="100"
          r="92"
          fill="none"
          stroke="url(#hub-bezel-grad)"
          strokeWidth="6"
        />
        {Array.from({ length: 24 }).map((_, i) => {
          const deg = i * 15;
          const rad = (deg * Math.PI) / 180;
          const r1 = 87;
          const r2 = i % 3 === 0 ? 99 : 95;
          return (
            <line
              key={deg}
              x1={(100 + Math.cos(rad) * r1).toFixed(1)}
              y1={(100 + Math.sin(rad) * r1).toFixed(1)}
              x2={(100 + Math.cos(rad) * r2).toFixed(1)}
              y2={(100 + Math.sin(rad) * r2).toFixed(1)}
              stroke={i % 3 === 0 ? primaryAccent : '#94A3B8'}
              strokeWidth={i % 3 === 0 ? '2.4' : '1.4'}
              strokeLinecap="round"
              opacity={i % 3 === 0 ? 0.95 : 0.6}
            />
          );
        })}
      </g>

      {/* Counter-rotating precision vernier ring */}
      <g
        style={{
          transformOrigin: '100px 100px',
          transform: expanded ? 'rotate(-42deg)' : 'rotate(82deg)',
          transition: `transform 1150ms ${ease}`,
        }}
      >
        <circle
          cx="100"
          cy="100"
          r="78"
          fill="none"
          stroke={secondaryAccent}
          strokeWidth="2.2"
          strokeDasharray="16 8 4 8"
          opacity="0.9"
        />
        <circle
          cx="100"
          cy="100"
          r="72"
          fill="none"
          stroke="rgba(148,163,184,0.45)"
          strokeWidth="1.2"
        />
      </g>

      {/* 8 machined mounting bolts securing the central stator cap */}
      {Array.from({ length: 8 }).map((_, i) => {
        const rad = ((i * 45 + 22.5) * Math.PI) / 180;
        const bx = (100 + Math.cos(rad) * 66).toFixed(1);
        const by = (100 + Math.sin(rad) * 66).toFixed(1);
        return (
          <circle
            key={i}
            cx={bx}
            cy={by}
            r="2.6"
            fill="#0F172A"
            stroke="#CBD5E1"
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
};

/**
 * Futuristic industrial 180° semi-circular rotating mechanical fan mechanism:
 * - Preserves exact shared bottom-center pivot rotation (-56°, -19°, +19°, +56°)
 * - Preserves progressive staggered open/close synchronization & replay
 * - Adds interactive Fermer / Ouvrir mechanical toggle on the central turbine hub
 * - Upgrades all blades, outer caliper track, hub dome and telemetry cards to brushed steel / night-blue / cyan industrial 3D architecture
 */
export const RadialFanStage: React.FC<RadialFanStageProps> = ({
  variant,
  closing = false,
  onNavigateScene,
  onOpenSheets,
  onCloseOverlay,
}) => {
  const mechEase = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const [opened, setOpened] = useState(false);
  const [manualClosed, setManualClosed] = useState(false);
  const [textReady, setTextReady] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [showOriginalText, setShowOriginalText] = useState(false);

  const isProb = variant === 'problematique';
  const isComp = variant === 'comparison';
  const sectors = isComp
    ? COMPARISON_SECTORS
    : isProb
    ? PROBLEMATIQUE_SECTORS
    : SOLUTION_SECTORS;

  const primaryAccent = isProb ? '#FF9D42' : '#00CFE8';
  const secondaryAccent = isProb ? '#F04444' : '#48A9FF';
  const hubNumber = isComp ? '⇄' : isProb ? '02' : '03';

  useEffect(() => {
    setOpened(false);
    setManualClosed(false);
    setTextReady(false);
    setActiveIdx(null);
    let tText = 0;
    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        setOpened(true);
        tText = window.setTimeout(() => setTextReady(true), 460);
      });
      return () => cancelAnimationFrame(raf2);
    });
    return () => {
      cancelAnimationFrame(raf1);
      window.clearTimeout(tText);
    };
  }, [variant]);

  const isExpanded = opened && !closing && !manualClosed;
  const showText = textReady && !closing && !manualClosed;

  const toggleOpenClose = () => {
    setActiveIdx(null);
    if (manualClosed) {
      setManualClosed(false);
      setTextReady(false);
      window.setTimeout(() => setTextReady(true), 480);
    } else {
      setTextReady(false);
      setManualClosed(true);
    }
  };

  const replayFan = () => {
    setActiveIdx(null);
    setTextReady(false);
    setManualClosed(false);
    setOpened(false);
    window.setTimeout(() => {
      setOpened(true);
      window.setTimeout(() => setTextReady(true), 480);
    }, 320);
  };

  const stageW = 840;
  const stageH = 572;
  const pivotX = stageW / 2;
  const pivotY = 420;
  const hubBottom = stageH - pivotY;
  const activeSector = activeIdx !== null ? sectors[activeIdx] : null;

  return (
    <div
      className={`pointer-events-none flex w-full flex-col ${
        isComp
          ? 'items-center justify-center'
          : 'items-center justify-end lg:items-start lg:pl-2 xl:pl-6'
      }`}
    >
      {/* Desktop Futuristic Industrial 180° Rotating Mechanical Fan */}
      <div
        aria-label={
          isComp
            ? 'Rappel comparatif en éventail Problématique et Solution'
            : isProb
            ? 'Scène 2 — Mécanisme rotatif Problématique'
            : 'Scène 3 — Mécanisme rotatif Solution'
        }
        className="pointer-events-auto relative hidden h-[572px] w-[840px] items-end justify-center lg:flex lg:origin-bottom-left lg:-translate-x-2 lg:scale-[0.92] 2xl:scale-100"
      >
        <div className="relative h-full w-full">
          {/* Outer machined caliper protractor track & radial degree graduations */}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${stageW} ${stageH}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
            style={{
              opacity: isExpanded ? 1 : 0.18,
              transform: isExpanded ? 'scale(1)' : 'scale(0.68)',
              transformOrigin: `${pivotX}px ${pivotY}px`,
              transition: `opacity 620ms ease 140ms, transform 920ms ${mechEase} 100ms`,
            }}
          >
            {/* Outer heavy steel guide rail */}
            <path
              d={`M ${pivotX - 282},${pivotY} A 282,282 0 0,1 ${pivotX + 282},${pivotY}`}
              fill="none"
              stroke="rgba(148,163,184,0.34)"
              strokeWidth="4"
            />
            <path
              d={`M ${pivotX - 275},${pivotY} A 275,275 0 0,1 ${pivotX + 275},${pivotY}`}
              fill="none"
              stroke={isProb ? 'rgba(255,157,66,0.52)' : 'rgba(0,207,232,0.56)'}
              strokeWidth="1.5"
              strokeDasharray="10 6"
            />
            {/* Inner guide track */}
            <path
              d={`M ${pivotX - 196},${pivotY} A 196,196 0 0,1 ${pivotX + 196},${pivotY}`}
              fill="none"
              stroke={isProb ? 'rgba(240,68,68,0.30)' : 'rgba(72,169,255,0.34)'}
              strokeWidth="1.2"
            />
            {/* Precision horizontal baseline rail */}
            <line
              x1={pivotX - 306}
              y1={pivotY}
              x2={pivotX + 306}
              y2={pivotY}
              stroke="rgba(148,163,184,0.28)"
              strokeWidth="1.5"
            />
            {/* 37 vernier tick marks around the 180° arc */}
            {Array.from({ length: 37 }).map((_, i) => {
              const deg = -90 + i * 5;
              const rad = ((deg - 90) * Math.PI) / 180;
              const isMajor = i % 6 === 0;
              const isMid = i % 3 === 0;
              const rIn = isMajor ? 260 : isMid ? 266 : 270;
              const rOut = isMajor ? 290 : 284;
              const x1 = pivotX + Math.cos(rad) * rIn;
              const y1 = pivotY + Math.sin(rad) * rIn;
              const x2 = pivotX + Math.cos(rad) * rOut;
              const y2 = pivotY + Math.sin(rad) * rOut;
              return (
                <line
                  key={`tick-${deg}`}
                  x1={x1.toFixed(1)}
                  y1={y1.toFixed(1)}
                  x2={x2.toFixed(1)}
                  y2={y2.toFixed(1)}
                  stroke={
                    isMajor
                      ? primaryAccent
                      : isProb
                      ? 'rgba(255,157,66,0.38)'
                      : 'rgba(0,207,232,0.42)'
                  }
                  strokeWidth={isMajor ? '2.2' : '1'}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          {/* True Rotating Multi-Layered Industrial Armor Blades (coplanar — zero seam spikes!) */}
          {sectors.map((sec, idx) => {
            const isSelected = activeIdx === idx;
            const openDelay = idx * 85;
            const closeDelay = (sectors.length - 1 - idx) * 65;
            const delayMs = isExpanded ? openDelay : closeDelay;

            const wedgeAngle = isExpanded ? sec.angleDeg : 0;
            const wedgeScale = isExpanded ? (isSelected ? 1.04 : 1) : 0.24;

            return (
              <button
                key={`wedge-${sec.id}`}
                type="button"
                aria-label={`${sec.num} ${sec.title}`}
                onClick={() => setActiveIdx(isSelected ? null : idx)}
                style={{
                  position: 'absolute',
                  left: '50%',
                  bottom: `${hubBottom}px`,
                  width: '166px',
                  height: '266px',
                  marginLeft: '-83px',
                  transformOrigin: '50% 100%',
                  transform: `rotate(${wedgeAngle}deg) scale(${wedgeScale})`,
                  opacity: isExpanded
                    ? activeIdx !== null && !isSelected
                      ? 0.56
                      : 1
                    : 0,
                  filter: isSelected
                    ? `drop-shadow(0 16px 26px rgba(0,0,0,0.65)) drop-shadow(0 0 18px ${sec.accentHex}55)`
                    : 'drop-shadow(0 12px 20px rgba(0,0,0,0.5))',
                  transition: `transform ${isExpanded ? 940 : 720}ms ${mechEase} ${delayMs}ms, opacity ${isExpanded ? 440 : 380}ms ease ${delayMs}ms, filter 240ms ease`,
                  zIndex: isSelected ? 20 : 10 + idx,
                  cursor: 'pointer',
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                }}
              >
                <IndustrialBladeSvg sector={sec} selected={isSelected} />
                {/* Upright beveled metallic index beacon mounted near outer rim */}
                <span
                  className="font-mono-num absolute top-9 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border-2 text-[11px] font-bold text-[#F2F6FA]"
                  style={{
                    borderColor: sec.accentHex,
                    background:
                      'radial-gradient(circle at 35% 30%, #1E3A5F, #071426 78%)',
                    boxShadow: `0 0 14px ${sec.accentHex}66, inset 0 1px 2px rgba(255,255,255,0.28)`,
                    transform: `rotateZ(${-wedgeAngle}deg)`,
                    transition: `transform ${isExpanded ? 940 : 720}ms ${mechEase} ${delayMs}ms`,
                  }}
                >
                  {sec.num}
                </span>
              </button>
            );
          })}

          {/* Chamfered Industrial Telemetry Cards Fanned Outside the Blades */}
          {sectors.map((sec, idx) => {
            const isSelected = activeIdx === idx;
            const posCoords = [
              { x: 108, y: 318 },
              { x: 256, y: 106 },
              { x: 576, y: 106 },
              { x: 708, y: 318 },
            ][idx];
            const cx = posCoords.x;
            const cy = posCoords.y;
            const leftSide = sec.angleDeg < 0;
            const delayMs = showText ? idx * 75 : (sectors.length - 1 - idx) * 35;

            return (
              <button
                key={`lbl-${sec.id}`}
                type="button"
                onClick={() => setActiveIdx(isSelected ? null : idx)}
                style={{
                  position: 'absolute',
                  left: `${cx}px`,
                  top: `${cy}px`,
                  width: '198px',
                  transform: showText
                    ? `translate(-50%, -50%) translate3d(0, 0, ${isSelected ? 42 : 0}px)`
                    : `translate(-50%, -50%) translate3d(${leftSide ? '20px' : '-20px'}, 16px, 0)`,
                  opacity: showText
                    ? activeIdx !== null && !isSelected
                      ? 0.56
                      : 1
                    : 0,
                  borderColor: isSelected
                    ? sec.accentHex
                    : 'rgba(148,163,184,0.34)',
                  background: isSelected
                    ? 'linear-gradient(155deg, rgba(16,43,70,0.97), rgba(7,21,37,0.98))'
                    : 'linear-gradient(155deg, rgba(16,43,70,0.92), rgba(7,21,37,0.96))',
                  boxShadow: isSelected
                    ? `0 14px 36px rgba(0,0,0,0.6), 0 0 22px ${sec.accentHex}38, inset 0 1px 0 ${sec.accentHex}`
                    : '0 10px 26px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.08)',
                  transition: `opacity ${showText ? 420 : 180}ms ease ${delayMs}ms, transform ${showText ? 560 : 220}ms ${mechEase} ${delayMs}ms, border-color 200ms ease`,
                  zIndex: isSelected ? 35 : 24,
                }}
                className="cursor-pointer overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-[#EAF5FF]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px]"
                  style={{
                    background: `linear-gradient(90deg, ${sec.accentHex}, transparent 82%)`,
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <p
                    className="font-mono-num text-[10px] font-bold tracking-widest"
                    style={{ color: sec.accentHex }}
                  >
                    MODULE {sec.num}
                  </p>
                </div>
                <p className="font-display mt-0.5 text-[12px] font-semibold leading-snug text-[#EAF5FF]">
                  {sec.title}
                </p>
                <p className="mt-1 text-[10.5px] leading-snug text-[#CFE3F5]">
                  {sec.text}
                </p>
              </button>
            );
          })}

          {/* Multi-Ring Machined Central Turbine Hub */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: `${hubBottom}px`,
              width: '186px',
              height: '186px',
              transform: isExpanded
                ? 'translate(-50%, 50%) scale(1)'
                : 'translate(-50%, 50%) scale(0.84)',
              transition: `transform 760ms ${mechEase}`,
              zIndex: 28,
            }}
            className="pointer-events-none flex items-center justify-center"
          >
            <TurbineHubRingsSvg
              expanded={isExpanded}
              primaryAccent={isComp ? '#48A9FF' : primaryAccent}
              secondaryAccent={isComp ? '#00CFE8' : secondaryAccent}
            />

            {/* Domed sapphire-titanium central stator cap */}
            <div
              style={{
                background: isProb
                  ? 'radial-gradient(circle at 34% 26%, #4B1D1E 0%, #102B46 58%, #071525 100%)'
                  : 'radial-gradient(circle at 34% 26%, #13516E 0%, #102B46 58%, #071525 100%)',
                boxShadow: `0 16px 42px rgba(0,0,0,0.72), 0 0 32px ${
                  isComp ? '#00CFE8' : primaryAccent
                }35, inset 0 1px 2px rgba(255,255,255,0.22)`,
              }}
              className="pointer-events-auto relative flex h-[128px] w-[128px] flex-col items-center justify-center rounded-full border border-[#48A9FF]/28 text-center"
            >
              {isProb ? (
                <ShieldAlert className="h-3.5 w-3.5 text-[#FF9D42]" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-[#00CFE8]" />
              )}
              <span
                className="font-display text-[26px] font-extrabold leading-none tracking-tight text-[#EAF5FF]"
                style={{
                  textShadow: `0 0 16px ${isComp ? '#00CFE8' : primaryAccent}77`,
                }}
              >
                {hubNumber}
              </span>
              <span
                className="font-mono-num mt-0.5 text-[8.5px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: isComp ? '#48A9FF' : primaryAccent }}
              >
                {isComp ? 'Synthèse' : isProb ? 'Problème' : 'Solution'}
              </span>

              <div className="mt-1.5 flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleOpenClose}
                  title={
                    manualClosed
                      ? 'Déployer les panneaux'
                      : 'Replier les panneaux'
                  }
                  className="inline-flex cursor-pointer items-center gap-0.5 rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[8.5px] font-semibold text-[#F2F6FA] transition-colors hover:bg-white/22"
                >
                  {manualClosed ? (
                    <ChevronUp className="h-2.5 w-2.5" />
                  ) : (
                    <ChevronDown className="h-2.5 w-2.5" />
                  )}
                  {manualClosed ? 'Ouvrir' : 'Fermer'}
                </button>
                <button
                  type="button"
                  onClick={replayFan}
                  aria-label="Rejouer l’ouverture mécanique"
                  title="Rejouer l’ouverture mécanique"
                  className="inline-flex h-[18px] w-[18px] cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-[#F2F6FA] transition-colors hover:bg-white/22"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Focused Detail Popover */}
          {activeSector && showText && (
            <div
              className="absolute top-2 left-1/2 z-40 w-[448px] -translate-x-1/2 rounded-xl border px-4 py-3 text-left text-[#F2F6FA] shadow-2xl"
              style={{
                background: 'rgba(6, 17, 32, 0.96)',
                borderColor: activeSector.accentHex,
                boxShadow: `0 18px 42px rgba(0,0,0,0.65), 0 0 24px ${activeSector.accentHex}28`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p
                    className="font-mono-num text-[10px] font-bold tracking-widest"
                    style={{ color: activeSector.accentHex }}
                  >
                    MODULE {activeSector.num} · DÉTAIL
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#F2F6FA]">
                    {activeSector.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIdx(null)}
                  aria-label="Fermer le détail"
                  className="cursor-pointer rounded-md p-1 text-[#94A3B8] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#E2E8F0]">
                {activeSector.text}
              </p>
            </div>
          )}

          {/* Action Strip Below Turbine Hub */}
          <div
            className="absolute bottom-2 left-1/2 z-40 flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5"
            style={{
              background: 'rgba(6, 17, 32, 0.94)',
              borderColor: 'rgba(148,163,184,0.32)',
              opacity: opened && !closing ? 1 : 0,
              transform: opened && !closing ? 'translate(-50%, 0)' : 'translate(-50%, 14px)',
              transition: 'opacity 420ms ease 220ms, transform 480ms ease 220ms',
            }}
          >
            {isComp && onCloseOverlay ? (
              <button
                type="button"
                onClick={onCloseOverlay}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#00CFE8] px-3.5 py-1 text-xs font-semibold text-[#071525] hover:bg-[#48A9FF]"
              >
                <X className="h-3.5 w-3.5" />
                Fermer le rappel
              </button>
            ) : isProb ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowOriginalText((s) => !s)}
                  className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium text-[#EAF5FF] hover:bg-white/10"
                >
                  {showOriginalText ? 'Masquer fiche 1' : 'Texte fiche 1'}
                </button>
                {onOpenSheets && (
                  <button
                    type="button"
                    onClick={onOpenSheets}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[#FF9D42] hover:bg-white/10"
                  >
                    <FileText className="h-3 w-3" />
                    Fiche 1
                  </button>
                )}
                {onNavigateScene && (
                  <button
                    type="button"
                    onClick={() => onNavigateScene('solution')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF9D42] px-3.5 py-1 text-xs font-semibold text-[#071525] transition-colors hover:bg-[#ffb36b]"
                  >
                    Découvrir notre solution
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            ) : (
              <>
                {onOpenSheets && (
                  <button
                    type="button"
                    onClick={onOpenSheets}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[#48A9FF] hover:bg-white/10"
                  >
                    <FileText className="h-3 w-3" />
                    Documentation
                  </button>
                )}
                {onNavigateScene && (
                  <button
                    type="button"
                    onClick={() => onNavigateScene('alerts')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#00CFE8] px-3.5 py-1 text-xs font-semibold text-[#071525] transition-colors hover:bg-[#48A9FF]"
                  >
                    Voir les trois niveaux d’alerte
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
          </div>

          {isProb && showOriginalText && isExpanded && (
            <div className="sfg-panel-dark absolute top-2 left-1/2 z-40 w-[520px] -translate-x-1/2 rounded-xl border border-[#FF9D42]/55 p-3.5 text-xs leading-relaxed text-[#EAF5FF]">
              {ORIGINAL_TEXT}
            </div>
          )}
        </div>
      </div>

      {/* Responsive Mobile / Tablet Industrial Card Stack */}
      <div
        className="pointer-events-auto sfg-panel-dark sfg-scroll flex max-h-[68dvh] w-full max-w-md flex-col gap-2.5 overflow-y-auto rounded-2xl border p-4 text-[#EAF5FF] lg:hidden"
        style={{
          borderColor: `${primaryAccent}55`,
          transformOrigin: '50% 100%',
          transform: opened && !closing
            ? 'perspective(900px) rotateX(0deg) scale(1)'
            : 'perspective(900px) rotateX(22deg) scale(0.9)',
          opacity: opened && !closing ? 1 : 0,
          transition: `transform 580ms ${mechEase}, opacity 420ms ease`,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p
              className="font-mono-num text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: primaryAccent }}
            >
              {isComp
                ? 'Synthèse'
                : isProb
                ? 'Scène 02 · Problématique'
                : 'Scène 03 · Solution'}
            </p>
            <h2 className="font-display text-lg font-bold text-[#F2F6FA]">
              {isComp
                ? 'Problématique → Solution'
                : isProb
                ? 'La montée soudaine des eaux'
                : 'Surveillance hydrique autonome'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleOpenClose}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-white/8 px-2 py-1 text-[10px] font-semibold text-[#F2F6FA]"
            >
              {manualClosed ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
              {manualClosed ? 'Ouvrir' : 'Fermer'}
            </button>
            {isComp && onCloseOverlay && (
              <button
                type="button"
                onClick={onCloseOverlay}
                aria-label="Fermer le rappel"
                className="rounded-lg border border-white/15 p-1.5 text-[#F2F6FA]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {!manualClosed && (
          <div className="grid grid-cols-1 gap-2">
            {sectors.map((s, i) => (
              <div
                key={s.id}
                className="relative overflow-hidden rounded-xl border border-[#48A9FF]/22 bg-[#102B46]/60 p-3"
                style={{
                  transformOrigin: '50% 100%',
                  transform: isExpanded
                    ? 'rotateZ(0deg) translateY(0)'
                    : `rotateZ(${(i - 1.5) * 6}deg) translateY(12px)`,
                  transition: `transform 540ms ${mechEase} ${i * 75}ms`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px]"
                  style={{
                    background: `linear-gradient(90deg, ${s.accentHex}, transparent 82%)`,
                  }}
                />
                <p
                  className="font-mono-num text-[10px] font-bold tracking-wider"
                  style={{ color: s.accentHex }}
                >
                  MODULE {s.num} · {s.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#CFE3F5]">
                  {s.text}
                </p>
              </div>
            ))}
          </div>
        )}

        {!isComp && onNavigateScene && (
          <div className="flex items-center justify-end pt-1">
            <button
              type="button"
              onClick={() => onNavigateScene(isProb ? 'solution' : 'alerts')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-[#071525]"
              style={{ backgroundColor: primaryAccent }}
            >
              {isProb
                ? 'Découvrir notre solution'
                : 'Voir les trois niveaux d’alerte'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
