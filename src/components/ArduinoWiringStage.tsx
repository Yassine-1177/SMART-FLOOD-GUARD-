import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Cable,
  Cpu,
  Eye,
  EyeOff,
  Info,
  Zap,
} from 'lucide-react';
import {
  ARDUINO_CONDITIONS,
  ARDUINO_WIRING_CONNECTIONS,
  ArduinoWiringConnection,
  SceneId,
} from '../data/projectData';

interface ArduinoWiringStageProps {
  activeConditionIdx: number;
  onSelectCondition: (idx: number) => void;
  onNavigateScene: (next: SceneId) => void;
  animationsPaused: boolean;
  showTable: boolean;
  onToggleTable: () => void;
}

interface WirePathDef {
  connId: string;
  d: string;
  start: [number, number];
  end: [number, number];
  labelPos: [number, number];
}

/**
 * Clean, breadboard-style overhead routing:
 *  - Sensor inputs (D8, D9, D10) arc cleanly ABOVE the PCB straight down into
 *    the top DIGITAL header — zero overlap with USB, RESET, or "ARDUINO UNO R3".
 *  - LED outputs (D11, D12, D13) leave upward/rightward into 220 Ω resistors.
 *  - Buzzer output (D7) sweeps cleanly above the top arc down the right channel.
 */
const SIGNAL_WIRE_PATHS: Record<string, WirePathDef> = {
  'sensor-low': {
    connId: 'sensor-low',
    d: 'M 216 112 L 268 112 C 304 112, 304 82, 434 82 C 458 82, 466 88, 466 145',
    start: [216, 112],
    end: [466, 145],
    labelPos: [306, 82],
  },
  'sensor-mid': {
    connId: 'sensor-mid',
    d: 'M 216 218 L 280 218 C 314 218, 300 62, 456 62 C 482 62, 492 70, 492 145',
    start: [216, 218],
    end: [492, 145],
    labelPos: [340, 62],
  },
  'sensor-high': {
    connId: 'sensor-high',
    d: 'M 216 324 L 296 324 C 326 324, 306 42, 482 42 C 508 42, 518 52, 518 145',
    start: [216, 324],
    end: [518, 145],
    labelPos: [378, 42],
  },
  'led-green': {
    connId: 'led-green',
    d: 'M 544 145 C 544 82, 640 82, 722 82',
    start: [544, 145],
    end: [722, 82],
    labelPos: [640, 82],
  },
  'led-orange': {
    connId: 'led-orange',
    d: 'M 570 145 C 570 112, 650 166, 722 166',
    start: [570, 145],
    end: [722, 166],
    labelPos: [656, 154],
  },
  'led-red': {
    connId: 'led-red',
    d: 'M 596 145 C 636 145, 644 250, 722 250',
    start: [596, 145],
    end: [722, 250],
    labelPos: [656, 250],
  },
  'buzzer-main': {
    connId: 'buzzer-main',
    d: 'M 440 145 C 440 96, 696 96, 696 330 C 696 352, 706 352, 722 352',
    start: [440, 145],
    end: [722, 352],
    labelPos: [696, 304],
  },
};

