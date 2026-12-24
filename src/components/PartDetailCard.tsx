import React from 'react';
import { ArrowLeft, Loader2, RotateCcw, Square, Volume2, X } from 'lucide-react';
import { NomenclatureItem } from '../data/projectData';
import { getComponentTechnicalDetails } from '../utils/editionLogic';

interface PartDetailCardProps {
  item: NomenclatureItem;
  voiceSpeaking: boolean;
  voiceLoading: boolean;
  darkAtmosphere?: boolean;
  onReplayVoice: () => void;
  onStopVoice: () => void;
  onReset: () => void;
  onSelectByOffset: (delta: number) => void;
}

export const PartDetailCard: React.FC<PartDetailCardProps> = ({
  item,
  voiceSpeaking,
  voiceLoading,
  darkAtmosphere = false,
  onReplayVoice,
  onStopVoice,
  onReset,
  onSelectByOffset,
}) => {
  const details = getComponentTechnicalDetails(item.id);
  const dark = darkAtmosphere;
  return (
    <aside
      aria-label={`Détails du composant ${item.name}`}
      className={`pointer-events-auto max-h-[56dvh] w-full max-w-[392px] overflow-y-auto rounded-2xl border p-4 sfg-scroll sm:max-h-[68dvh] sm:p-5 ${
        dark
          ? 'sfg-panel-dark border-[#00CFE8]/28 text-[#EAF5FF]'
          : 'border-[#D4DFE9] bg-white/96 text-[#0F172A] shadow-[0_18px_48px_rgba(15,23,42,0.14)]'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p
            className={`font-mono-num text-xs font-medium ${
              dark ? 'text-[#00CFE8]' : 'text-[#0284C7]'
            }`}
          >
            Repère {String(item.number).padStart(2, '0')} · Quantité : {item.quantity}
          </p>
          <h3
            className={`font-display mt-1 text-xl font-semibold tracking-tight ${
              dark ? 'text-[#EAF5FF]' : 'text-[#0F172A]'
            }`}
          >
            {item.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onReset}
          aria-label="Fermer la fiche du composant"
          className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
            dark
              ? 'border-[#48A9FF]/25 bg-[#102B46]/60 text-[#9EC0DC] hover:bg-[#102B46] hover:text-[#EAF5FF]'
              : 'border-[#DCE4EE] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Dedicated voice explanation controls for the selected component */}
      <div
        className={`mt-3.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
          dark
            ? 'border-[#00CFE8]/25 bg-[#102B46]/65'
            : 'border-[#E0F2FE] bg-[#F0F9FF]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          {voiceLoading ? (
            <Loader2
              className={`h-3.5 w-3.5 shrink-0 animate-spin ${
                dark ? 'text-[#00CFE8]' : 'text-[#0284C7]'
              }`}
            />
          ) : (
            <Volume2
              className={`h-3.5 w-3.5 shrink-0 ${
                dark
                  ? voiceSpeaking
                    ? 'text-[#00CFE8]'
                    : 'text-[#48A9FF]'
                  : voiceSpeaking
                  ? 'text-[#0369A1]'
                  : 'text-[#0284C7]'
              }`}
            />
          )}
          <span
            className={`whitespace-nowrap text-[11px] font-medium ${
              dark ? 'text-[#EAF5FF]' : 'text-[#0369A1]'
            }`}
          >
            {voiceLoading
              ? 'Préparation…'
              : voiceSpeaking
              ? 'Lecture en cours'
              : 'Audio prêt'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onReplayVoice}
            aria-label={`Réécouter l’explication de ${item.name}`}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              dark
                ? 'border-[#00CFE8]/35 bg-[#071525]/80 text-[#00CFE8] hover:bg-[#00CFE8]/18'
                : 'border-[#BAE6FD] bg-white text-[#0369A1] hover:bg-[#E0F2FE]'
            }`}
          >
            <RotateCcw className="h-3 w-3" />
            Réécouter
          </button>
          {(voiceSpeaking || voiceLoading) && (
            <button
              type="button"
              onClick={onStopVoice}
              aria-label="Arrêter la voix"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                dark
                  ? 'border-[#F04444]/45 bg-[#3D1015]/70 text-[#FCA5A5] hover:bg-[#3D1015]'
                  : 'border-[#FECACA] bg-white text-[#DC2626] hover:bg-[#FEF2F2]'
              }`}
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              Stop
            </button>
          )}
        </div>
      </div>

      <div
        className={`mt-4 space-y-2.5 border-t pt-3.5 text-xs leading-relaxed ${
          dark
            ? 'border-[#48A9FF]/16 text-[#9EC0DC]'
            : 'border-[#E6EDF5] text-[#334155]'
        }`}
      >
        <div>
          <p
            className={`text-[11px] font-semibold uppercase tracking-wide ${
              dark ? 'text-[#00CFE8]' : 'text-[#0284C7]'
            }`}
          >
            Fonction
          </p>
          <p className={`mt-0.5 ${dark ? 'text-[#EAF5FF]' : 'text-[#1E293B]'}`}>
            {item.role}
          </p>
        </div>

        <div>
          <p
            className={`text-[11px] font-semibold uppercase tracking-wide ${
              dark ? 'text-[#00CFE8]' : 'text-[#0284C7]'
            }`}
          >
            Utilité dans Smart Flood Guard
          </p>
          <p className={`mt-0.5 ${dark ? 'text-[#EAF5FF]' : 'text-[#1E293B]'}`}>
            {details.utility}
          </p>
        </div>

        <div>
          <p
            className={`text-[11px] font-semibold uppercase tracking-wide ${
              dark ? 'text-[#48A9FF]' : 'text-[#0284C7]'
            }`}
          >
            Interaction avec les autres composants
          </p>
          <p className={`mt-0.5 ${dark ? 'text-[#CFE3F5]' : 'text-[#334155]'}`}>
            {details.interactions}
          </p>
        </div>

        <div>
          <p
            className={`text-[11px] font-semibold uppercase tracking-wide ${
              dark ? 'text-[#9EC0DC]' : 'text-[#64748B]'
            }`}
          >
            Emplacement
          </p>
          <p className={`mt-0.5 ${dark ? 'text-[#CFE3F5]' : 'text-[#475569]'}`}>
            {item.location}
          </p>
        </div>

        {item.note && (
          <p
            className={`rounded-lg px-2.5 py-1.5 text-[11px] ${
              dark
                ? 'border border-[#48A9FF]/15 bg-[#102B46]/55 text-[#9EC0DC]'
                : 'bg-[#F8FAFC] text-[#64748B]'
            }`}
          >
            {item.note}
          </p>
        )}
      </div>

      <div
        className={`mt-5 flex items-center justify-between gap-2 border-t pt-4 ${
          dark ? 'border-[#48A9FF]/16' : 'border-[#E6EDF5]'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectByOffset(-1)}
            aria-label="Composant précédent"
            className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              dark
                ? 'border-[#48A9FF]/25 bg-[#102B46]/55 text-[#EAF5FF] hover:bg-[#102B46]'
                : 'border-[#DCE4EE] text-[#334155] hover:bg-[#F1F5F9]'
            }`}
          >
            Préc.
          </button>
          <button
            type="button"
            onClick={() => onSelectByOffset(1)}
            aria-label="Composant suivant"
            className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              dark
                ? 'border-[#48A9FF]/25 bg-[#102B46]/55 text-[#EAF5FF] hover:bg-[#102B46]'
                : 'border-[#DCE4EE] text-[#334155] hover:bg-[#F1F5F9]'
            }`}
          >
            Suiv.
          </button>
        </div>

        <button
          type="button"
          onClick={onReset}
          className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            dark
              ? 'bg-[#00CFE8] text-[#071525] hover:bg-[#48A9FF]'
              : 'bg-[#0F172A] font-medium text-white hover:bg-[#1E293B]'
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour à la vue générale
        </button>
      </div>
    </aside>
  );
};
