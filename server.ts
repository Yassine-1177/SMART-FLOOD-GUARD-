import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Module-scope client strictly configured on v1beta for Gemini 3.8 TTS models
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const TTS_MODELS = [
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts',
] as const;
type TtsModel = (typeof TTS_MODELS)[number];

const DEFAULT_VOICE = 'Zephyr';
const DEFAULT_STYLE =
  'Présentatrice française de France lors d’un lancement technologique captivant. Voix féminine lumineuse, dynamique, souriante et très claire. Articulation cristalline sur chaque mot, rythme vivant et énergique sans précipitation, intonations expressives et variées comme une animatrice de conférence scientifique moderne. Aucun ton monotone ni endormi.';
const ALLOWED_VOICES = new Set(['Zephyr', 'Puck', 'Kore', 'Charon', 'Fenrir']);
const MAX_TTS_CHARS = 1500;
const MAX_MEMORY_CACHE_ENTRIES = 80;
const DISK_CACHE_DIR = path.resolve(process.cwd(), '.tts-cache');
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour fallback

interface CachedAudio {
  audioBase64: string;
  mimeType: string;
  voice: string;
  model?: string;
}

const memoryCache = new Map<string, CachedAudio>();
const inFlight = new Map<string, Promise<CachedAudio>>();
const modelRateLimitedUntil = new Map<TtsModel, number>();
const modelRateLimitLogged = new Map<TtsModel, boolean>();

function ensureCacheDir() {
  try {
    if (!fs.existsSync(DISK_CACHE_DIR)) {
      fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
    }
  } catch {
    // Non-fatal if filesystem is read-only
  }
}

function getCacheKey(voice: string, style: string, text: string): string {
  return crypto
    .createHash('sha256')
    .update(`${voice}|${style}|${text}`)
    .digest('hex');
}

function putMemoryCache(key: string, value: CachedAudio) {
  if (memoryCache.size >= MAX_MEMORY_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, value);
}

function getCachedAudio(key: string): CachedAudio | null {
  const mem = memoryCache.get(key);
  if (mem) return mem;

  try {
    const filePath = path.join(DISK_CACHE_DIR, `${key}.json`);
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as CachedAudio;
      if (parsed?.audioBase64 && parsed?.mimeType) {
        putMemoryCache(key, parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore corrupted cache files and regenerate when quota allows
  }
  return null;
}

function saveCachedAudio(key: string, value: CachedAudio) {
  putMemoryCache(key, value);
  try {
    ensureCacheDir();
    fs.writeFileSync(
      path.join(DISK_CACHE_DIR, `${key}.json`),
      JSON.stringify(value),
      'utf8'
    );
  } catch {
    // Non-fatal if disk cache cannot be written
  }
}

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; name?: string; message?: string; body?: string };
  if (e.status === 429 || e.name === 'RateLimitError') return true;
  const combined = `${e.message ?? ''} ${e.body ?? ''}`;
  return /429|rate limit|too_many_requests|resource_exhausted/i.test(combined);
}

function parseRetryMsFromMessage(err: unknown): number {
  const msg =
    String((err as { message?: string; body?: string })?.message ?? '') +
    ' ' +
    String((err as { body?: string })?.body ?? '');
  const match = msg.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
  if (!match) return DEFAULT_RATE_LIMIT_COOLDOWN_MS;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  const totalMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
  if (totalMs <= 0) return DEFAULT_RATE_LIMIT_COOLDOWN_MS;
  return Math.min(totalMs, 24 * 60 * 60 * 1000);
}

function getAvailableModels(): TtsModel[] {
  const now = Date.now();
  return TTS_MODELS.filter((m) => (modelRateLimitedUntil.get(m) ?? 0) <= now);
}

function getGlobalStatus() {
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY);
  const availableModels = getAvailableModels();
  if (availableModels.length > 0) {
    return {
      available: hasApiKey,
      hasApiKey,
      rateLimited: false,
      retryAfterSeconds: 0,
      model: availableModels[0],
    };
  }
  const now = Date.now();
  const soonestUnlock = Math.min(
    ...TTS_MODELS.map((m) => modelRateLimitedUntil.get(m) ?? now + DEFAULT_RATE_LIMIT_COOLDOWN_MS)
  );
  const remainingMs = Math.max(0, soonestUnlock - now);
  return {
    available: false,
    hasApiKey,
    rateLimited: remainingMs > 0,
    retryAfterSeconds: Math.ceil(remainingMs / 1000),
    model: null,
  };
}

