import { NOMENCLATURE_BY_ID, PartId, SceneId } from '../data/projectData';
import {
  COMPONENT_NARRATION,
  DEFAULT_VOICE_PRESET_ID,
  getVoicePreset,
  pickBestFrenchVoice,
  SCENE_NARRATION,
  splitNarrationIntoPhrases,
  VOICE_PRESETS,
  VoicePresetId,
} from './narrationLogic';

export type VoiceEngineSource = 'embedded' | 'studio' | 'local' | 'none';

const PRE_RECORDED_SCENES = new Set<SceneId>([
  'intro',
  'problematique',
  'solution',
  'alerts',
  'showcase',
  'explore',
  'exploded',
  'arduino',
  'simulation',
  'conclusion',
]);

const PRE_RECORDED_PARTS = new Set<PartId>([
  'buzzer',
  'leds',
  'controlBox',
  'column',
  'sensorSupports',
  'waterSensors',
  'oRings',
  'mainSupport',
  'columnSupport',
  'screws',
]);

function getBundledAudioUrl(
  kind: 'scene' | 'component' | 'test',
  id: string | null
): string | null {
  if (kind === 'test') return '/audio/scenes/test.mp3';
  if (kind === 'scene' && id && PRE_RECORDED_SCENES.has(id as SceneId)) {
    return `/audio/scenes/${id}.mp3`;
  }
  if (kind === 'component' && id && PRE_RECORDED_PARTS.has(id as PartId)) {
    return `/audio/parts/${id}.mp3`;
  }
  return null;
}

export interface NarratorSnapshot {
  supported: boolean;
  speaking: boolean;
  loading: boolean;
  paused: boolean;
  blocked: boolean;
  rateLimited: boolean;
  engine: VoiceEngineSource;
  presetId: VoicePresetId;
  rate: number;
  voiceName: string | null;
  localVoices: string[];
  localVoiceName: string | null;
  activeLabel: string;
  activeKind: 'scene' | 'component' | null;
  activePartId: PartId | null;
  phraseText: string;
  phraseIndex: number;
  phraseCount: number;
}

const PREF_PRESET_KEY = 'sfg_voice_preset';
const PREF_RATE_KEY = 'sfg_voice_rate';
const PREF_LOCAL_VOICE_KEY = 'sfg_local_voice';

function readStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors (private mode, file://)
  }
}

type Listener = (snapshot: NarratorSnapshot) => void;

class VoiceNarratorController {
  private hasSpeechApi =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window;
  private isFileProtocol =
    typeof window !== 'undefined' && window.location.protocol === 'file:';
  private enabled = true;
  private volume = 0.92;
  private presetId: VoicePresetId = DEFAULT_VOICE_PRESET_ID;
  private rate = 1.0;
  private paused = false;
  private speaking = false;
  private loading = false;
  private blocked = false;
  private rateLimited = false;
  private studioCooldownUntil = 0;
  private statusChecked = false;
  private engine: VoiceEngineSource = 'none';
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private preferredLocalVoiceName: string | null = null;
  private frenchVoices: SpeechSynthesisVoice[] = [];
  private activeLabel = '';
  private activeKind: 'scene' | 'component' | null = null;
  private activePartId: PartId | null = null;
  private lastSceneId: SceneId | null = null;
  private lastText = '';
  private phrases: string[] = [];
  private phraseIndex = 0;
  private activeRunId = 0;
  private phraseTimer: number | null = null;
  private fetchController: AbortController | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private voicesListenerAttached = false;
  private audioCache = new Map<string, string>(); // `${presetId}|${text}` -> data URI
  private listeners = new Set<Listener>();

  constructor() {
    const savedPreset = readStorage(PREF_PRESET_KEY);
    if (savedPreset && VOICE_PRESETS.some((p) => p.id === savedPreset)) {
      this.presetId = savedPreset as VoicePresetId;
    }
    const savedRate = Number(readStorage(PREF_RATE_KEY));
    if (Number.isFinite(savedRate) && savedRate >= 0.85 && savedRate <= 1.3) {
      this.rate = savedRate;
    }
    const savedLocal = readStorage(PREF_LOCAL_VOICE_KEY);
    if (savedLocal) this.preferredLocalVoiceName = savedLocal;

    if (this.hasSpeechApi) {
      this.ensureVoicesListener();
      this.refreshVoices();
    }
  }

