import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import {
  buildExternalBrowserHref,
  isRestrictedInAppBrowser,
} from '../utils/shareLogic';

/**
 * Invisible on Safari, Chrome, Edge, Firefox, and desktop browsers.
 * Appears ONLY inside restricted social WebViews (Messenger/Facebook/Instagram)
 * to help jury members open the site cleanly in Safari or Chrome if needed.
 */
export const InAppBrowserNotice: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  const info = useMemo(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return { show: false, href: '', externalHref: null as string | null };
    }
    const ua = navigator.userAgent || '';
    const href = window.location.href;
    return {
      show: isRestrictedInAppBrowser(ua),
      href,
      externalHref: buildExternalBrowserHref(href, ua),
    };
  }, []);

  if (!info.show || dismissed) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(info.href);
      setCopied(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = info.href;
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
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="sfg-panel-dark fixed inset-x-3 bottom-[72px] z-50 mx-auto flex max-w-md items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-[11px] text-[#EAF5FF]"
    >
      <div className="min-w-0 leading-snug">
        <p className="font-semibold text-[#00CFE8]">
          Pour une meilleure expérience 3D et audio
        </p>
        <p className="text-[#B8D4EA]">
          {info.externalHref
            ? 'Ouvrez ce lien dans Chrome si Messenger limite le son.'
            : 'Touchez « ··· » puis « Ouvrir dans Safari » ou copiez le lien.'}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {info.externalHref ? (
          <a
            href={info.externalHref}
            className="inline-flex items-center gap-1 rounded-lg bg-[#00CFE8] px-2.5 py-1.5 font-semibold text-[#071525] transition-colors hover:bg-[#48A9FF]"
          >
            <ExternalLink className="h-3 w-3" />
            Chrome
          </a>
        ) : (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00CFE8] px-2.5 py-1.5 font-semibold text-[#071525] transition-colors hover:bg-[#48A9FF]"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copié' : 'Copier'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Fermer ce conseil"
          className="cursor-pointer rounded-md p-1 text-[#9EC0DC] transition-colors hover:text-[#EAF5FF]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
