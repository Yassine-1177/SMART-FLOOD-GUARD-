import React from 'react';
import { ArrowRight, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  ALERT_STATE_INFO,
  AlertLevel,
  ORIGINAL_TEXT,
  PROBLEMATIQUE_POINTS,
  SceneId,
  SOLUTION_STEPS,
} from '../data/projectData';
import { evaluateWaterState, SENSOR_THRESHOLDS } from '../utils/floodLogic';

interface ChapterPanelProps {
  sceneId: SceneId;
  waterLevel: number;
  alertDemoLevel: AlertLevel;
  autoRising: boolean;
  buzzerMuted: boolean;
  onChangeAlertDemo: (level: AlertLevel) => void;
  onChangeWaterLevel: (level: number) => void;
  onToggleAutoRise: () => void;
  onResetSimulation: () => void;
  onToggleMute: () => void;
  onNavigateScene: (sceneId: SceneId) => void;
  onOpenSheets: () => void;
}

export const ChapterPanel: React.FC<ChapterPanelProps> = ({
  sceneId,
  waterLevel,
  alertDemoLevel,
  autoRising,
  buzzerMuted,
  onChangeAlertDemo,
  onChangeWaterLevel,
  onToggleAutoRise,
  onResetSimulation,
  onToggleMute,
  onNavigateScene,
  onOpenSheets,
}) => {
  // SCÈNE 2 — LA PROBLÉMATIQUE (dark-slate translucent veil matching flood scene)
  if (sceneId === 'problematique') {
    return (
      <section
        aria-label="Scène 2 — La problématique"
        className="pointer-events-auto max-h-[46vh] w-full max-w-[470px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F1B2B]/86 p-4 text-white shadow-[0_18px_50px_rgba(0,0,0,0.35)] md:max-h-none md:overflow-visible md:p-6"
      >
        <p className="font-mono-num text-xs font-medium text-[#7DD3FC]">
          Scène 02 · Problématique
        </p>
        <h2 className="font-display mt-1.5 text-[28px] font-semibold leading-tight tracking-tight [text-wrap:balance]">
          La montée soudaine des eaux
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#E2E8F0]">
          {ORIGINAL_TEXT}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3.5 border-t border-white/12 pt-4 sm:grid-cols-2">
          {PROBLEMATIQUE_POINTS.map((pt) => (
            <div key={pt.num}>
              <p className="font-mono-num text-xs font-medium text-[#7DD3FC]">
                {pt.num}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-white">
                {pt.title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#CBD5E1]">
                {pt.text}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
          <button
            type="button"
            onClick={onOpenSheets}
            className="cursor-pointer text-xs font-medium text-[#7DD3FC] underline-offset-4 hover:underline"
          >
            Voir la fiche 1 originale
          </button>
          <button
            type="button"
            onClick={() => onNavigateScene('solution')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#7DD3FC]"
          >
            Découvrir notre solution
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  // SCÈNE 3 — NOTRE SOLUTION (pearl-white studio reveal)
  if (sceneId === 'solution') {
    return (
      <section
        aria-label="Scène 3 — Notre solution"
        className="pointer-events-auto sfg-panel-dark sfg-scroll max-h-[46vh] w-full max-w-[445px] overflow-y-auto rounded-2xl border border-[#48A9FF]/24 p-4 text-[#EAF5FF] md:max-h-none md:overflow-visible md:p-6"
      >
        <p className="font-mono-num text-xs font-medium text-[#00CFE8]">
          Scène 03 · Notre solution
        </p>
        <h2 className="font-display mt-1.5 text-[28px] font-semibold leading-tight tracking-tight text-[#EAF5FF] [text-wrap:balance]">
          Surveillance hydrique autonome et graduée
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#CFE3F5]">
          Après avoir traversé la surface de l’eau, le studio révèle{' '}
          <strong className="font-semibold text-[#EAF5FF]">SMART FLOOD GUARD</strong>{' '}
          : un dispositif vertical conçu pour détecter la montée des eaux et
          signaler clairement chaque seuil critique.
        </p>

        <ol className="mt-5 space-y-3.5 border-t border-[#48A9FF]/16 pt-4">
          {SOLUTION_STEPS.map((st) => (
            <li key={st.num} className="flex items-start gap-3">
              <span className="font-mono-num mt-0.5 text-xs font-semibold text-[#00CFE8]">
                {st.num}
              </span>
              <div>
                <p className="text-sm font-semibold text-[#EAF5FF]">{st.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#9EC0DC]">
                  {st.text}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex items-center justify-end border-t border-[#48A9FF]/16 pt-4">
          <button
            type="button"
            onClick={() => onNavigateScene('alerts')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00CFE8] px-4 py-2 text-xs font-semibold text-[#071525] transition-colors hover:bg-[#48A9FF]"
          >
            Voir les trois niveaux d’alerte
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  // SCÈNE 4 — LES TROIS NIVEAUX D'ALERTE (Vert -> Orange -> Rouge + buzzer)
  if (sceneId === 'alerts') {
    const activeInfo = ALERT_STATE_INFO[alertDemoLevel];
    const order: AlertLevel[] = ['normal', 'alert', 'danger'];
    const darkTone: Record<AlertLevel, { border: string; bg: string; text: string }> = {
      normal: {
        border: '#22C55E',
        bg: 'rgba(20, 83, 45, 0.38)',
        text: '#86EFAC',
      },
      alert: {
        border: '#FF9D42',
        bg: 'rgba(124, 45, 18, 0.42)',
        text: '#FFBD73',
      },
      danger: {
        border: '#F04444',
        bg: 'rgba(127, 29, 29, 0.46)',
        text: '#FCA5A5',
      },
    };

    return (
      <section
        aria-label="Scène 4 — Les trois niveaux d’alerte"
        className="pointer-events-auto sfg-panel-dark sfg-scroll max-h-[46vh] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-[#48A9FF]/24 p-4 text-[#EAF5FF] md:max-h-none md:overflow-visible md:p-6"
      >
        <p className="font-mono-num text-xs font-medium text-[#00CFE8]">
          Scène 04 · Signalisation graduée
        </p>
        <h2 className="font-display mt-1 text-[26px] font-semibold leading-tight tracking-tight text-[#EAF5FF]">
          Les trois niveaux d’alerte
        </h2>

        <div className="mt-4 space-y-2.5">
          {order.map((lvl) => {
            const info = ALERT_STATE_INFO[lvl];
            const isActive = alertDemoLevel === lvl;
            const tone = darkTone[lvl];
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onChangeAlertDemo(lvl)}
                style={{
                  backgroundColor: isActive ? tone.bg : 'rgba(16, 43, 70, 0.55)',
                  borderColor: isActive ? tone.border : 'rgba(72, 169, 255, 0.18)',
                  boxShadow: isActive ? `0 0 22px ${tone.border}28` : 'none',
                }}
                className="w-full cursor-pointer rounded-xl border p-3.5 text-left transition-colors"
              >
                <p
                  className="text-xs font-semibold"
                  style={{ color: isActive ? tone.text : '#EAF5FF' }}
                >
                  {info.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#CFE3F5]">
                  {info.description}
                </p>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] text-[#9EC0DC]">
          État actif :{' '}
          <strong style={{ color: darkTone[alertDemoLevel].text }}>
            {activeInfo.shortName}
          </strong>
        </p>

        <div className="mt-4 flex items-center justify-end border-t border-[#48A9FF]/16 pt-4">
          <button
            type="button"
            onClick={() => onNavigateScene('showcase')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00CFE8] px-4 py-2 text-xs font-semibold text-[#071525] transition-colors hover:bg-[#48A9FF]"
          >
            Lancer la chorégraphie 3D
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  // SCÈNE 9 — SIMULATION PÉDAGOGIQUE (0..100% + Auto-rise + Opt-in Buzzer)
  if (sceneId === 'simulation') {
    const sim = evaluateWaterState(waterLevel);
    const activeInfo = ALERT_STATE_INFO[sim.alertLevel];
    const presetKeys: AlertLevel[] = ['normal', 'alert', 'danger'];
    const darkTone: Record<AlertLevel, { border: string; bg: string; text: string }> = {
      normal: {
        border: '#22C55E',
        bg: 'rgba(20, 83, 45, 0.42)',
        text: '#86EFAC',
      },
      alert: {
        border: '#FF9D42',
        bg: 'rgba(124, 45, 18, 0.45)',
        text: '#FFBD73',
      },
      danger: {
        border: '#F04444',
        bg: 'rgba(127, 29, 29, 0.48)',
        text: '#FCA5A5',
      },
    };
    const activeTone = darkTone[sim.alertLevel];

    return (
      <section
        aria-label="Scène 10 — Simulation pédagogique"
        className="pointer-events-auto sfg-panel-dark sfg-scroll max-h-[46vh] w-full max-w-[450px] overflow-y-auto rounded-2xl border border-[#48A9FF]/28 p-4 text-[#EAF5FF] md:max-h-none md:overflow-visible md:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono-num text-xs font-medium text-[#00CFE8]">
              Scène 10 · Simulation pédagogique
            </p>
            <h2 className="font-display mt-1 text-[25px] font-semibold leading-tight tracking-tight text-[#EAF5FF]">
              Montée progressive des eaux
            </h2>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={
              buzzerMuted ? 'Activer le son du buzzer' : 'Couper le son du buzzer'
            }
            title={
              buzzerMuted
                ? 'Son du buzzer désactivé par défaut — cliquez pour activer'
                : 'Son du buzzer activé — cliquez pour couper'
            }
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
              buzzerMuted
                ? 'border-[#48A9FF]/22 bg-[#102B46]/70 text-[#9EC0DC] hover:text-[#EAF5FF]'
                : 'border-[#00CFE8]/65 bg-[#00CFE8]/20 text-[#00CFE8]'
            }`}
          >
            {buzzerMuted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>

        <p className="mt-2 rounded-lg border border-[#48A9FF]/16 bg-[#102B46]/70 px-3 py-2 text-[11px] leading-relaxed text-[#CFE3F5]">
          Simulation pédagogique : cette démonstration illustre le principe de
          fonctionnement prévu sur vos fiches et ne correspond pas à une mesure
          réelle des capteurs. Son du buzzer désactivé par défaut.
        </p>

        <div className="mt-3.5 grid grid-cols-3 gap-2">
          {presetKeys.map((key) => {
            const info = ALERT_STATE_INFO[key];
            const isActive = sim.alertLevel === key;
            const tone = darkTone[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeWaterLevel(info.waterTarget)}
                style={{
                  backgroundColor: isActive ? tone.bg : 'rgba(16, 43, 70, 0.55)',
                  borderColor: isActive ? tone.border : 'rgba(72, 169, 255, 0.2)',
                  color: isActive ? tone.text : '#CFE3F5',
                }}
                className="cursor-pointer whitespace-nowrap rounded-lg border px-2 py-2 text-xs font-semibold transition-colors"
              >
                {key === 'normal' ? 'Normal' : key === 'alert' ? 'Pré-alerte' : 'Danger'}
              </button>
            );
          })}
        </div>

        <div
          className="mt-3.5 rounded-xl border p-3 transition-colors"
          style={{
            backgroundColor: activeTone.bg,
            borderColor: activeTone.border,
          }}
        >
          <p className="text-xs font-semibold" style={{ color: activeTone.text }}>
            {activeInfo.label}
          </p>
          <p className="mt-0.5 text-xs text-[#EAF5FF]">{activeInfo.description}</p>
        </div>

        <div className="mt-4 border-t border-[#48A9FF]/16 pt-3.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="water-level-slider" className="font-medium text-[#EAF5FF]">
              Niveau d’eau simulé
            </label>
            <span className="font-mono-num font-semibold text-[#00CFE8]">
              {Math.round(waterLevel)} %
            </span>
          </div>
          <input
            id="water-level-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(waterLevel)}
            onChange={(e) => onChangeWaterLevel(Number(e.target.value))}
            className="studio-slider-dark mt-2 w-full"
          />
          <div className="mt-1 flex justify-between font-mono-num text-[11px] text-[#9EC0DC]">
            <span>Sec (0%)</span>
            <span>Pré-alerte ({SENSOR_THRESHOLDS.mid}%)</span>
            <span>Danger ({SENSOR_THRESHOLDS.high}%)</span>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#48A9FF]/16 pt-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAutoRise}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00CFE8] px-3 py-1.5 text-xs font-semibold text-[#071525] transition-colors hover:bg-[#48A9FF]"
            >
              <Play className="h-3.5 w-3.5" />
              {autoRising ? 'Arrêter la montée' : 'Démarrer la montée auto'}
            </button>
            <button
              type="button"
              onClick={onResetSimulation}
              aria-label="Réinitialiser la simulation à zéro"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#48A9FF]/22 bg-[#102B46]/70 text-[#CFE3F5] hover:text-[#EAF5FF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigateScene('conclusion')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#48A9FF]/40 bg-[#102B46]/70 px-3.5 py-1.5 text-xs font-semibold text-[#EAF5FF] transition-colors hover:bg-[#102B46]"
          >
            Conclusion
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  return null;
};
