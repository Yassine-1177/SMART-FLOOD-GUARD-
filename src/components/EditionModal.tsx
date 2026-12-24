import React from 'react';
import { Check, Eye, History, RotateCcw, Sparkles, X } from 'lucide-react';
import { AppEdition } from '../utils/editionLogic';

interface EditionModalProps {
  open: boolean;
  edition: AppEdition;
  onSelectEdition: (edition: AppEdition) => void;
  onClose: () => void;
}

const IMPROVEMENTS = [
  'Éclairage bleu nuit & cyan électrique plus réaliste (ombres, reflets et profondeur).',
  'Matériaux 3D affinés : coque nacrée satinée, aluminium anodisé, verre optique des LED et chrome brossé.',
  'Scène Problématique : ambiance de crue enrichie, reflets lumineux sur l’eau et lueur urbaine plus réaliste.',
  'Scène Solution & éventail : rotation mécanique plus fluide, graduations radiales de précision et synchronisation nette.',
  'Fiche composant enrichie : nom, fonction, utilité et interaction réelle avec les autres pièces.',
  'Mode Présentation auto pour le jury + plein écran et meilleure ergonomie PC / mobile (iPhone Safari).',
  'Voix off et 21 fichiers audio MP3 strictement inchangés dans les deux versions.',
];

export const EditionModal: React.FC<EditionModalProps> = ({
  open,
  edition,
  onSelectEdition,
  onClose,
}) => {
  if (!open) return null;

  const isEnhanced = edition === 'enhanced';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Comparer ou restaurer la version originale"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071426]/86 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#8BDDF2]/30 bg-[#0B2738] p-5 text-[#F2F6FA] shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#38D9FF]/20 text-[#8BDDF2]">
              <History className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#F2F6FA]">
                Versions &amp; restauration sécurisée
              </h2>
              <p className="text-xs text-[#CBD5E1]">
                Sauvegarde Git vérifiée (<span className="font-mono-num text-[#8BDDF2]">v1-original</span>) · prévisualisez avant d’adopter
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le comparateur de versions"
            className="cursor-pointer rounded-lg border border-white/15 p-1.5 text-[#CBD5E1] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Two live selectable editions */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectEdition('original')}
            className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
              !isEnhanced
                ? 'border-[#FF9D42] bg-[#FF9D42]/15 text-[#F2F6FA]'
                : 'border-white/15 bg-[#071426]/65 text-[#CBD5E1] hover:border-white/30'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-[#F2F6FA]">
                Version originale
              </span>
              {!isEnhanced && <Check className="h-4 w-4 text-[#FF9D42]" />}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">
              Rendu, éclairage, matériaux et éventail exacts de la sauvegarde v1.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectEdition('enhanced')}
            className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
              isEnhanced
                ? 'border-[#38D9FF] bg-[#38D9FF]/15 text-[#F2F6FA]'
                : 'border-white/15 bg-[#071426]/65 text-[#CBD5E1] hover:border-white/30'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#F2F6FA]">
                <Sparkles className="h-3.5 w-3.5 text-[#38D9FF]" />
                Version améliorée
              </span>
              {isEnhanced && <Check className="h-4 w-4 text-[#38D9FF]" />}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">
              Édition cinématique v2 : éclairage, matériaux PBR, détails 3D et ergonomie mobile.
            </p>
          </button>
        </div>

        {/* Summary of verified improvements */}
        <div className="mt-4 rounded-xl border border-white/12 bg-[#071426]/70 p-3.5">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8BDDF2]">
            <Eye className="h-3.5 w-3.5" />
            Ce que vous comparez en direct
          </p>
          <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-[#E2E8F0]">
            {IMPROVEMENTS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38D9FF]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Explicit restoration button requested by the user */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/12 pt-4">
          <button
            type="button"
            onClick={() => {
              onSelectEdition('original');
              onClose();
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#FF9D42]/65 bg-[#FF9D42]/20 px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#FFD1A1] transition-colors hover:bg-[#FF9D42]/30"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Revenir à la version originale
          </button>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-[#38D9FF] px-4 py-2 text-xs font-semibold text-[#071426] transition-colors hover:bg-[#8BDDF2]"
          >
            {isEnhanced ? 'Prévisualiser la v2' : 'Rester sur l’originale'}
          </button>
        </div>
      </div>
    </div>
  );
};
