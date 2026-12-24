import React, { useEffect, useState } from 'react';
import {
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Square,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getVoicePreset,
  VOICE_PRESETS,
  VoicePresetId,
} from '../utils/narrationLogic';
import { NarratorSnapshot } from '../utils/voiceNarrator';

interface VoiceControlButtonProps {
  enabled: boolean;
  volume: number;
  subtitlesOn: boolean;
  paused: boolean;
  darkAtmosphere: boolean;
  snapshot: NarratorSnapshot;
  onToggleEnabled: () => void;
  onChangeVolume: (vol: number) => void;
  onToggleSubtitles: () => void;
  onTogglePause: () => void;
  onStop: () => void;
  onReplay: () => void;
  onChangePreset: (presetId: VoicePresetId) => void;
  onChangeRate: (rate: number) => void;
  onChangeLocalVoice: (voiceName: string) => void;
  onTestVoice: () => void;
}

const SPEED_OPTIONS = [
  { label: 'Normal', value: 1.0 },
  { label: 'Dynamique', value: 1.1 },
  { label: 'Rapide', value: 1.2 },
] as const;

export const VoiceControlButton: React.FC<VoiceControlButtonProps> = ({
  enabled,
  volume,
  subtitlesOn,
  paused,
  darkAtmosphere,
  snapshot,
  onToggleEnabled,
  onChangeVolume,
  onToggleSubtitles,
  onTogglePause,
  onStop,
  onReplay,
  onChangePreset,
  onChangeRate,
  onChangeLocalVoice,
  onTestVoice,
}) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const activePreset = getVoicePreset(snapshot.presetId);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Réglages de la voix off"
        title="Voix off & sous-titres"
        className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
          darkAtmosphere
            ? enabled
              ? 'border-[#00CFE8]/45 bg-[#00CFE8]/14 text-[#EAF5FF] hover:bg-[#00CFE8]/22'
              : 'border-[#48A9FF]/22 bg-[#102B46]/55 text-[#9EC0DC] hover:bg-[#102B46] hover:text-[#EAF5FF]'
            : enabled
            ? 'border-[#0284C7]/40 bg-[#E0F2FE] text-[#0369A1] hover:bg-[#BAE6FD]'
            : 'border-[#CFD9E5] bg-white text-[#475569] hover:bg-[#F1F5F9]'
        }`}
      >
        {snapshot.loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : enabled ? (
          <Mic className="h-3.5 w-3.5" />
        ) : (
          <MicOff className="h-3.5 w-3.5" />
        )}
        <span className="hidden lg:inline">Voix</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Commandes audio de la voix off"
          className="sfg-panel-dark absolute top-10 right-0 z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#48A9FF]/28 p-4 text-[#EAF5FF]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#EAF5FF]">
                Narration · {activePreset.shortLabel}
              </p>
              {snapshot.activeLabel && (
                <p className="truncate text-[10px] text-[#9EC0DC]">
                  {snapshot.activeLabel}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onToggleEnabled}
              className={`shrink-0 inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                enabled
                  ? 'bg-[#00CFE8] text-[#071525] hover:bg-[#48A9FF]'
                  : 'border border-[#48A9FF]/22 bg-[#102B46]/80 text-[#9EC0DC] hover:text-[#EAF5FF]'
              }`}
            >
              {enabled ? 'Activée' : 'Coupée'}
            </button>
          </div>

          {/* Style de voix */}
          <div className="mt-3 border-t border-[#48A9FF]/16 pt-2.5">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#9EC0DC]">
              Style de voix
            </p>
            <div className="grid grid-cols-3 gap-1">
              {VOICE_PRESETS.map((preset) => {
                const selected = snapshot.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangePreset(preset.id)}
                    title={preset.description}
                    className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[#00CFE8] bg-[#00CFE8]/18 text-[#EAF5FF]'
                        : 'border-[#48A9FF]/18 bg-[#102B46]/55 text-[#9EC0DC] hover:bg-[#102B46] hover:text-[#EAF5FF]'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-[10px] text-[#9EC0DC]">
              {activePreset.description}
            </p>
          </div>

          {/* Rythme */}
          <div className="mt-2.5">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#9EC0DC]">
              Rythme
            </p>
            <div className="grid grid-cols-3 gap-1">
              {SPEED_OPTIONS.map((opt) => {
                const selected = Math.abs(snapshot.rate - opt.value) < 0.04;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeRate(opt.value)}
                    className={`cursor-pointer rounded-lg border px-1.5 py-1 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-[#00CFE8] bg-[#00CFE8]/18 text-[#EAF5FF]'
                        : 'border-[#48A9FF]/18 bg-[#102B46]/55 text-[#9EC0DC] hover:bg-[#102B46] hover:text-[#EAF5FF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Volume slider */}
          <div className="mt-3 flex items-center gap-2.5">
            {volume === 0 || !enabled ? (
              <VolumeX className="h-4 w-4 shrink-0 text-[#9EC0DC]" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0 text-[#00CFE8]" />
            )}
            <input
              type="range"
              aria-label="Volume de la voix off"
              min={0}
              max={100}
              step={5}
              value={Math.round(volume * 100)}
              onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
              className="studio-slider-dark flex-1"
            />
            <span className="font-mono-num w-8 text-right text-[11px] text-[#CFE3F5]">
              {Math.round(volume * 100)}%
            </span>
          </div>

          {/* Pause, Stop, Replay, Subtitles controls */}
          <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-[#48A9FF]/16 pt-3">
            <button
              type="button"
              onClick={onTogglePause}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                paused
                  ? 'border-[#00CFE8]/55 bg-[#00CFE8]/18 text-[#EAF5FF]'
                  : 'border-[#48A9FF]/18 bg-[#102B46]/55 text-[#CFE3F5] hover:bg-[#102B46]'
              }`}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? 'Reprendre' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={onStop}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#48A9FF]/18 bg-[#102B46]/55 px-2 py-1.5 text-[11px] font-medium text-[#CFE3F5] transition-colors hover:border-[#F04444]/45 hover:bg-[#3D1015]/60 hover:text-[#FCA5A5]"
            >
              <Square className="h-3 w-3 fill-current" />
              Arrêter
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#48A9FF]/18 bg-[#102B46]/55 px-2 py-1.5 text-[11px] font-medium text-[#CFE3F5] transition-colors hover:bg-[#102B46]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réécouter
            </button>
            <button
              type="button"
              onClick={onToggleSubtitles}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                subtitlesOn
                  ? 'border-[#00CFE8]/55 bg-[#00CFE8]/18 text-[#EAF5FF]'
                  : 'border-[#48A9FF]/18 bg-[#102B46]/55 text-[#9EC0DC] hover:bg-[#102B46]'
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              Sous-titres
            </button>
            <button
              type="button"
              onClick={onTestVoice}
              className="col-span-2 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#00CFE8]/45 bg-[#00CFE8]/15 px-2 py-1.5 text-[11px] font-semibold text-[#00CFE8] transition-colors hover:bg-[#00CFE8]/25"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Tester la voix
            </button>
          </div>

          {/* Local voice picker when offline/fallback */}
          {snapshot.engine === 'local' && snapshot.localVoices.length > 0 && (
            <div className="mt-2.5 border-t border-[#48A9FF]/16 pt-2.5">
              <label
                htmlFor="local-voice-select"
                className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#9EC0DC]"
              >
                Voix de votre appareil
              </label>
              <select
                id="local-voice-select"
                value={snapshot.localVoiceName ?? ''}
                onChange={(e) => onChangeLocalVoice(e.target.value)}
                className="w-full rounded-lg border border-[#48A9FF]/25 bg-[#071525] px-2 py-1 text-[11px] text-[#EAF5FF] focus:border-[#00CFE8] focus:outline-none"
              >
                {snapshot.localVoices.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <p className="mt-3 rounded-lg border border-[#48A9FF]/14 bg-[#102B46]/55 px-2.5 py-2 text-[10px] leading-relaxed text-[#9EC0DC]">
            {snapshot.engine === 'embedded' ? (
              <>
                <strong className="text-[#00CFE8]">Audio MP3 intégré (fr-FR)</strong>{' '}
                — exactement la même voix féminine sur Google Chrome, Avast Secure Browser et téléphone.
              </>
            ) : snapshot.engine === 'studio' ? (
              <>
                <strong className="text-[#EAF5FF]">Voix studio fixe (fr-FR)</strong>{' '}
                — rendu identique sur Chrome et Avast Secure Browser, diction nette et rythme dynamique.
              </>
            ) : snapshot.rateLimited ? (
              <>
                Quota quotidien de la voix alternative atteint —{' '}
                <strong className="text-[#EAF5FF]">
                  voix locale activée automatiquement
                </strong>
                {snapshot.voiceName ? ` (${snapshot.voiceName})` : ''}. Revenez sur « Claire & vive » pour l’audio MP3 identique sur tous les navigateurs.
              </>
            ) : snapshot.supported ? (
              <>
                Voix locale du navigateur (mode hors ligne).{' '}
                {snapshot.voiceName ? (
                  <strong className="text-[#EAF5FF]">{snapshot.voiceName}</strong>
                ) : (
                  'La qualité varie selon les voix françaises installées.'
                )}
              </>
            ) : (
              'Synthèse vocale indisponible : les sous-titres synchronisés restent actifs.'
            )}
          </p>
        </div>
      )}
    </div>
  );
};

export type SubtitlePosition =
  | 'bottom'
  | 'bottom-right'
  | 'top'
  | 'top-left'
  | 'top-right'
  | 'above-pill'
  | 'above-dock-left'
  | 'intro';

interface SubtitleOverlayProps {
  visible: boolean;
  darkAtmosphere: boolean;
  blocked: boolean;
  text: string;
  position?: SubtitlePosition;
  onUnlockClick: () => void;
}

const POSITION_CLASSES: Record<SubtitlePosition, string> = {
  bottom: 'bottom-[62px] items-center px-4',
  'bottom-right': 'bottom-[62px] items-center px-4 md:items-end md:pr-8',
  top: 'top-[68px] items-center px-4',
  'top-left': 'bottom-[68px] items-center px-3 md:bottom-auto md:top-[74px] md:items-start md:px-4 md:pl-8',
  'top-right': 'bottom-[68px] items-center px-3 md:bottom-auto md:top-[74px] md:items-end md:px-4 md:pr-8',
  'above-pill': 'bottom-[104px] items-center px-4',
  'above-dock-left': 'bottom-[218px] items-center px-4 md:items-start md:pl-8',
  intro: 'bottom-[124px] items-center px-4 md:bottom-[92px] md:items-end md:pr-14',
};

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  visible,
  darkAtmosphere,
  blocked,
  text,
  position = 'bottom',
  onUnlockClick,
}) => {
  if (!visible && !blocked) return null;

  const alignLeft = position === 'top-left' || position === 'above-dock-left';
  const alignRight = position === 'top-right' || position === 'intro';
  const compactWidth =
    position === 'top-left' ||
    position === 'top-right' ||
    position === 'above-dock-left'
      ? 'max-w-xs lg:max-w-sm'
      : position === 'intro'
      ? 'max-w-md'
      : position === 'bottom-right'
      ? 'max-w-3xl md:max-w-lg lg:max-w-xl'
      : position === 'top'
      ? 'max-w-xl'
      : 'max-w-3xl';

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-30 flex flex-col gap-2 ${POSITION_CLASSES[position]}`}
    >
      {blocked && (
        <button
          type="button"
          onClick={onUnlockClick}
          className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#00CFE8]/65 bg-[#071525]/94 px-3.5 py-1.5 text-xs font-semibold text-[#EAF5FF] shadow-md transition-colors hover:bg-[#00CFE8] hover:text-[#071525]"
        >
          <Volume2 className="h-3.5 w-3.5" />
          Activer la voix off
        </button>
      )}
      {visible && text && (
        <p
          aria-live="polite"
          className={`rounded-xl px-4 py-2 text-xs leading-relaxed shadow-sm md:text-[13px] ${compactWidth} ${
            alignLeft
              ? 'text-left'
              : alignRight
              ? 'text-center md:text-right'
              : position === 'bottom-right'
              ? 'text-center md:text-left'
              : 'text-center'
          } ${
            darkAtmosphere
              ? 'border border-[#48A9FF]/20 bg-[#071525]/88 text-[#EAF5FF]'
              : 'border border-[#DCE4EE] bg-white/94 text-[#0F172A]'
          }`}
        >
          {text}
        </p>
      )}
    </div>
  );
};
