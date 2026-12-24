import React, { useState } from 'react';
import { Cpu, Code2, Blocks, Image as ImageIcon } from 'lucide-react';
import {
  ARDUINO_CONDITIONS,
  ARDUINO_CPP_VISIBLE_LINES,
  ARDUINO_PINS,
  ORIGINAL_SHEET_PATHS,
} from '../data/projectData';

interface ArduinoLabPanelProps {
  activeConditionIdx: number; // 0, 1, 2 (cycles automatically during presentation!)
  onSelectCondition: (idx: number) => void;
  onOpenOriginalPhotos: () => void;
}

export const ArduinoLabPanel: React.FC<ArduinoLabPanelProps> = ({
  activeConditionIdx,
  onSelectCondition,
  onOpenOriginalPhotos,
}) => {
  const [viewMode, setViewMode] = useState<'blocks' | 'cpp' | 'photo'>('blocks');
  const current = ARDUINO_CONDITIONS[activeConditionIdx] ?? ARDUINO_CONDITIONS[0];

  const pinIsHigh = (pin: number): boolean => {
    switch (pin) {
      case 8:
        return current.inputs.pin8 === 1;
      case 9:
        return current.inputs.pin9 === 1;
      case 10:
        return current.inputs.pin10 === 1;
      case 11:
        return current.outputs.pin11 === 1;
      case 12:
        return current.outputs.pin12 === 1;
      case 13:
        return current.outputs.pin13 === 1;
      case 7:
        return current.outputs.pin7 === 1;
      default:
        return false;
    }
  };

  return (
    <section
      aria-label="Scène 9 — Circuit et programmation Arduino"
      className="pointer-events-auto sfg-panel-dark flex max-h-[62vh] w-full max-w-[660px] flex-col overflow-hidden rounded-2xl border border-[#00CFE8]/28 text-[#EAF5FF] md:max-h-[74vh]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#48A9FF]/16 px-5 py-4">
        <div>
          <p className="font-mono-num flex items-center gap-1.5 text-[11px] font-medium text-[#00CFE8]">
            <Cpu className="h-3.5 w-3.5" />
            Scène 09 · Circuit & Programmation Arduino
          </p>
          <h2 className="font-display mt-0.5 text-xl font-bold tracking-tight text-[#EAF5FF] md:text-2xl">
            Logique des broches et programme
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenOriginalPhotos}
          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#48A9FF]/30 bg-[#102B46]/75 px-3 py-1.5 text-xs font-medium text-[#EAF5FF] transition-colors hover:bg-[#102B46]"
        >
          <ImageIcon className="h-3.5 w-3.5 text-[#00CFE8]" />
          Photos originales
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="sfg-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {/* Logical Pin Overview (strictly no undocumented physical wiring) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#48A9FF]/18 bg-[#102B46]/55 p-3">
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wide text-[#9EC0DC]">
              Entrées logiques (INPUT)
            </p>
            <div className="mt-2 flex items-center gap-2">
              {ARDUINO_PINS.inputs.map((inp) => {
                const high = pinIsHigh(inp.pin);
                return (
                  <div
                    key={inp.pin}
                    className={`flex flex-1 flex-col items-center rounded-lg border px-2 py-2 transition-colors duration-100 ${
                      high
                        ? 'border-[#00CFE8] bg-[#00CFE8]/20 text-[#EAF5FF]'
                        : 'border-[#48A9FF]/18 bg-[#071525]/70 text-[#9EC0DC]'
                    }`}
                  >
                    <span className="font-mono-num text-xs font-bold">D{inp.pin}</span>
                    <span className="font-mono-num mt-0.5 text-[11px] font-semibold">
                      {high ? '1' : '0'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#48A9FF]/18 bg-[#102B46]/55 p-3">
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wide text-[#9EC0DC]">
              Sorties logiques (OUTPUT)
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              {ARDUINO_PINS.outputs.map((out) => {
                const high = pinIsHigh(out.pin);
                return (
                  <div
                    key={out.pin}
                    style={
                      high
                        ? {
                            borderColor: current.accentHex,
                            backgroundColor: `${current.accentHex}28`,
                            color: '#EAF5FF',
                          }
                        : undefined
                    }
                    className={`flex flex-1 flex-col items-center rounded-lg border px-1.5 py-2 transition-colors duration-100 ${
                      high
                        ? 'font-semibold'
                        : 'border-[#48A9FF]/18 bg-[#071525]/70 text-[#9EC0DC]'
                    }`}
                  >
                    <span className="font-mono-num text-xs font-bold">D{out.pin}</span>
                    <span className="font-mono-num mt-0.5 text-[10px]">
                      {high ? 'HAUT' : 'BAS'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3 Animated Logical Conditions Selector */}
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
                        backgroundColor: `${cond.accentHex}24`,
                        color: '#EAF5FF',
                      }
                    : undefined
                }
                className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'shadow-sm'
                    : 'border-[#48A9FF]/18 bg-[#102B46]/50 text-[#CFE3F5] hover:border-[#48A9FF]/40 hover:bg-[#102B46]/80'
                }`}
              >
                <p className="font-mono-num text-[11px] font-bold">
                  8={cond.inputs.pin8} · 9={cond.inputs.pin9} · 10={cond.inputs.pin10}
                </p>
                <p className="mt-0.5 text-xs font-semibold">{cond.badge}</p>
              </button>
            );
          })}
        </div>

        {/* Active condition summary */}
        <p
          className="rounded-lg border px-3 py-2 text-xs leading-relaxed text-[#EAF5FF]"
          style={{
            borderColor: `${current.accentHex}66`,
            backgroundColor: `${current.accentHex}1c`,
          }}
        >
          {current.note}
        </p>

        {/* View switcher: Blocks / Visible C++ / Reference photo */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#48A9FF]/16 bg-[#071525]/80 p-1">
          <button
            type="button"
            onClick={() => setViewMode('blocks')}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === 'blocks'
                ? 'bg-[#00CFE8] font-semibold text-[#071525]'
                : 'text-[#9EC0DC] hover:text-[#EAF5FF]'
            }`}
          >
            <Blocks className="h-3.5 w-3.5" />
            Blocs logiques
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cpp')}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === 'cpp'
                ? 'bg-[#00CFE8] font-semibold text-[#071525]'
                : 'text-[#9EC0DC] hover:text-[#EAF5FF]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Code C++ visible
          </button>
          <button
            type="button"
            onClick={() => setViewMode('photo')}
            className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === 'photo'
                ? 'bg-[#00CFE8] font-semibold text-[#071525]'
                : 'text-[#9EC0DC] hover:text-[#EAF5FF]'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Capture d’origine
          </button>
        </div>

        {/* Faithful Block Representation */}
        {viewMode === 'blocks' && (
          <div className="rounded-xl border border-[#48A9FF]/20 bg-[#071525]/75 p-3 text-xs">
            <div className="inline-block rounded-t-md bg-[#0F766E] px-2.5 py-1 font-semibold text-[#EAF5FF]">
              Arduino · générer le code
            </div>
            <div className="rounded-b-lg rounded-tr-lg border border-[#F59E0B]/55 bg-[#F59E0B]/10 p-2.5">
              <p className="font-semibold text-[#FCD34D]">répéter indéfiniment</p>
              <div className="mt-2 space-y-1 rounded-md border border-[#00CFE8]/28 bg-[#102B46]/65 p-2 font-mono-num text-[11px] text-[#00CFE8]">
                <p>mise à bas initiale : broches 11, 12, 13, 7 (photo 2)</p>
              </div>
              <div className="mt-2 space-y-2">
                {ARDUINO_CONDITIONS.map((cond, idx) => {
                  const active = idx === activeConditionIdx;
                  return (
                    <div
                      key={cond.id}
                      className={`rounded-lg border p-2 transition-all duration-300 ${
                        active
                          ? 'border-[#00CFE8] bg-[#102B46]/85 shadow-sm'
                          : 'border-[#48A9FF]/16 bg-[#071525]/60 opacity-75'
                      }`}
                    >
                      <p className="font-medium text-[#86EFAC]">
                        {idx === 0 ? 'si ' : 'sinon si '}
                        <span className="font-mono-num">{cond.blockCondition}</span>
                        {' alors'}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono-num text-[11px]">
                        {(
                          [
                            ['11', cond.outputs.pin11],
                            ['12', cond.outputs.pin12],
                            ['13', cond.outputs.pin13],
                            ['7', cond.outputs.pin7],
                          ] as const
                        ).map(([pin, val]) => (
                          <span
                            key={pin}
                            className={`rounded px-2 py-0.5 font-semibold ${
                              val === 1
                                ? 'bg-[#00CFE8] text-[#071525]'
                                : 'bg-[#071525] text-[#9EC0DC]'
                            }`}
                          >
                            broche {pin} → {val === 1 ? 'haut' : 'bas'}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Verbatim Visible C++ Transcription (zero invented lines!) */}
        {viewMode === 'cpp' && (
          <div className="rounded-xl border border-[#48A9FF]/22 bg-[#040E1A] p-3 text-[#EAF5FF]">
            <p className="mb-2 text-[11px] text-[#9EC0DC]">
              Transcription stricte des lignes visibles à droite de la photo 2. Les zones
              coupées par le bord de l’écran sont marquées <code className="text-[#00CFE8]">[...]</code> et
              n’ont pas été inventées.
            </p>
            <div className="sfg-scroll max-h-56 overflow-y-auto font-mono-num text-[11px] leading-relaxed">
              {ARDUINO_CPP_VISIBLE_LINES.map((line) => (
                <div key={line.num} className="flex gap-3">
                  <span className="w-5 shrink-0 select-none text-right text-[#48A9FF]/55">
                    {line.num}
                  </span>
                  <span
                    className={`whitespace-pre ${
                      line.cropped ? 'text-[#9EC0DC]/75' : 'text-[#EAF5FF]'
                    }`}
                  >
                    {line.code || ' '}
                  </span>
                </div>
              ))}
              <p className="mt-2 border-t border-[#48A9FF]/16 pt-2 text-[10px] text-[#00CFE8]">
                // Lignes après la ligne 37 coupées sur la photographie originale.
              </p>
            </div>
          </div>
        )}

        {/* Reference mBlock photo inside panel */}
        {viewMode === 'photo' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-[#48A9FF]/22 bg-white p-1.5">
              <img
                src={ORIGINAL_SHEET_PATHS.arduino1}
                alt="Photo originale 1 du programme Arduino en blocs mBlock"
                className="w-full rounded-lg object-contain"
              />
            </div>
            <div className="overflow-hidden rounded-xl border border-[#48A9FF]/22 bg-white p-1.5">
              <img
                src={ORIGINAL_SHEET_PATHS.arduino2}
                alt="Photo originale 2 du programme Arduino en blocs avec code C++ visible à droite"
                className="w-full rounded-lg object-contain"
              />
            </div>
          </div>
        )}

        <p className="text-[11px] leading-relaxed text-[#9EC0DC]">
          Aucun câblage physique non documenté n’est représenté : seules les broches
          d’entrée (<strong className="text-[#EAF5FF]">8, 9, 10</strong>) et de sortie (
          <strong className="text-[#EAF5FF]">11, 12, 13, 7</strong>) issues de vos deux
          photographies sont présentées.
        </p>
      </div>
    </section>
  );
};