  private ensureVoicesListener() {
    if (!this.hasSpeechApi || this.voicesListenerAttached) return;
    window.speechSynthesis.addEventListener?.('voiceschanged', this.handleVoicesChanged);
    this.voicesListenerAttached = true;
  }

  private getOrCreateAudioElement(): HTMLAudioElement {
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', 'true');
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private handleVoicesChanged = () => {
    this.refreshVoices();
    this.emit();
  };

  private refreshVoices() {
    if (!this.hasSpeechApi) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      this.frenchVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('fr'));
      if (this.preferredLocalVoiceName) {
        const manual = this.frenchVoices.find(
          (v) => v.name === this.preferredLocalVoiceName
        );
        if (manual) {
          this.selectedVoice = manual;
          return;
        }
      }
      const preset = getVoicePreset(this.presetId);
      this.selectedVoice = pickBestFrenchVoice(voices, preset.gender);
    } catch {
      this.frenchVoices = [];
      this.selectedVoice = null;
    }
  }

  private clearPhraseTimer() {
    if (this.phraseTimer !== null) {
      window.clearTimeout(this.phraseTimer);
      this.phraseTimer = null;
    }
  }

  private cancelInFlight() {
    if (this.fetchController) {
      this.fetchController.abort();
      this.fetchController = null;
    }
    if (this.audioEl) {
      try {
        this.audioEl.onplay = null;
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.ontimeupdate = null;
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // Ignore audio reset errors
      }
    }
    if (this.hasSpeechApi) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech cancel errors
      }
    }
  }

  private getSnapshot(): NarratorSnapshot {
    const supported = !this.isFileProtocol || this.hasSpeechApi;
    const preset = getVoicePreset(this.presetId);
    const voiceName =
      this.engine === 'embedded' || this.engine === 'studio'
        ? preset.label
        : this.selectedVoice?.name ?? null;
    return {
      supported,
      speaking: this.speaking,
      loading: this.loading,
      paused: this.paused,
      blocked: this.blocked,
      rateLimited: this.rateLimited,
      engine: this.engine,
      presetId: this.presetId,
      rate: this.rate,
      voiceName,
      localVoices: this.frenchVoices.map((v) => v.name),
      localVoiceName: this.selectedVoice?.name ?? null,
      activeLabel: this.activeLabel,
      activeKind: this.activeKind,
      activePartId: this.activePartId,
      phraseText: this.phrases[this.phraseIndex] ?? '',
      phraseIndex: this.phraseIndex,
      phraseCount: this.phrases.length,
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  subscribe(listener: Listener): () => void {
    this.ensureVoicesListener();
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Unlocks audio playback on the very first explicit user gesture
   * (pointerdown / touchstart / keydown) so Scene 1 female narration starts
   * immediately without requiring the user to switch scenes back and forth.
   */
  unlockFromUserGesture() {
    if (!this.enabled || this.paused || this.speaking) return;
    if (this.blocked) {
      this.blocked = false;
      this.replayCurrent();
    } else if (!this.speaking && this.lastSceneId && this.activeRunId === 0) {
      this.replayCurrent();
    }
  }

  setEnabled(enabled: boolean) {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    } else {
      this.replayCurrent();
    }
    this.emit();
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
  }

  setPreset(presetId: VoicePresetId) {
    if (this.presetId === presetId) return;
    this.presetId = presetId;
    writeStorage(PREF_PRESET_KEY, presetId);
    this.refreshVoices();
    if (this.enabled && (this.lastText || this.lastSceneId)) {
      this.paused = false;
      this.replayCurrent();
    } else {
      this.emit();
    }
  }

  setRate(rate: number) {
    const clamped = Math.max(0.9, Math.min(1.25, rate));
    this.rate = clamped;
    writeStorage(PREF_RATE_KEY, String(clamped));
    if (this.audioEl) {
      this.audioEl.playbackRate = clamped;
    }
    this.emit();
    // If local SpeechSynthesis is active, restart current cue with new pace
    if (!this.audioEl && this.engine === 'local' && this.speaking && this.enabled) {
      this.replayCurrent();
    }
  }

  setLocalVoiceName(name: string) {
    this.preferredLocalVoiceName = name || null;
    if (name) writeStorage(PREF_LOCAL_VOICE_KEY, name);
    this.refreshVoices();
    if (this.enabled && this.engine === 'local') {
      this.paused = false;
      this.replayCurrent();
    } else {
      this.emit();
    }
  }

  setPaused(paused: boolean) {
    if (this.paused === paused) return;
    this.paused = paused;

    if (this.audioEl) {
      try {
        if (paused) {
          this.audioEl.pause();
          this.clearPhraseTimer();
        } else if (this.audioEl.src) {
          void this.audioEl.play().catch(() => {
            this.blocked = true;
            this.emit();
          });
          this.syncAudioSubtitleProgress();
        }
      } catch {
        // Ignore playback pause/resume exceptions
      }
      this.emit();
      return;
    }

    if (this.hasSpeechApi) {
      try {
        if (paused) {
          if (window.speechSynthesis.speaking) window.speechSynthesis.pause();
          this.clearPhraseTimer();
        } else if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          this.scheduleFallbackPhrase(this.activeRunId, this.phrases[this.phraseIndex] ?? '');
        }
      } catch {
        // Ignore synthesis state exceptions
      }
    }
    this.emit();
  }

  stop() {
    this.activeRunId += 1;
    this.clearPhraseTimer();
    this.cancelInFlight();
    this.speaking = false;
    this.loading = false;
    this.blocked = false;
    this.emit();
  }

  private scheduleFallbackPhrase(runId: number, currentPhrase: string) {
    this.clearPhraseTimer();
    if (!this.speaking || this.paused || runId !== this.activeRunId) return;
    if (this.phraseIndex >= this.phrases.length - 1) return;

    const preset = getVoicePreset(this.presetId);
    const speedFactor = Math.max(0.85, preset.localRate * this.rate);
    const estimatedMs = Math.max(
      1800,
      Math.min(7000, (currentPhrase.length * 64 + 420) / speedFactor)
    );
    this.phraseTimer = window.setTimeout(() => {
      if (runId !== this.activeRunId || !this.speaking || this.paused) return;
      this.phraseIndex = Math.min(this.phrases.length - 1, this.phraseIndex + 1);
      this.emit();
      this.scheduleFallbackPhrase(runId, this.phrases[this.phraseIndex] ?? '');
    }, estimatedMs);
  }

  private syncAudioSubtitleProgress() {
    const audio = this.audioEl;
    if (!audio || !this.phrases.length) return;
    const totalChars = this.phrases.reduce((acc, p) => acc + p.length, 0) || 1;
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    if (dur <= 0) return;

    const ratio = Math.max(0, Math.min(0.999, audio.currentTime / dur));
    let cumulative = 0;
    let targetIdx = this.phrases.length - 1;
    for (let i = 0; i < this.phrases.length; i++) {
      cumulative += this.phrases[i].length / totalChars;
      if (ratio < cumulative) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx !== this.phraseIndex) {
      this.phraseIndex = targetIdx;
      this.emit();
    }
  }

  private playAudioDataUri(
    runId: number,
    dataUri: string,
    sourceEngine: VoiceEngineSource = 'studio'
  ) {
    if (runId !== this.activeRunId) return;
    const audio = this.getOrCreateAudioElement();
    audio.src = dataUri;
    audio.currentTime = 0;
    audio.volume = this.volume;
    audio.playbackRate = this.rate;
    this.engine = sourceEngine;
    this.loading = false;
    this.blocked = false;

    audio.ontimeupdate = () => {
      if (runId !== this.activeRunId) return;
      this.syncAudioSubtitleProgress();
    };

    audio.onplay = () => {
      if (runId !== this.activeRunId) return;
      this.speaking = true;
      this.blocked = false;
      this.emit();
    };

    audio.onended = () => {
      if (runId !== this.activeRunId) return;
      this.clearPhraseTimer();
      this.speaking = false;
      this.phraseIndex = Math.max(0, this.phrases.length - 1);
      this.emit();
    };

    audio.onerror = () => {
      if (runId !== this.activeRunId) return;
      this.speaking = false;
      this.speakWithBrowserFallback(runId, this.lastText);
    };

    if (this.paused) {
      this.speaking = false;
      this.emit();
      return;
    }

    audio.play().catch((err) => {
      if (runId !== this.activeRunId) return;
      const errName = (err as { name?: string })?.name || '';
      if (errName === 'NotAllowedError') {
        this.speaking = false;
        this.blocked = true;
        this.emit();
      } else {
        this.speakWithBrowserFallback(runId, this.lastText);
      }
    });
  }

  private speakWithBrowserFallback(runId: number, text: string) {
    if (runId !== this.activeRunId) return;
    this.loading = false;
    if (!this.hasSpeechApi) {
      this.engine = 'none';
      this.speaking = false;
      this.blocked = false;
      this.emit();
      return;
    }

    this.engine = 'local';
    this.refreshVoices();
    const preset = getVoicePreset(this.presetId);

    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel error
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    if (this.selectedVoice) {
      utterance.voice = this.selectedVoice;
    }
    utterance.volume = this.volume;
    // Lively, crisp keynote cadence instead of slow/flat speech
    utterance.rate = Math.max(0.9, Math.min(1.3, preset.localRate * this.rate));
    utterance.pitch = preset.localPitch;

    utterance.onstart = () => {
      if (runId !== this.activeRunId) return;
      this.speaking = true;
      this.blocked = false;
      this.emit();
      this.scheduleFallbackPhrase(runId, this.phrases[0] ?? '');
    };

    utterance.onend = () => {
      if (runId !== this.activeRunId) return;
      this.clearPhraseTimer();
      this.speaking = false;
      this.emit();
    };

    utterance.onerror = (ev) => {
      if (runId !== this.activeRunId) return;
      this.clearPhraseTimer();
      this.speaking = false;
      if (ev.error === 'not-allowed') {
        this.blocked = true;
      }
      this.emit();
    };

    this.speaking = false;
    this.blocked = false;
    this.emit();

    try {
      window.speechSynthesis.speak(utterance);
      if (this.paused) window.speechSynthesis.pause();
    } catch {
      this.blocked = true;
      this.emit();
    }
  }

  private isStudioTemporarilyUnavailable(): boolean {
    if (this.studioCooldownUntil > Date.now()) return true;
    if (this.rateLimited && this.studioCooldownUntil <= Date.now()) {
      this.rateLimited = false;
    }
    return false;
  }

  private markRateLimited(retryAfterSeconds = 3600) {
    const safeSec = Math.max(60, Math.min(24 * 3600, retryAfterSeconds));
    this.rateLimited = true;
    this.studioCooldownUntil = Date.now() + safeSec * 1000;
  }

  private async checkServerTtsStatus(): Promise<boolean> {
    if (this.statusChecked) return !this.isStudioTemporarilyUnavailable();
    this.statusChecked = true;
    try {
      const res = await fetch('/api/tts/status');
      if (!res.ok) return true;
      const data = (await res.json()) as {
        available?: boolean;
        rateLimited?: boolean;
        retryAfterSeconds?: number;
      };
      if (data.rateLimited) {
        this.markRateLimited(data.retryAfterSeconds || 3600);
        return false;
      }
      if (data.available === false) {
        this.studioCooldownUntil = Date.now() + 10 * 60 * 1000;
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  private startSpeech(
    text: string,
    kind: 'scene' | 'component',
    label: string,
    partId: PartId | null,
    bundledUrl: string | null = null
  ) {
    this.lastText = text;
    this.activeKind = kind;
    this.activeLabel = label;
    this.activePartId = partId;
    this.phrases = splitNarrationIntoPhrases(text);
    this.phraseIndex = 0;

    if (!this.enabled || !text) {
      this.stop();
      return;
    }

    this.activeRunId += 1;
    const runId = this.activeRunId;
    this.clearPhraseTimer();
    this.cancelInFlight();
    this.speaking = false;
    this.blocked = false;

    const preset = getVoicePreset(this.presetId);

    // ALWAYS prefer the bundled pre-recorded French female MP3 on default Zephyr preset
    // so Google Chrome, Avast Secure Browser, Edge, Safari & mobile WhatsApp play the EXACT same audio bytes!
    if (bundledUrl && preset.id === DEFAULT_VOICE_PRESET_ID && !this.isFileProtocol) {
      this.playAudioDataUri(runId, bundledUrl, 'embedded');
      return;
    }

    if (this.isFileProtocol) {
      this.speakWithBrowserFallback(runId, text);
      return;
    }

    const cacheKey = `${preset.id}|${text}`;
    const cachedUri = this.audioCache.get(cacheKey);
    if (cachedUri) {
      this.playAudioDataUri(runId, cachedUri, 'studio');
      return;
    }

    if (this.isStudioTemporarilyUnavailable()) {
      this.speakWithBrowserFallback(runId, text);
      return;
    }

    this.loading = true;
    this.engine = 'studio';
    this.emit();

    const controller = new AbortController();
    this.fetchController = controller;

    void (async () => {
      const statusOk = await this.checkServerTtsStatus();
      if (runId !== this.activeRunId) return;
      if (!statusOk) {
        this.fetchController = null;
        this.speakWithBrowserFallback(runId, text);
        return;
      }

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voice: preset.voice,
            style: preset.style,
          }),
          signal: controller.signal,
        });

        if (res.status === 429) {
          const errBody = (await res.json().catch(() => ({}))) as {
            retryAfterSeconds?: number;
          };
          this.markRateLimited(errBody.retryAfterSeconds || 3600);
          if (runId !== this.activeRunId) return;
          this.fetchController = null;
          this.speakWithBrowserFallback(runId, text);
          return;
        }

        if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
        };

        if (runId !== this.activeRunId) return;
        this.fetchController = null;
        if (!data?.audioBase64) throw new Error('Empty audio payload');
        const mime = data.mimeType || 'audio/wav';
        const dataUri = `data:${mime};base64,${data.audioBase64}`;
        if (this.audioCache.size > 48) {
          const oldest = this.audioCache.keys().next().value;
          if (oldest) this.audioCache.delete(oldest);
        }
        this.audioCache.set(cacheKey, dataUri);
        this.playAudioDataUri(runId, dataUri);
      } catch (err) {
        if (runId !== this.activeRunId) return;
        if ((err as { name?: string })?.name === 'AbortError') return;
        this.fetchController = null;
        this.speakWithBrowserFallback(runId, text);
      }
    })();
  }

  speakScene(sceneId: SceneId) {
    // Prevent duplicate restarts when React StrictMode re-runs the same scene effect
    if (
      this.lastSceneId === sceneId &&
      this.activeKind === 'scene' &&
      (this.speaking || this.loading)
    ) {
      return;
    }
    this.lastSceneId = sceneId;
    const text = SCENE_NARRATION[sceneId] ?? '';
    this.startSpeech(
      text,
      'scene',
      `Scène · ${sceneId}`,
      null,
      getBundledAudioUrl('scene', sceneId)
    );
  }

  speakComponent(partId: PartId) {
    const item = NOMENCLATURE_BY_ID[partId];
    const text = COMPONENT_NARRATION[partId] ?? '';
    const label = item
      ? `Repère ${String(item.number).padStart(2, '0')} · ${item.name}`
      : partId;
    this.startSpeech(
      text,
      'component',
      label,
      partId,
      getBundledAudioUrl('component', partId)
    );
  }

  replayCurrent() {
    if (this.activeKind === 'component' && this.activePartId) {
      this.speakComponent(this.activePartId);
    } else if (this.lastSceneId) {
      this.speakScene(this.lastSceneId);
    }
  }

  testVoice() {
    const savedScene = this.lastSceneId;
    const savedKind = this.activeKind;
    const savedPart = this.activePartId;
    const sample =
      'Bonjour ! Test de la voix off de Smart Flood Guard : une diction claire, dynamique et identique sur Chrome comme sur Avast.';
    this.startSpeech(
      sample,
      'scene',
      'Test vocal · fr-FR',
      null,
      getBundledAudioUrl('test', 'test')
    );
    // Keep underlying scene/component reference intact so Réécouter replays the real content
    this.lastSceneId = savedScene;
    this.activeKind = savedKind;
    this.activePartId = savedPart;
  }

  dispose() {
    this.stop();
    if (this.hasSpeechApi && this.voicesListenerAttached) {
      window.speechSynthesis.removeEventListener?.(
        'voiceschanged',
        this.handleVoicesChanged
      );
      this.voicesListenerAttached = false;
    }
  }
}

export const voiceNarrator = new VoiceNarratorController();