async function synthesizeWithFallback(
  text: string,
  voice: string,
  style: string
): Promise<CachedAudio> {
  const candidates = getAvailableModels();
  if (candidates.length === 0) {
    const err = new Error('Tous les modèles TTS sont temporairement limités.') as Error & {
      status?: number;
    };
    err.status = 429;
    throw err;
  }

  let lastErr: unknown = null;
  for (const model of candidates) {
    try {
      const interaction = await audioAi.interactions.create(
        {
          model,
          input: [
            {
              type: 'text',
              text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'fr-FR',
                voice,
              },
            ],
          },
          store: false,
        },
        {
          retries: { strategy: 'none' },
          timeout_ms: 20000,
        }
      );

      const audio = interaction.output_audio;
      if (!audio?.data) {
        throw new Error('Réponse audio vide.');
      }

      modelRateLimitLogged.set(model, false);
      return {
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        voice,
        model,
      };
    } catch (err) {
      lastErr = err;
      if (isRateLimitError(err)) {
        const cooldownMs = parseRetryMsFromMessage(err);
        modelRateLimitedUntil.set(model, Date.now() + cooldownMs);
        if (!modelRateLimitLogged.get(model)) {
          modelRateLimitLogged.set(model, true);
          console.warn(
            `[/api/tts] Quota atteint sur ${model} (429). Pause ~${Math.max(
              1,
              Math.round(cooldownMs / 60000)
            )} min.`
          );
        }
        continue;
      }
      // For non-429 errors, try next model too if available
      continue;
    }
  }
  throw lastErr ?? new Error('Échec de la synthèse vocale.');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });
  app.use('/audio', (_req, res, next) => {
    res.setHeader('Cache-Control', 'public, max-age=604800');
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  app.get('/healthz', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get('/api/tts/status', (_req: Request, res: Response) => {
    res.json(getGlobalStatus());
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const text = rawText.replace(/\s+/g, ' ').trim();
    if (!text) {
      res.status(400).json({ error: 'Texte manquant pour la synthèse vocale.' });
      return;
    }
    if (text.length > MAX_TTS_CHARS) {
      res.status(400).json({ error: 'Texte trop long pour la synthèse vocale.' });
      return;
    }

    const requestedVoice =
      typeof req.body?.voice === 'string' && ALLOWED_VOICES.has(req.body.voice)
        ? req.body.voice
        : DEFAULT_VOICE;
    const style =
      typeof req.body?.style === 'string' && req.body.style.trim().length > 0
        ? req.body.style.trim().slice(0, 480)
        : DEFAULT_STYLE;

    // Serve persistent disk/memory cache even when daily API quotas are exhausted
    const cacheKey = getCacheKey(requestedVoice, style, text);
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Service de voix studio indisponible sur cet environnement.',
        rateLimited: false,
      });
      return;
    }

    const status = getGlobalStatus();
    if (status.rateLimited) {
      res.setHeader('Retry-After', String(status.retryAfterSeconds));
      res.status(429).json({
        error: 'Quota quotidien de la voix studio atteint. Utilisation de la voix locale du navigateur.',
        rateLimited: true,
        retryAfterSeconds: status.retryAfterSeconds,
      });
      return;
    }

    // Deduplicate concurrent requests for the exact same clip
    let task = inFlight.get(cacheKey);
    if (!task) {
      task = synthesizeWithFallback(text, requestedVoice, style).then((payload) => {
        saveCachedAudio(cacheKey, payload);
        return payload;
      });
      inFlight.set(cacheKey, task);
      void task.then(
        () => {
          inFlight.delete(cacheKey);
        },
        () => {
          inFlight.delete(cacheKey);
        }
      );
    }

    try {
      const payload = await task;
      res.json(payload);
    } catch (err) {
      if (isRateLimitError(err) || getGlobalStatus().rateLimited) {
        const current = getGlobalStatus();
        res.setHeader('Retry-After', String(current.retryAfterSeconds || 3600));
        res.status(429).json({
          error: 'Quota quotidien de la voix studio atteint. Utilisation de la voix locale du navigateur.',
          rateLimited: true,
          retryAfterSeconds: current.retryAfterSeconds || 3600,
        });
        return;
      }

      const httpStatus =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const errMsg = err instanceof Error ? err.message : 'Erreur inconnue';
      console.error(`[/api/tts] Erreur de synthèse (${httpStatus}): ${errMsg}`);
      res.status(httpStatus >= 400 && httpStatus < 600 ? httpStatus : 500).json({
        error: 'Impossible de générer la voix studio pour le moment.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SMART FLOOD GUARD server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
