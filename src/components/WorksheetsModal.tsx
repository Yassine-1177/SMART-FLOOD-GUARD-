import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { NOMENCLATURE, ORIGINAL_SHEET_PATHS } from '../data/projectData';

interface WorksheetsModalProps {
  open: boolean;
  onClose: () => void;
}

export const WorksheetsModal: React.FC<WorksheetsModalProps> = ({
  open,
  onClose,
}) => {
  const [activeSheet, setActiveSheet] = useState<
    'sheet1' | 'sheet2' | 'arduino1' | 'arduino2' | 'table'
  >('sheet1');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Documents originaux du groupe"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071525]/82 p-4 md:p-8"
      onClick={onClose}
    >
      <div
        className="sfg-panel-dark flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl text-[#EAF5FF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#48A9FF]/18 px-6 py-4">
          <div>
            <p className="font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#00CFE8]">
              Archives techniques · Fiches 1 & 2
            </p>
            <h2 className="font-display mt-0.5 text-lg font-bold text-[#EAF5FF]">
              Feuilles originales du projet
            </h2>
            <p className="text-xs text-[#9EC0DC]">
              Documents de référence utilisés pour concevoir la maquette 3D
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les documents originaux"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#48A9FF]/25 bg-[#071525]/60 text-[#9EC0DC] transition-colors hover:border-[#00CFE8]/55 hover:text-[#EAF5FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="sfg-scroll flex items-center gap-1.5 overflow-x-auto border-b border-[#48A9FF]/16 bg-[#071525]/60 px-6 py-2.5">
          {(
            [
              ['sheet1', 'Feuille 1 · Vues'],
              ['sheet2', 'Feuille 2 · Nomenclature'],
              ['arduino1', 'Arduino 1 · Blocs'],
              ['arduino2', 'Arduino 2 · Blocs & C++'],
              ['table', 'Tableau (21 pièces)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSheet(id)}
              className={`cursor-pointer whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeSheet === id
                  ? 'border-[#00CFE8]/65 bg-[#00CFE8]/16 text-[#EAF5FF]'
                  : 'border-transparent text-[#9EC0DC] hover:bg-[#102B46] hover:text-[#EAF5FF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="sfg-scroll flex-1 overflow-auto bg-[#071525]/80 p-4 md:p-6">
          {activeSheet === 'sheet1' && (
            <div className="flex justify-center">
              <img
                src={ORIGINAL_SHEET_PATHS.sheet1}
                alt="Feuille 1 originale : problématique, trois états de niveau d'eau et vues de face et de profil du dispositif"
                className="max-h-[65vh] w-auto rounded-xl border border-[#48A9FF]/25 bg-white object-contain shadow-xl"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
          {activeSheet === 'sheet2' && (
            <div className="flex justify-center">
              <img
                src={ORIGINAL_SHEET_PATHS.sheet2}
                alt="Feuille 2 originale : vue arrière du support de colonne, vis cylindriques fendues et tableau de nomenclature"
                className="max-h-[65vh] w-auto rounded-xl border border-[#48A9FF]/25 bg-white object-contain shadow-xl"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
          {activeSheet === 'arduino1' && (
            <div className="flex justify-center">
              <img
                src={ORIGINAL_SHEET_PATHS.arduino1}
                alt="Photographie originale 1 du programme Arduino en blocs (conditions sur broches 8, 9, 10 et sorties 11, 12, 13, 7)"
                className="max-h-[65vh] w-auto rounded-xl border border-[#48A9FF]/25 bg-white object-contain shadow-xl"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
          {activeSheet === 'arduino2' && (
            <div className="flex justify-center">
              <img
                src={ORIGINAL_SHEET_PATHS.arduino2}
                alt="Photographie originale 2 du programme Arduino en blocs avec mise à bas initiale et code C++ visible à droite"
                className="max-h-[65vh] w-auto rounded-xl border border-[#48A9FF]/25 bg-white object-contain shadow-xl"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
          {activeSheet === 'table' && (
            <div className="overflow-x-auto rounded-xl border border-[#48A9FF]/22 bg-[#0B1E33]">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead className="border-b border-[#48A9FF]/18 bg-[#102B46] text-[11px] font-semibold uppercase tracking-wider text-[#00CFE8]">
                  <tr>
                    <th className="font-mono-num px-4 py-3">Repère</th>
                    <th className="font-mono-num px-4 py-3">Quantité</th>
                    <th className="px-4 py-3">Désignation</th>
                    <th className="px-4 py-3">Emplacement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#48A9FF]/10">
                  {NOMENCLATURE.map((item) => (
                    <tr key={item.id} className="transition-colors hover:bg-[#102B46]/65">
                      <td className="font-mono-num px-4 py-2.5 font-semibold text-[#00CFE8]">
                        {String(item.number).padStart(2, '0')}
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-[#EAF5FF]">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#EAF5FF]">
                        {item.name}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[#B8D4EA]">
                        {item.location}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
