export type AppUrlKind = 'public' | 'preview' | 'local';

/**
 * Classifies a URL to prevent accidentally sharing private AI Studio
 * development/preview URLs (which trigger Google 403 or cookie errors for juries).
 */
export function classifyAppUrl(rawUrl: string): AppUrlKind {
  const value = (rawUrl || '').trim();
  if (!value) return 'local';
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    if (
      parsed.protocol === 'file:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0'
    ) {
      return 'local';
    }
    if (
      host === 'aistudio.google.com' ||
      host.endsWith('.aistudio.google.com') ||
      host.startsWith('ais-dev-') ||
      host.startsWith('ais-pre-')
    ) {
      return 'preview';
    }
    if (parsed.protocol === 'https:') {
      return 'public';
    }
    return 'local';
  } catch {
    return 'local';
  }
}

/**
 * Detects restricted social in-app WebViews (Messenger, Facebook, Instagram)
 * that may restrict audio autoplay, WebGL, or cross-site cookies.
 */
export function isRestrictedInAppBrowser(userAgent: string): boolean {
  if (!userAgent) return false;
  return /\b(FBAN|FBAV|FB_IAB|Messenger|Instagram)\b/i.test(userAgent);
}

/**
 * Detects Android Chrome intent link capability so Messenger users can jump
 * directly into Chrome with one tap (iOS uses copy-link + Safari button hint).
 */
export function buildExternalBrowserHref(url: string, userAgent: string): string | null {
  if (!/^https:\/\//i.test(url)) return null;
  if (/Android/i.test(userAgent)) {
    const stripped = url.replace(/^https?:\/\//i, '');
    return `intent://${stripped}#Intent;scheme=https;package=com.android.chrome;end`;
  }
  return null;
}