export const ArduinoWiringStage: React.FC<ArduinoWiringStageProps> = ({
  activeConditionIdx,
  onSelectCondition,
  onNavigateScene,
  animationsPaused,
  showTable,
  onToggleTable,
}) => {
  const [selectedConnId, setSelectedConnId] = useState<string | null>(null);
  const [hoveredConnId, setHoveredConnId] = useState<string | null>(null);

  const currentCondition =
    ARDUINO_CONDITIONS[activeConditionIdx] ?? ARDUINO_CONDITIONS[0];

  const connById = useMemo(() => {
    const map: Record<string, ArduinoWiringConnection> = {};
    for (const c of ARDUINO_WIRING_CONNECTIONS) map[c.id] = c;
    return map;
  }, []);

  const activeInspectId = hoveredConnId ?? selectedConnId;
  const activeInspect = activeInspectId ? connById[activeInspectId] : null;

  const isConnActive = (c: ArduinoWiringConnection): boolean =>
    c.activeConditions.includes(activeConditionIdx as 0 | 1 | 2);

  const toggleSelect = (id: string) => {
    setSelectedConnId((prev) => (prev === id ? null : id));
  };

  const sensorY: Record<string, number> = {
    'sensor-low': 112,
    'sensor-mid': 218,
    'sensor-high': 324,
  };

  const ledMeta: Array<{
    id: string;
    y: number;
    label: string;
    color: string;
    glow: string;
    pin: string;
  }> = [
    { id: 'led-green', y: 82, label: 'LED Verte', color: '#22C55E', glow: '#4ADE80', pin: 'D11' },
    { id: 'led-orange', y: 166, label: 'LED Orange', color: '#F97316', glow: '#FB923C', pin: 'D12' },
    { id: 'led-red', y: 250, label: 'LED Rouge', color: '#EF4444', glow: '#F87171', pin: 'D13' },
  ];

  const d13High = currentCondition.outputs.pin13 === 1;
  const buzzerHigh = currentCondition.outputs.pin7 === 1;

  return (
    <main
      aria-label="Scène 8 — Câblage électronique Arduino"
      className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-3 pt-[62px] pb-[70px] sm:px-5 md:pt-[68px] md:pb-[102px]"
    >
      <div className="pointer-events-auto sfg-panel-dark flex max-h-full w-full max-w-[1160px] flex-col overflow-hidden rounded-2xl border border-[#00CFE8]/28 text-[#EAF5FF] transition-all duration-500 ease-out">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#48A9FF]/16 px-4 py-2.5 sm:px-5">
          <div className="min-w-0">
            <p className="font-mono-num flex items-center gap-1.5 text-[10.5px] font-medium text-[#00CFE8]">
              <Cable className="h-3.5 w-3.5 shrink-0" />
              Scène 08 · Câblage électronique Arduino
            </p>
            <h2 className="font-display text-base font-bold tracking-tight text-[#EAF5FF] sm:text-lg">
              Montage technique sur carte Arduino Uno R3
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleTable}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#00CFE8]/35 bg-[#102B46]/80 px-3 py-1.5 text-[11px] font-medium text-[#EAF5FF] transition-colors hover:bg-[#102B46] sm:text-xs"
            >
              {showTable ? <EyeOff className="h-3.5 w-3.5 text-[#00CFE8]" /> : <Eye className="h-3.5 w-3.5 text-[#00CFE8]" />}
              {showTable ? 'Masquer le tableau' : 'Tableau des connexions'}
            </button>

            <button
              type="button"
              onClick={() => onNavigateScene('arduino')}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00CFE8] px-3 py-1.5 text-[11px] font-semibold text-[#071525] shadow-[0_8px_20px_rgba(0,207,232,0.28)] transition-colors hover:bg-[#48A9FF] sm:text-xs"
            >
              <Cpu className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Passer à la programmation Arduino</span>
              <span className="sm:hidden">Code Arduino</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="sfg-scroll flex-1 space-y-2.5 overflow-y-auto px-3 py-2.5 sm:px-5 sm:py-3">
          {/* Interactive Condition Selector (synced with live Arduino logic!) */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ARDUINO_CONDITIONS.map((cond, idx) => {
              const active = idx === activeConditionIdx;
              return (
                <button
                  key={cond.id}
                  type="button"
                  onClick={() => onSelectCondition(idx)}
                  style={
                    active
                      ? {
                          borderColor: cond.accentHex,
                          backgroundColor: `${cond.accentHex}22`,
                        }
                      : undefined
                  }
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left transition-all ${
                    active
                      ? 'text-white shadow-sm'
                      : 'border-white/12 bg-white/[0.04] text-[#CBD5E1] hover:border-white/28 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-mono-num text-[10.5px] font-bold">
                      D8={cond.inputs.pin8} · D9={cond.inputs.pin9} · D10={cond.inputs.pin10}
                    </p>
                    <p className="truncate text-[10.5px] opacity-90">{cond.badge}</p>
                  </div>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: active ? cond.accentHex : 'rgba(148,163,184,0.35)',
                      boxShadow: active ? `0 0 10px ${cond.accentHex}` : 'none',
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Interactive SVG Arduino Uno R3 Wiring Diagram */}
          <div className="relative overflow-hidden rounded-xl border border-[#00CFE8]/22 bg-[#040E1B]/82 p-2">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[#9EC0DC]">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3 w-3 text-[#00CFE8]" />
                Cliquez ou survolez un fil / composant pour inspecter son brochage exact.
              </span>
              <span className="font-mono-num text-[#48A9FF]">
                Entrées : D8, D9, D10 · Sorties : D11, D12, D13, D7
              </span>
            </div>

            <div className="overflow-x-auto">
              <svg
                viewBox="0 0 996 426"
                role="img"
                aria-label="Schéma de câblage détaillé reliant 3 capteurs d'eau, 3 LED avec résistances 220 ohms et un buzzer à une carte Arduino Uno R3"
                className="mx-auto block h-auto max-h-[395px] w-full min-w-[540px] select-none md:max-h-[415px]"
              >
                <defs>
                  <linearGradient id="unoPcbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0E6F88" />
                    <stop offset="55%" stopColor="#0A546A" />
                    <stop offset="100%" stopColor="#083F52" />
                  </linearGradient>
                  <linearGradient id="usbMetalGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#E2E8F0" />
                    <stop offset="50%" stopColor="#94A3B8" />
                    <stop offset="100%" stopColor="#CBD5E1" />
                  </linearGradient>
                  <linearGradient id="sensorBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1E293B" />
                    <stop offset="100%" stopColor="#0F172A" />
                  </linearGradient>
                  <filter id="wireGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="3.2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="ledBloom" x="-80%" y="-80%" width="260%" height="260%">
                    <feGaussianBlur stdDeviation="7" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Subtle engineering schematic grid */}
                <g opacity="0.16" stroke="#38D9FF" strokeWidth="0.6">
                  {Array.from({ length: 19 }).map((_, i) => (
                    <line key={`vg-${i}`} x1={i * 53 + 20} y1={10} x2={i * 53 + 20} y2={416} />
                  ))}
                  {Array.from({ length: 9 }).map((_, i) => (
                    <line key={`hg-${i}`} x1={12} y1={i * 50 + 16} x2={984} y2={i * 50 + 16} />
                  ))}
                </g>

                {/* ========================================================= */}
                {/* COMMON POWER RAILS (+5V red & GND slate-black)            */}
                {/* ========================================================= */}
                <path
                  d="M 468 326 L 468 392 L 50 392 L 50 100 L 66 100 M 50 206 L 66 206 M 50 312 L 66 312"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="2.1"
                  strokeOpacity="0.62"
                  strokeDasharray="6 3"
                />
                <path
                  d="M 494 326 L 494 408 L 32 408 L 32 126 L 66 126 M 32 232 L 66 232 M 32 338 L 66 338"
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="2.1"
                  strokeOpacity="0.72"
                />
                <path
                  d="M 520 326 L 520 408 L 948 408 L 948 96 L 906 96 M 948 180 L 906 180 M 948 264 L 906 264 M 948 366 L 906 366"
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="2.1"
                  strokeOpacity="0.72"
                />
                <text x="58" y="386" fill="#FCA5A5" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                  +5V (rail commun)
                </text>
                <text x="58" y="403" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                  GND (masse commune)
                </text>

                {/* ========================================================= */}
                {/* ARDUINO UNO R3 BOARD (CENTER)                             */}
                {/* ========================================================= */}
                <g transform="translate(340, 128)">
                  <rect x="6" y="10" width="308" height="214" rx="12" fill="#000000" opacity="0.45" />
                  <path
                    d="M 10 0 L 298 0 L 310 12 L 310 182 L 302 190 L 302 204 L 294 212 L 10 212 L 0 202 L 0 10 Z"
                    fill="url(#unoPcbGrad)"
                    stroke="#38D9FF"
                    strokeWidth="1.4"
                    strokeOpacity="0.58"
                  />
                  <rect
                    x="8"
                    y="8"
                    width="292"
                    height="196"
                    rx="6"
                    fill="none"
                    stroke="#E0F2FE"
                    strokeOpacity="0.2"
                    strokeWidth="1"
                  />

                  {/* Mounting holes */}
                  {[
                    [16, 16],
                    [292, 16],
                    [16, 196],
                    [284, 196],
                  ].map(([cx, cy], idx) => (
                    <circle
                      key={`hole-${idx}`}
                      cx={cx}
                      cy={cy}
                      r="6.5"
                      fill="#040D1A"
                      stroke="#F8FAFC"
                      strokeWidth="1.2"
                      strokeOpacity="0.7"
                    />
                  ))}

                  {/* USB Type-B Connector */}
                  <rect x="-24" y="28" width="58" height="50" rx="4" fill="url(#usbMetalGrad)" stroke="#475569" strokeWidth="1.2" />
                  <rect x="-22" y="34" width="12" height="38" rx="1.5" fill="#64748B" />
                  <text x="10" y="57" textAnchor="middle" fill="#1E293B" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    USB
                  </text>

                  {/* DC Barrel Power Jack */}
                  <rect x="-18" y="144" width="54" height="40" rx="3" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
                  <circle cx="-2" cy="164" r="7" fill="#020617" stroke="#475569" strokeWidth="1" />

                  {/* Red RESET Button */}
                  <rect x="44" y="16" width="22" height="16" rx="3" fill="#CBD5E1" />
                  <circle cx="55" cy="24" r="5" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
                  <text x="55" y="42" textAnchor="middle" fill="#BAE6FD" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
                    RESET
                  </text>

                  {/* Voltage regulator & capacitors */}
                  <rect x="52" y="128" width="24" height="22" rx="2" fill="#0F172A" stroke="#64748B" strokeWidth="0.9" />
                  <circle cx="62" cy="176" r="10" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
                  <path d="M 52 176 A 10 10 0 0 1 72 176 Z" fill="#1E293B" />

                  {/* 16 MHz Crystal Oscillator */}
                  <rect x="108" y="104" width="34" height="14" rx="7" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
                  <text x="125" y="113.5" textAnchor="middle" fill="#0F172A" fontSize="6.2" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    16MHz
                  </text>

                  {/* ATMEGA328P DIP-28 */}
                  <g transform="translate(106, 132)">
                    <rect x="0" y="0" width="154" height="36" rx="3" fill="#0B1120" stroke="#334155" strokeWidth="1.2" />
                    <path d="M 0 12 A 6 6 0 0 1 0 24" fill="#0A546A" stroke="#334155" strokeWidth="0.8" />
                    {Array.from({ length: 14 }).map((_, i) => (
                      <React.Fragment key={`pin-${i}`}>
                        <rect x={6 + i * 10.6} y="-5" width="4" height="5" fill="#CBD5E1" />
                        <rect x={6 + i * 10.6} y="36" width="4" height="5" fill="#CBD5E1" />
                      </React.Fragment>
                    ))}
                    <text x="77" y="21" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                      ATMEGA328P-PU
                    </text>
                  </g>

                  {/* Onboard LEDs (ON & L on D13) */}
                  <g transform="translate(232, 62)">
                    <rect x="0" y="0" width="12" height="6" rx="1" fill={d13High ? '#FACC15' : '#475569'} />
                    {d13High && <circle cx="6" cy="3" r="6" fill="#FACC15" opacity="0.55" filter="url(#ledBloom)" />}
                    <text x="17" y="6" fill="#E0F2FE" fontSize="7" fontFamily="JetBrains Mono, monospace">L</text>

                    <rect x="0" y="16" width="12" height="6" rx="1" fill="#22C55E" />
                    <circle cx="6" cy="19" r="5" fill="#22C55E" opacity="0.45" />
                    <text x="17" y="22" fill="#E0F2FE" fontSize="7" fontFamily="JetBrains Mono, monospace">ON</text>
                  </g>

                  {/* Crisp unobstructed Arduino Uno R3 Logo */}
                  <text
                    x="154"
                    y="72"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="16"
                    fontWeight="800"
                    letterSpacing="1.6"
                    fontFamily="Outfit, sans-serif"
                  >
                    ARDUINO
                  </text>
                  <text
                    x="154"
                    y="88"
                    textAnchor="middle"
                    fill="#7DD3FC"
                    fontSize="10"
                    fontWeight="700"
                    letterSpacing="2.2"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    UNO R3
                  </text>

                  {/* DIGITAL (PWM~) Header Bar (D7 .. D13) */}
                  <rect x="86" y="12" width="184" height="24" rx="2" fill="#0B1120" stroke="#475569" strokeWidth="1" />
                  <text x="178" y="56" textAnchor="middle" fill="#BAE6FD" fontSize="6.8" fontFamily="JetBrains Mono, monospace">
                    DIGITAL (BROCHES UTILISÉES)
                  </text>
                  {[
                    { pin: 'D7', x: 100, color: '#FACC15', id: 'buzzer-main' },
                    { pin: 'D8', x: 126, color: '#38BDF8', id: 'sensor-low' },
                    { pin: 'D9', x: 152, color: '#0EA5E9', id: 'sensor-mid' },
                    { pin: 'D10', x: 178, color: '#818CF8', id: 'sensor-high' },
                    { pin: 'D11', x: 204, color: '#22C55E', id: 'led-green' },
                    { pin: 'D12', x: 230, color: '#F97316', id: 'led-orange' },
                    { pin: 'D13', x: 256, color: '#EF4444', id: 'led-red' },
                  ].map((hdr) => {
                    const active = isConnActive(connById[hdr.id]);
                    const focused = activeInspectId === hdr.id;
                    return (
                      <g
                        key={hdr.pin}
                        className="cursor-pointer"
                        onClick={() => toggleSelect(hdr.id)}
                        onMouseEnter={() => setHoveredConnId(hdr.id)}
                        onMouseLeave={() => setHoveredConnId(null)}
                      >
                        <rect
                          x={hdr.x - 9}
                          y="17"
                          width="18"
                          height="14"
                          rx="2"
                          fill={active || focused ? hdr.color : '#1E293B'}
                          stroke={focused ? '#FFFFFF' : '#475569'}
                          strokeWidth={focused ? 1.6 : 0.8}
                        />
                        <circle cx={hdr.x} cy="24" r="2.6" fill="#040D1A" />
                        <text
                          x={hdr.x}
                          y="45"
                          textAnchor="middle"
                          fill={active || focused ? '#FFFFFF' : '#BAE6FD'}
                          fontSize="7.5"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {hdr.pin}
                        </text>
                      </g>
                    );
                  })}

                  {/* POWER Header Bar (+5V, GND, GND) */}
                  <rect x="114" y="182" width="84" height="22" rx="2" fill="#0B1120" stroke="#475569" strokeWidth="1" />
                  {[
                    { label: '5V', x: 128, color: '#EF4444' },
                    { label: 'GND', x: 154, color: '#64748B' },
                    { label: 'GND', x: 180, color: '#64748B' },
                  ].map((p, idx) => (
                    <g key={`pwr-${idx}`}>
                      <rect x={p.x - 8} y="186" width="16" height="14" rx="2" fill="#1E293B" stroke={p.color} strokeWidth="1" />
                      <circle cx={p.x} cy="193" r="2.4" fill="#040D1A" />
                      <text x={p.x} y="179" textAnchor="middle" fill="#CBD5E1" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
                        {p.label}
                      </text>
                    </g>
                  ))}
                </g>

                {/* ========================================================= */}
                {/* SIGNAL JUMPER WIRES (7 VERIFIED COLOR-CODED CONNECTIONS)  */}
                {/* ========================================================= */}
                {ARDUINO_WIRING_CONNECTIONS.map((conn) => {
                  const path = SIGNAL_WIRE_PATHS[conn.id];
                  if (!path) return null;
                  const active = isConnActive(conn);
                  const focused = activeInspectId === conn.id;
                  const dimmed = Boolean(activeInspectId && !focused);
                  const beadDuration = conn.direction === 'INPUT' ? '1.8s' : '1.4s';

                  return (
                    <g
                      key={conn.id}
                      className="cursor-pointer"
                      opacity={dimmed ? 0.24 : 1}
                      onClick={() => toggleSelect(conn.id)}
                      onMouseEnter={() => setHoveredConnId(conn.id)}
                      onMouseLeave={() => setHoveredConnId(null)}
                    >
                      <path d={path.d} fill="none" stroke="transparent" strokeWidth="18" />
                      <path
                        d={path.d}
                        fill="none"
                        stroke="#000000"
                        strokeWidth={focused ? 8.5 : 6}
                        strokeLinecap="round"
                        opacity="0.45"
                        transform="translate(0, 3)"
                      />
                      <path
                        d={path.d}
                        fill="none"
                        stroke={conn.wireColor}
                        strokeWidth={focused ? 5.2 : active ? 4.2 : 3}
                        strokeLinecap="round"
                        opacity={active || focused ? 1 : 0.65}
                        filter={active || focused ? 'url(#wireGlow)' : undefined}
                      />
                      <path
                        d={path.d}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="1"
                        strokeLinecap="round"
                        opacity={active || focused ? 0.45 : 0.18}
                      />

                      {active && !animationsPaused && (
                        <circle r="4.4" fill="#FFFFFF" filter="url(#wireGlow)">
                          <animateMotion dur={beadDuration} repeatCount="indefinite" path={path.d} />
                        </circle>
                      )}

                      <circle cx={path.start[0]} cy={path.start[1]} r="4.2" fill="#0F172A" stroke={conn.wireColor} strokeWidth="2" />
                      <circle cx={path.end[0]} cy={path.end[1]} r="4.2" fill="#0F172A" stroke={conn.wireColor} strokeWidth="2" />

                      <g transform={`translate(${path.labelPos[0]}, ${path.labelPos[1]})`}>
                        <rect
                          x="-18"
                          y="-9"
                          width="36"
                          height="18"
                          rx="4"
                          fill="#071426"
                          stroke={conn.wireColor}
                          strokeWidth={focused ? 1.8 : 1.2}
                        />
                        <text
                          x="0"
                          y="3.2"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="8.8"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {conn.arduinoPin}
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* ========================================================= */}
                {/* LEFT COLUMN: 3 WATER SENSORS (REP. 6)                     */}
                {/* ========================================================= */}
                <text x="141" y="42" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontWeight="700" fontFamily="Outfit, sans-serif">
                  CAPTEURS D’EAU (Rep. 6)
                </text>
                {(
                  [
                    { id: 'sensor-low', title: 'Capteur Bas', sub: 'Palier 1 · D8' },
                    { id: 'sensor-mid', title: 'Capteur Milieu', sub: 'Palier 2 · D9' },
                    { id: 'sensor-high', title: 'Capteur Haut', sub: 'Palier 3 · D10' },
                  ] as const
                ).map((s) => {
                  const y = sensorY[s.id];
                  const conn = connById[s.id];
                  const active = isConnActive(conn);
                  const focused = activeInspectId === s.id;
                  return (
                    <g
                      key={s.id}
                      transform={`translate(66, ${y - 34})`}
                      className="cursor-pointer"
                      onClick={() => toggleSelect(s.id)}
                      onMouseEnter={() => setHoveredConnId(s.id)}
                      onMouseLeave={() => setHoveredConnId(null)}
                    >
                      <rect
                        x="0"
                        y="0"
                        width="150"
                        height="68"
                        rx="9"
                        fill="url(#sensorBodyGrad)"
                        stroke={focused ? '#FFFFFF' : active ? conn.wireColor : '#334155'}
                        strokeWidth={focused ? 2.2 : active ? 1.7 : 1.1}
                      />
                      <g stroke={active ? '#38D9FF' : '#94A3B8'} strokeWidth="2.4" strokeLinecap="round" opacity={active ? 0.95 : 0.45}>
                        {[16, 24, 32, 40, 48].map((tx) => (
                          <line key={`tr-${tx}`} x1={tx} y1="16" x2={tx} y2="52" />
                        ))}
                      </g>
                      {active && (
                        <rect x="11" y="32" width="42" height="24" rx="4" fill="#38BDF8" opacity="0.22" />
                      )}
                      <circle
                        cx="132"
                        cy="15"
                        r="4"
                        fill={active ? conn.wireColor : '#334155'}
                        filter={active ? 'url(#wireGlow)' : undefined}
                      />
                      <text x="61" y="30" fill="#F8FAFC" fontSize="10.2" fontWeight="700" fontFamily="Outfit, sans-serif">
                        {s.title}
                      </text>
                      <text x="61" y="45" fill="#94A3B8" fontSize="8.6" fontFamily="JetBrains Mono, monospace">
                        {s.sub}
                      </text>
                      <text x="6" y="25" fill="#FCA5A5" fontSize="7.5" fontFamily="JetBrains Mono, monospace">+</text>
                      <text x="6" y="51" fill="#94A3B8" fontSize="7.5" fontFamily="JetBrains Mono, monospace">−</text>
                      <text x="142" y="38" textAnchor="end" fill="#7DD3FC" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">S</text>
                    </g>
                  );
                })}

                {/* ========================================================= */}
                {/* RIGHT COLUMN: 3 LEDs (REP. 2) + 220 Ω + BUZZER (REP. 1)   */}
                {/* ========================================================= */}
                <text x="814" y="42" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontWeight="700" fontFamily="Outfit, sans-serif">
                  SIGNALISATION & ALERTE
                </text>

                {ledMeta.map((led) => {
                  const conn = connById[led.id];
                  const active = isConnActive(conn);
                  const focused = activeInspectId === led.id;
                  return (
                    <g
                      key={led.id}
                      transform={`translate(722, ${led.y - 26})`}
                      className="cursor-pointer"
                      onClick={() => toggleSelect(led.id)}
                      onMouseEnter={() => setHoveredConnId(led.id)}
                      onMouseLeave={() => setHoveredConnId(null)}
                    >
                      <rect
                        x="0"
                        y="0"
                        width="184"
                        height="56"
                        rx="9"
                        fill="#0F172A"
                        stroke={focused ? '#FFFFFF' : active ? led.color : '#334155'}
                        strokeWidth={focused ? 2.2 : active ? 1.7 : 1.1}
                      />
                      {/* Inline 220 Ω resistor */}
                      <line x1="0" y1="26" x2="56" y2="26" stroke={led.color} strokeWidth="2.2" />
                      <rect x="12" y="19" width="32" height="14" rx="4" fill="#D6C7A9" stroke="#78716C" strokeWidth="0.9" />
                      <rect x="18" y="19" width="3.5" height="14" fill="#DC2626" />
                      <rect x="24" y="19" width="3.5" height="14" fill="#DC2626" />
                      <rect x="30" y="19" width="3.5" height="14" fill="#78350F" />
                      <rect x="37" y="19" width="2.5" height="14" fill="#EAB308" />
                      <text x="28" y="45" textAnchor="middle" fill="#CBD5E1" fontSize="7.4" fontFamily="JetBrains Mono, monospace">
                        220 Ω
                      </text>

                      {/* LED Dome */}
                      {active && (
                        <circle cx="72" cy="26" r="18" fill={led.glow} opacity="0.38" filter="url(#ledBloom)" />
                      )}
                      <circle
                        cx="72"
                        cy="26"
                        r="11.5"
                        fill={active ? led.color : '#1E293B'}
                        stroke={active ? '#FFFFFF' : led.color}
                        strokeWidth={active ? 2 : 1.3}
                      />
                      <circle cx="68" cy="22" r="3" fill="#FFFFFF" opacity={active ? 0.8 : 0.25} />

                      {/* Generous unobstructed label */}
                      <text x="94" y="24" fill="#F8FAFC" fontSize="10.4" fontWeight="700" fontFamily="Outfit, sans-serif">
                        {led.label}
                      </text>
                      <text x="94" y="39" fill="#94A3B8" fontSize="9" fontFamily="JetBrains Mono, monospace">
                        {led.pin} · Rep. 2
                      </text>
                    </g>
                  );
                })}

                {/* BUZZER (Rep. 1) */}
                <g
                  transform="translate(722, 316)"
                  className="cursor-pointer"
                  onClick={() => toggleSelect('buzzer-main')}
                  onMouseEnter={() => setHoveredConnId('buzzer-main')}
                  onMouseLeave={() => setHoveredConnId(null)}
                >
                  <rect
                    x="0"
                    y="0"
                    width="184"
                    height="72"
                    rx="10"
                    fill="#0F172A"
                    stroke={activeInspectId === 'buzzer-main' ? '#FFFFFF' : buzzerHigh ? '#FACC15' : '#334155'}
                    strokeWidth={activeInspectId === 'buzzer-main' ? 2.2 : buzzerHigh ? 1.8 : 1.1}
                  />
                  <circle cx="44" cy="36" r="24" fill="#111827" stroke={buzzerHigh ? '#FACC15' : '#64748B'} strokeWidth="2" />
                  <circle cx="44" cy="36" r="14" fill="#020617" stroke="#334155" strokeWidth="1" />
                  <circle cx="44" cy="36" r="4.5" fill={buzzerHigh ? '#EF4444' : '#475569'} />
                  {buzzerHigh && (
                    <g fill="none" stroke="#FACC15" strokeWidth="2" strokeLinecap="round">
                      <path d="M 69 24 Q 78 36 69 48" opacity={animationsPaused ? 0.8 : 0.9}>
                        {!animationsPaused && (
                          <animate attributeName="opacity" values="0.2;1;0.2" dur="0.7s" repeatCount="indefinite" />
                        )}
                      </path>
                      <path d="M 76 16 Q 89 36 76 56" opacity={animationsPaused ? 0.55 : 0.7}>
                        {!animationsPaused && (
                          <animate attributeName="opacity" values="0.1;0.85;0.1" dur="0.7s" begin="0.18s" repeatCount="indefinite" />
                        )}
                      </path>
                    </g>
                  )}
                  <text x="94" y="29" fill="#F8FAFC" fontSize="11.2" fontWeight="700" fontFamily="Outfit, sans-serif">
                    Buzzer
                  </text>
                  <text x="94" y="44" fill="#FDE047" fontSize="9.2" fontFamily="JetBrains Mono, monospace">
                    D7 · Rep. 1
                  </text>
                  <text x="94" y="59" fill="#94A3B8" fontSize="8.4" fontFamily="JetBrains Mono, monospace">
                    {buzzerHigh ? 'ALERTE ACTIVE' : 'En veille'}
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {/* Focused Wire / Pin Inspection Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#48A9FF]/18 bg-[#102B46]/45 px-3.5 py-2 text-xs">
            {activeInspect ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span
                  className="inline-block h-3 w-3 rounded-full"
                  style={{
                    backgroundColor: activeInspect.wireColor,
                    boxShadow: `0 0 8px ${activeInspect.wireColor}`,
                  }}
                />
                <strong className="text-[#EAF5FF]">
                  {activeInspect.component}{' '}
                  <span className="font-mono-num text-[#48A9FF]">({activeInspect.refNumber})</span>
                </strong>
                <span className="text-[#9EC0DC]">·</span>
                <span className="font-mono-num text-[#EAF5FF]">{activeInspect.componentPin}</span>
                <span className="text-[#9EC0DC]">→</span>
                <span className="font-mono-num rounded bg-[#102B46] px-1.5 py-0.5 font-bold text-[#00CFE8]">
                  {activeInspect.arduinoPin} ({activeInspect.direction})
                </span>
                <span className="text-[#CFE3F5]">{activeInspect.role}</span>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-[#CFE3F5]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#00CFE8]" />
                <span>
                  Condition active : <strong className="text-[#EAF5FF]">{currentCondition.title}</strong> —{' '}
                  {currentCondition.note}
                </span>
              </p>
            )}
          </div>

          {/* Toggleable Verified Pin Correspondence Table */}
          {showTable && (
            <div className="overflow-x-auto rounded-xl border border-[#00CFE8]/24 bg-[#040E1B]/90">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#48A9FF]/16 text-[10.5px] uppercase tracking-wide text-[#00CFE8]">
                    <th className="px-3.5 py-2 font-semibold">Composant</th>
                    <th className="px-3.5 py-2 font-semibold">Broche composant</th>
                    <th className="px-3.5 py-2 font-semibold">Broche Arduino</th>
                    <th className="px-3.5 py-2 font-semibold">Fonction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {ARDUINO_WIRING_CONNECTIONS.map((row) => {
                    const active = isConnActive(row);
                    const focused = activeInspectId === row.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => toggleSelect(row.id)}
                        className={`cursor-pointer transition-colors ${
                          focused
                            ? 'bg-[#38D9FF]/16'
                            : active
                            ? 'bg-white/[0.05]'
                            : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <td className="px-3.5 py-2 font-medium text-white">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: row.wireColor }}
                            />
                            {row.component}{' '}
                            <span className="font-mono-num text-[10px] text-[#94A3B8]">
                              {row.refNumber}
                            </span>
                          </span>
                        </td>
                        <td className="px-3.5 py-2 font-mono-num text-[11px] text-[#CBD5E1]">
                          {row.componentPin}
                        </td>
                        <td className="px-3.5 py-2">
                          <span className="font-mono-num inline-flex items-center gap-1 rounded bg-[#0E3650] px-2 py-0.5 text-[11px] font-bold text-[#7DD3FC]">
                            {row.arduinoPin}
                            <span className="text-[9.5px] font-normal text-[#BAE6FD]">
                              {row.direction}
                            </span>
                          </span>
                        </td>
                        <td className="px-3.5 py-2 text-[#CBD5E1]">{row.role}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="border-t border-white/10 px-3.5 py-2 text-[10.5px] leading-relaxed text-[#94A3B8]">
                Les 7 broches numériques (<strong className="text-[#E2E8F0]">D8, D9, D10</strong> en entrée ;{' '}
                <strong className="text-[#E2E8F0]">D11, D12, D13, D7</strong> en sortie) correspondent exactement
                au programme Arduino de la scène suivante. L’alimentation{' '}
                <strong className="text-[#E2E8F0]">+5 V / GND</strong> et les résistances de{' '}
                <strong className="text-[#E2E8F0]">220 Ω</strong> suivent la convention standard de câblage Arduino Uno R3.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
