import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  X,
} from 'lucide-react';
import { classifyAppUrl } from '../utils/shareLogic';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ open, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const urlKind = classifyAppUrl(currentOrigin);
  const isPublicUrl = urlKind === 'public';
  const shareUrl = isPublicUrl ? currentOrigin : '';

  const whatsappText = encodeURIComponent(
    `Bonjour,\nVoici le lien interactif 3D de notre projet scolaire SMART FLOOD GUARD (11 scènes, rotation 360°, câblage Arduino, composants cliquables & explications vocales) :\n${shareUrl}`
  );
  const whatsappUrl = `https://wa.me/?text=${whatsappText}`;

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      // Fallback for restricted iOS/WebView clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
      } catch {
        setCopied(false);
      }
      document.body.removeChild(textarea);
    }
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Partager la présentation interactive sur WhatsApp"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071525]/82 p-4"
      onClick={onClose}
    >
      <div
        className="sfg-panel-dark w-full max-w-lg rounded-2xl p-6 text-[#EAF5FF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/15 text-[#86EFAC]">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#EAF5FF]">
                Partager avec le jury (WhatsApp)
              </h2>
              <p className="text-xs text-[#9EC0DC]">
                Lien web public HTTPS — sans connexion Google
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de partage"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#48A9FF]/25 bg-[#071525]/60 text-[#9EC0DC] transition-colors hover:border-[#00CFE8]/50 hover:text-[#EAF5FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isPublicUrl ? (
          <>
            <p className="mt-4 text-xs leading-relaxed text-[#B8D4EA]">
              Depuis ce lien public, le jury peut ouvrir directement la présentation sur{' '}
              <strong className="text-[#00CFE8]">ordinateur ou téléphone</strong> sans
              compte ni authentification : parcourir les 11 scènes, explorer le modèle
              3D à 360°, consulter le câblage Arduino et écouter la voix féminine française.
            </p>

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#48A9FF]/25 bg-[#071525] px-3 py-2.5">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Lien public interactif de la présentation"
                className="font-mono-num w-full bg-transparent text-[11px] text-[#00CFE8] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#48A9FF]/25 bg-[#102B46] px-3 py-1.5 text-xs font-semibold text-[#EAF5FF] transition-colors hover:border-[#00CFE8]/55 hover:bg-[#163A5C]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#86EFAC]" />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copier
                  </>
                )}
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#22C55E] px-4 py-2.5 text-xs font-bold text-[#071525] transition-colors hover:bg-[#4ADE80]"
              >
                <MessageCircle className="h-4 w-4" />
                Envoyer sur WhatsApp
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-3 rounded-xl border border-[#FF9D42]/40 bg-[#FF9D42]/10 p-4 text-xs leading-relaxed text-[#FFE3C2]">
            <p className="flex items-center gap-2 font-semibold text-[#FFBD73]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Ne partagez pas cette adresse de prévisualisation au jury
            </p>
            <p>
              L’adresse actuelle (<span className="font-mono-num">{currentOrigin}</span>)
              est une adresse interne de travail : elle provoque une erreur{' '}
              <strong>403</strong> sur Android ou un blocage de cookie sur iPhone.
            </p>
            <p>
              Publiez d’abord l’application via le panneau <strong>Publier</strong>, puis
              ouvrez le lien public obtenu pour le partager directement sur WhatsApp ou
              Messenger.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
