import React, { useState } from 'react';
import { Check, Download, FileArchive, FileCode2, ShieldCheck, X } from 'lucide-react';

interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
}

type DownloadKind = 'zip' | 'html';

export const DownloadModal: React.FC<DownloadModalProps> = ({ open, onClose }) => {
  const [busy, setBusy] = useState<DownloadKind | null>(null);
  const [doneKind, setDoneKind] = useState<DownloadKind | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const triggerBlobDownload = async (kind: DownloadKind) => {
    setBusy(kind);
    setDoneKind(null);
    setErrorMsg(null);
    const filename =
      kind === 'zip' ? 'SMART-FLOOD-GUARD.zip' : 'SMART-FLOOD-GUARD.html';
    const url = `/${filename}`;

    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      setDoneKind(kind);
    } catch {
      setErrorMsg(
        'Le navigateur a bloqué le téléchargement depuis cet aperçu. Ouvrez la présentation dans un nouvel onglet (ou utilisez le fichier .zip directement depuis les fichiers du projet).'
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Télécharger la présentation hors ligne"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071525]/82 p-4"
      onClick={onClose}
    >
      <div
        className="sfg-panel-dark w-full max-w-lg rounded-2xl p-6 text-[#EAF5FF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[#00CFE8]">
              Version hors ligne · 100 % autonome
            </p>
            <h2 className="font-display mt-1 text-xl font-bold tracking-tight text-[#EAF5FF]">
              Télécharger SMART FLOOD GUARD
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de téléchargement"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#48A9FF]/25 bg-[#071525]/60 text-[#9EC0DC] transition-colors hover:border-[#00CFE8]/50 hover:text-[#EAF5FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#B8D4EA]">
          Choisissez l’archive <strong className="text-[#EAF5FF]">.zip</strong> (recommandée
          pour éviter l’avertissement de sécurité des navigateurs sur les fichiers{' '}
          <code className="font-mono-num text-xs text-[#48A9FF]">.html</code>). Les 11 scènes 3D et vos deux
          fiches techniques originales sont intégrées dans le fichier.
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => triggerBlobDownload('zip')}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#00CFE8] bg-[#00CFE8] px-4 py-3.5 text-left text-[#071525] transition-colors hover:bg-[#48A9FF] hover:border-[#48A9FF] disabled:cursor-wait disabled:opacity-70"
          >
            <div className="flex items-center gap-3">
              <FileArchive className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-sm font-bold">
                  Télécharger en archive (.zip) — Recommandé
                </p>
                <p className="text-xs font-medium text-[#071525]/80">
                  Contient SMART-FLOOD-GUARD.html + guide LISEZ-MOI.txt
                </p>
              </div>
            </div>
            {doneKind === 'zip' ? (
              <Check className="h-5 w-5 shrink-0" />
            ) : (
              <Download className="h-4 w-4 shrink-0" />
            )}
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => triggerBlobDownload('html')}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#48A9FF]/28 bg-[#071525]/65 px-4 py-3 text-left text-[#EAF5FF] transition-colors hover:border-[#00CFE8]/55 hover:bg-[#102B46] disabled:cursor-wait disabled:opacity-70"
          >
            <div className="flex items-center gap-3">
              <FileCode2 className="h-5 w-5 shrink-0 text-[#00CFE8]" />
              <div>
                <p className="text-sm font-semibold">
                  Télécharger le fichier unique (.html)
                </p>
                <p className="text-xs text-[#9EC0DC]">
                  Tout-en-un, aucune connexion Internet requise
                </p>
              </div>
            </div>
            {doneKind === 'html' ? (
              <Check className="h-5 w-5 shrink-0 text-[#22C55E]" />
            ) : (
              <Download className="h-4 w-4 shrink-0 text-[#9EC0DC]" />
            )}
          </button>
        </div>

        {doneKind && (
          <p className="mt-3 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/12 px-3 py-2 text-xs text-[#86EFAC]">
            Téléchargement lancé ({doneKind === 'zip' ? 'SMART-FLOOD-GUARD.zip' : 'SMART-FLOOD-GUARD.html'}).
            {doneKind === 'zip'
              ? ' Extrayez l’archive puis double-cliquez sur SMART-FLOOD-GUARD.html.'
              : ' Double-cliquez dessus pour lancer la présentation 3D.'}
          </p>
        )}

        {errorMsg && (
          <p className="mt-3 rounded-lg border border-[#F04444]/40 bg-[#F04444]/12 px-3 py-2 text-xs text-[#FCA5A5]">
            {errorMsg}
          </p>
        )}

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#48A9FF]/18 bg-[#071525]/55 p-3 text-xs leading-relaxed text-[#9EC0DC]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00CFE8]" />
          <p>
            <strong className="text-[#EAF5FF]">Pourquoi un avertissement « non sécurisé » ?</strong>{' '}
            Chrome et Windows avertissent souvent lors du téléchargement d’un fichier{' '}
            <code className="font-mono-num text-[#48A9FF]">.html</code> contenant du code 3D interactif. Ce
            fichier ne fait aucune requête externe et fonctionne 100 % en local.
          </p>
        </div>
      </div>
    </div>
  );
};
