import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Hand,
  Layers,
  Maximize2,
  MessageCircle,
  Minimize2,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  AlertLevel,
  CameraPresetId,
  NOMENCLATURE,
  NOMENCLATURE_BY_ID,
  PartId,
  PROJECT_IDENTITY,
  SCENES,
  SceneId,
  SHOWCASE_SHOTS,
} from './data/projectData';
import {
  evaluateWaterState,
  getNextScene,
  getPrevScene,
  getSceneIndex,
  getSceneProgress,
  resolveInitialScene,
} from './utils/floodLogic';
import { buzzerAudio } from './utils/buzzerAudio';
import { DEFAULT_VOICE_PRESET_ID, VoicePresetId } from './utils/narrationLogic';
import { NarratorSnapshot, voiceNarrator } from './utils/voiceNarrator';
import { FloodGuardScene } from './components/FloodGuardScene';
import { ChapterPanel } from './components/ChapterPanel';
import { PartDetailCard } from './components/PartDetailCard';
import { WorksheetsModal } from './components/WorksheetsModal';
import { DownloadModal } from './components/DownloadModal';
import { ArduinoLabPanel } from './components/ArduinoLabPanel';
import { ArduinoWiringStage } from './components/ArduinoWiringStage';
import {
  SubtitleOverlay,
  SubtitlePosition,
  VoiceControlButton,
} from './components/VoiceControlBar';
import { RadialFanStage } from './components/RadialFanStage';
import {
  SceneTransitionLayer,
  TransitionKind,
} from './components/SceneTransitionLayer';
import { VideoRibbonSweep } from './components/VideoRibbonSweep';
import { ShareModal } from './components/ShareModal';
import { InAppBrowserNotice } from './components/InAppBrowserNotice';
import {
  AUTO_PRESENT_DURATION_MS,
  getAutoPresentNextScene,
} from './utils/editionLogic';

export default function App() {
  const [sceneId, setSceneId] = useState<SceneId>(() =>
    typeof window !== 'undefined' ? resolveInitialScene(window.location.search) : 'intro'
  );
  const isStandaloneFile =
    typeof window !== 'undefined' && window.location.protocol === 'file:';
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId | null>(null);
  const [cameraRequestKey, setCameraRequestKey] = useState(0);
  const [selectedPart, setSelectedPart] = useState<PartId | null>(null);
  const [hoveredPart, setHoveredPart] = useState<PartId | null>(null);
  const [explodeTarget, setExplodeTarget] = useState<number>(() =>
    typeof window !== 'undefined' &&
    resolveInitialScene(window.location.search) === 'exploded'
      ? 1
      : 0
  );
  const [waterLevel, setWaterLevel] = useState<number>(12);
  const [alertDemoLevel, setAlertDemoLevel] = useState<AlertLevel>('normal');
  const [autoRising, setAutoRising] = useState<boolean>(false);
  const [animationsPaused, setAnimationsPaused] = useState<boolean>(false);
  const [manualMode, setManualMode] = useState<boolean>(false);
  const [showcaseShotLabel, setShowcaseShotLabel] = useState<string>(
    'Vue générale en perspective'
  );
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [arduinoConditionIdx, setArduinoConditionIdx] = useState<number>(0);
  const [wiringTableOpen, setWiringTableOpen] = useState<boolean>(false);
  const [showSheetsModal, setShowSheetsModal] = useState<boolean>(false);
  const [showDownloadModal, setShowDownloadModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [autoPresentActive, setAutoPresentActive] = useState<boolean>(false);
  // Buzzer sound strictly muted by default (opt-in only after user action!)
  const [buzzerMuted, setBuzzerMuted] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [guidedTourActive, setGuidedTourActive] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [voiceVolume, setVoiceVolume] = useState<number>(0.95);
  const [subtitlesOn, setSubtitlesOn] = useState<boolean>(true);
  const [narratorSnap, setNarratorSnap] = useState<NarratorSnapshot>({
    supported: true,
    speaking: false,
    loading: false,
    paused: false,
    blocked: false,
    rateLimited: false,
    engine: 'embedded',
    presetId: DEFAULT_VOICE_PRESET_ID,
    rate: 1.0,
    voiceName: null,
    localVoices: [],
    localVoiceName: null,
    activeLabel: '',
    activeKind: null,
    activePartId: null,
    phraseText: '',
    phraseIndex: 0,
    phraseCount: 0,
  });
  const guidedTimerRef = useRef<number | null>(null);
  const [introRevealed, setIntroRevealed] = useState<boolean>(false);
  const [fanClosing, setFanClosing] = useState<boolean>(false);
  const [showComparisonFan, setShowComparisonFan] = useState<boolean>(false);
  const [transitionActive, setTransitionActive] = useState<boolean>(false);
  const [transitionKind, setTransitionKind] = useState<TransitionKind>('fade');
  const [transitionTarget, setTransitionTarget] = useState<SceneId | null>(null);
  const isTransitioningRef = useRef<boolean>(false);
  const transitionTimersRef = useRef<number[]>([]);

  // Sync Web Audio buzzer strictly to active danger state in Scene 9 (simulation)
  useEffect(() => {
    buzzerAudio.setMuted(buzzerMuted);
    const shouldSound =
      sceneId === 'simulation' && evaluateWaterState(waterLevel).buzzerActive;
    buzzerAudio.setActive(shouldSound);
  }, [sceneId, waterLevel, buzzerMuted]);

  // Subscribe to French voice-over narrator snapshots (do NOT dispose singleton on StrictMode unmount)
  useEffect(() => {
    const unsub = voiceNarrator.subscribe(setNarratorSnap);
    return () => {
      unsub();
    };
  }, []);

  // Unlock Scene 1 narration immediately on the very first user gesture (pointer/touch/key)
  useEffect(() => {
    const handleFirstGesture = () => {
      if (voiceEnabled && !animationsPaused) {
        voiceNarrator.unlockFromUserGesture();
      }
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('touchstart', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [voiceEnabled, animationsPaused]);

  // Trigger scene narration cleanly on every scene change (canceling any prior utterance)
  useEffect(() => {
    voiceNarrator.speakScene(sceneId);
  }, [sceneId]);

  // Keep voice-over volume, mute, and pause synchronized with app controls
  useEffect(() => {
    voiceNarrator.setEnabled(voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    voiceNarrator.setVolume(voiceVolume);
  }, [voiceVolume]);

  useEffect(() => {
    voiceNarrator.setPaused(animationsPaused);
  }, [animationsPaused]);

  useEffect(() => {
    return () => {
      buzzerAudio.dispose();
      if (guidedTimerRef.current !== null) window.clearInterval(guidedTimerRef.current);
      transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
      transitionTimersRef.current = [];
    };
  }, []);

  // Staggered intro title reveal synchronized cleanly after the VideoRibbonSweep parts away
  useEffect(() => {
    if (sceneId !== 'intro') {
      setIntroRevealed(false);
      return;
    }
    setIntroRevealed(false);
    const id = window.setTimeout(() => setIntroRevealed(true), 1250);
    return () => window.clearTimeout(id);
  }, [sceneId]);

  // Scene 8 auto-rise pedagogical loop
  useEffect(() => {
    if (!autoRising || sceneId !== 'simulation') return;
    const id = window.setInterval(() => {
      setWaterLevel((prev) => {
        if (prev >= 100) {
          setAutoRising(false);
          return 100;
        }
        return Math.min(100, prev + 1.2);
      });
    }, 80);
    return () => window.clearInterval(id);
  }, [autoRising, sceneId]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Automatically cycle the 3 alert levels in Scene 4 for effortless Jury viewing
  useEffect(() => {
    if (sceneId !== 'alerts' || animationsPaused) return;
    const order: AlertLevel[] = ['normal', 'alert', 'danger'];
    const id = window.setInterval(() => {
      setAlertDemoLevel((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    }, 3600);
    return () => window.clearInterval(id);
  }, [sceneId, animationsPaused]);

  // Automatically cycle the 3 logical conditions in Scene 8 (Arduino) when not paused
  useEffect(() => {
    if (sceneId !== 'arduino' || animationsPaused) return;
    const id = window.setInterval(() => {
      setArduinoConditionIdx((idx) => (idx + 1) % 3);
    }, 3800);
    return () => window.clearInterval(id);
  }, [sceneId, animationsPaused]);

  const stopGuidedTour = useCallback(() => {
    setGuidedTourActive(false);
    if (guidedTimerRef.current !== null) {
      window.clearInterval(guidedTimerRef.current);
      guidedTimerRef.current = null;
    }
  }, []);

  const applySceneSwitch = useCallback((next: SceneId) => {
    setAutoRising(false);
    setSelectedPart(null);
    setHoveredPart(null);
    setCameraPreset(null);
    setShowComparisonFan(false);
    setFanClosing(false);
    setSceneId(next);

    if (next === 'exploded') {
      setExplodeTarget(1);
    } else {
      setExplodeTarget(0);
    }
    if (next === 'showcase') {
      setManualMode(false);
    }
    if (next === 'alerts') {
      setAlertDemoLevel('normal');
    }
    if (next === 'arduino') {
      setArduinoConditionIdx(0);
    }
  }, []);

  const navigateScene = useCallback(
    (next: SceneId, fromAuto = false) => {
      if (next === sceneId || isTransitioningRef.current) return;
      buzzerAudio.unlock();
      stopGuidedTour();
      if (!fromAuto) setAutoPresentActive(false);
      isTransitioningRef.current = true;
      transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
      transitionTimersRef.current = [];

      const isWiringToArduino =
        (sceneId === 'wiring' && next === 'arduino') ||
        (sceneId === 'arduino' && next === 'wiring');

      const kind: TransitionKind =
        next === 'intro' || next === 'conclusion'
          ? 'ribbon'
          : next === 'simulation' || next === 'alerts'
          ? 'dive'
          : next === 'problematique' ||
            next === 'solution' ||
            next === 'showcase' ||
            next === 'explore' ||
            next === 'exploded'
          ? 'iris'
          : 'fade';

      const leavingFan = sceneId === 'problematique' || sceneId === 'solution';
      setTransitionKind(kind);
      setTransitionTarget(next);

      if (isWiringToArduino) {
        // Direct seamless camera zoom-out / zoom-in on the exact same #071426 backdrop (no flash, no veil!)
        applySceneSwitch(next);
        const tUnlock = window.setTimeout(() => {
          isTransitioningRef.current = false;
        }, 420);
        transitionTimersRef.current = [tUnlock];
        return;
      }

      if (leavingFan) {
        // Trigger true reverse mechanical fold-in animation BEFORE switching scenes
        setFanClosing(true);
        const tVeil = window.setTimeout(() => {
          setTransitionActive(true);
        }, 320);
        const tSwitch = window.setTimeout(() => {
          applySceneSwitch(next);
        }, 720);
        const tFadeOut = window.setTimeout(() => {
          setTransitionActive(false);
        }, 840);
        const tUnlock = window.setTimeout(() => {
          isTransitioningRef.current = false;
        }, 1180);
        transitionTimersRef.current = [tVeil, tSwitch, tFadeOut, tUnlock];
      } else {
        setTransitionActive(true);
        const tSwitch = window.setTimeout(() => {
          applySceneSwitch(next);
        }, 360);
        const tFadeOut = window.setTimeout(() => {
          setTransitionActive(false);
        }, 480);
        const tUnlock = window.setTimeout(() => {
          isTransitioningRef.current = false;
        }, 820);
        transitionTimersRef.current = [tSwitch, tFadeOut, tUnlock];
      }
    },
    [applySceneSwitch, sceneId, stopGuidedTour]
  );

  const toggleGuidedTour = useCallback(() => {
    if (guidedTourActive) {
      stopGuidedTour();
      return;
    }
    setGuidedTourActive(true);
    let idx = 0;
    setSelectedPart(NOMENCLATURE[0].id);
    guidedTimerRef.current = window.setInterval(() => {
      idx = (idx + 1) % NOMENCLATURE.length;
      setSelectedPart(NOMENCLATURE[idx].id);
    }, 3400);
  }, [guidedTourActive, stopGuidedTour]);

  const requestCameraPreset = useCallback((preset: CameraPresetId) => {
    setSelectedPart(null);
    setManualMode(true);
    setCameraPreset(preset);
    setCameraRequestKey((k) => k + 1);
  }, []);

  const handleSelectPart = useCallback(
    (partId: PartId | null) => {
      buzzerAudio.unlock();
      stopGuidedTour();
      setSelectedPart(partId);
      if (partId === null) {
        voiceNarrator.stop();
        setCameraPreset(sceneId === 'exploded' ? 'exploded' : 'perspective');
        setCameraRequestKey((k) => k + 1);
      } else {
        setVoiceEnabled(true);
        setAnimationsPaused(false);
        voiceNarrator.setEnabled(true);
        voiceNarrator.setPaused(false);
        voiceNarrator.speakComponent(partId);
      }
    },
    [sceneId, stopGuidedTour]
  );

  const handleSelectByOffset = useCallback(
    (delta: number) => {
      stopGuidedTour();
      const targetId: PartId = !selectedPart
        ? NOMENCLATURE[0].id
        : NOMENCLATURE[
            (NOMENCLATURE.findIndex((i) => i.id === selectedPart) +
              delta +
              NOMENCLATURE.length) %
              NOMENCLATURE.length
          ].id;
      setSelectedPart(targetId);
      setVoiceEnabled(true);
      setAnimationsPaused(false);
      voiceNarrator.setEnabled(true);
      voiceNarrator.setPaused(false);
      voiceNarrator.speakComponent(targetId);
    },
    [selectedPart, stopGuidedTour]
  );

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleReplayNarration = useCallback(() => {
    setVoiceEnabled(true);
    setAnimationsPaused(false);
    voiceNarrator.setEnabled(true);
    voiceNarrator.setPaused(false);
    voiceNarrator.replayCurrent();
  }, []);

  const handleStopNarration = useCallback(() => {
    voiceNarrator.stop();
  }, []);

  const handleChangeVoicePreset = useCallback((presetId: VoicePresetId) => {
    setVoiceEnabled(true);
    setAnimationsPaused(false);
    voiceNarrator.setEnabled(true);
    voiceNarrator.setPaused(false);
    voiceNarrator.setPreset(presetId);
  }, []);

  const handleChangeVoiceRate = useCallback((rate: number) => {
    voiceNarrator.setRate(rate);
  }, []);

  const handleChangeLocalVoice = useCallback((voiceName: string) => {
    setVoiceEnabled(true);
    setAnimationsPaused(false);
    voiceNarrator.setEnabled(true);
    voiceNarrator.setPaused(false);
    voiceNarrator.setLocalVoiceName(voiceName);
  }, []);

  const handleTestVoice = useCallback(() => {
    setVoiceEnabled(true);
    setAnimationsPaused(false);
    voiceNarrator.setEnabled(true);
    voiceNarrator.setPaused(false);
    voiceNarrator.testVoice();
  }, []);

  // Optional Jury Auto-Presentation progression across all 10 scenes
  useEffect(() => {
    if (!autoPresentActive || animationsPaused) return;
    if (showSheetsModal || showDownloadModal || showShareModal) return;
    const next = getAutoPresentNextScene(sceneId);
    if (!next) {
      setAutoPresentActive(false);
      return;
    }
    const dwell = AUTO_PRESENT_DURATION_MS[sceneId] || 8000;
    const id = window.setTimeout(() => {
      navigateScene(next, true);
    }, dwell);
    return () => window.clearTimeout(id);
  }, [
    animationsPaused,
    autoPresentActive,
    navigateScene,
    sceneId,
    showDownloadModal,
    showShareModal,
    showSheetsModal,
  ]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showSheetsModal || showDownloadModal || showShareModal) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape' && selectedPart) {
        handleSelectPart(null);
      } else if (e.key === 'h' || e.key === 'H') {
        if (sceneId === 'showcase' || sceneId === 'explore' || sceneId === 'exploded') {
          setControlsCollapsed((c) => !c);
        }
      } else if (e.key === 'ArrowRight') {
        const next = getNextScene(sceneId);
        if (next) navigateScene(next);
      } else if (e.key === 'ArrowLeft') {
        const prev = getPrevScene(sceneId);
        if (prev) navigateScene(prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleSelectPart,
    navigateScene,
    sceneId,
    selectedPart,
    showDownloadModal,
    showShareModal,
    showSheetsModal,
  ]);

  const currentIndex = getSceneIndex(sceneId);
  const progressPercent = getSceneProgress(sceneId);
  const isDarkAtmosphere = true;
  const showInteractiveDock =
    sceneId === 'showcase' || sceneId === 'explore' || sceneId === 'exploded';
  const subtitlePosition: SubtitlePosition =
    sceneId === 'intro'
      ? 'intro'
      : sceneId === 'conclusion'
      ? 'top-left'
      : sceneId === 'problematique' || sceneId === 'solution'
      ? 'top-right'
      : showInteractiveDock
      ? controlsCollapsed
        ? 'above-pill'
        : selectedPart
        ? 'above-dock-left'
        : 'top-right'
      : sceneId === 'wiring'
      ? 'above-pill'
      : 'bottom-right';

  return (
    <div
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#071525]"
      data-scene={sceneId}
      data-exploded={explodeTarget > 0.5 ? 'true' : 'false'}
      data-selected-part={selectedPart ?? ''}
    >
      {/* Continuous full-viewport 3D world controlled by GSAP */}
      <FloodGuardScene
        sceneId={sceneId}
        edition="enhanced"
        cameraPreset={cameraPreset}
        cameraRequestKey={cameraRequestKey}
        selectedPart={selectedPart}
        explodeTarget={explodeTarget}
        waterLevel={waterLevel}
        alertDemoLevel={alertDemoLevel}
        arduinoConditionIdx={arduinoConditionIdx}
        animationsPaused={animationsPaused}
        manualMode={manualMode}
        showMarkers={sceneId === 'exploded' || explodeTarget > 0.35}
        onSelectPart={handleSelectPart}
        onHoverPart={setHoveredPart}
        onShowcaseShotChange={setShowcaseShotLabel}
      />

      {/* Soft readability scrim adapted smoothly per scene atmosphere */}
      {isDarkAtmosphere &&
        sceneId !== 'explore' &&
        sceneId !== 'exploded' &&
        sceneId !== 'conclusion' && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 left-0 z-10 w-[56%] max-w-[680px] bg-gradient-to-r from-[#071525]/86 via-[#071525]/44 to-transparent"
          />
        )}
      {sceneId === 'intro' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-28 bg-gradient-to-t from-[#071525]/80 via-[#071525]/28 to-transparent"
        />
      )}

      {/* Sleek Top Navigation & Progress Bar (hidden on Scene 1 epic opening) */}
      {sceneId !== 'intro' && (
        <header
          className={`fixed inset-x-0 top-0 z-30 border-b transition-colors ${
            isDarkAtmosphere
              ? 'border-[#48A9FF]/18 bg-[#071525]/92 text-[#EAF5FF]'
              : 'border-[#DCE4EE] bg-[#F4F7FB]/95 text-[#0F172A]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 sm:gap-2 sm:px-3 sm:py-2.5 md:px-5 xl:gap-3">
            <button
              type="button"
              onClick={() => navigateScene('intro')}
              className="font-display cursor-pointer whitespace-nowrap shrink-0 text-[12.5px] font-bold tracking-[0.06em] text-[#EAF5FF] transition-colors hover:text-[#00CFE8] 2xl:text-sm"
              aria-label="SMART FLOOD GUARD"
            >
              <span className="xl:hidden">SFG</span>
              <span className="hidden xl:inline">SMART FLOOD GUARD</span>
            </button>

            <nav
              aria-label="Scènes de la présentation"
              className="hidden items-center gap-1.5 xl:flex 2xl:gap-2.5"
            >
              {SCENES.map((sc) => {
                const active = sc.id === sceneId;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => navigateScene(sc.id)}
                    className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 pb-1 text-[10px] font-medium transition-colors 2xl:text-[11px] ${
                      active
                        ? 'border-[#00CFE8] text-[#EAF5FF]'
                        : 'border-transparent text-[#9EC0DC] hover:text-[#EAF5FF]'
                    }`}
                  >
                    {sc.number}. {sc.shortLabel}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1 shrink-0 sm:gap-1.5 2xl:gap-2">
              <VoiceControlButton
                enabled={voiceEnabled}
                volume={voiceVolume}
                subtitlesOn={subtitlesOn}
                paused={animationsPaused}
                darkAtmosphere={isDarkAtmosphere}
                snapshot={narratorSnap}
                onToggleEnabled={() => setVoiceEnabled((v) => !v)}
                onChangeVolume={setVoiceVolume}
                onToggleSubtitles={() => setSubtitlesOn((s) => !s)}
                onTogglePause={() => setAnimationsPaused((p) => !p)}
                onStop={handleStopNarration}
                onReplay={handleReplayNarration}
                onChangePreset={handleChangeVoicePreset}
                onChangeRate={handleChangeVoiceRate}
                onChangeLocalVoice={handleChangeLocalVoice}
                onTestVoice={handleTestVoice}
              />

              <button
                type="button"
                onClick={() => setAnimationsPaused((p) => !p)}
                aria-label={
                  animationsPaused
                    ? 'Reprendre les animations et la voix off'
                    : 'Mettre les animations et la voix off en pause'
                }
                title={animationsPaused ? 'Reprendre' : 'Pause animations & voix off'}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                  isDarkAtmosphere
                    ? 'border-[#48A9FF]/22 bg-[#102B46]/55 text-[#EAF5FF] hover:bg-[#102B46]'
                    : 'border-[#CFD9E5] bg-white text-[#334155] hover:bg-[#F1F5F9]'
                }`}
              >
                {animationsPaused ? (
                  <Play className="h-3.5 w-3.5" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={
                  isFullscreen ? 'Quitter le plein écran' : 'Mode plein écran'
                }
                title={isFullscreen ? 'Quitter plein écran' : 'Plein écran'}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                  isDarkAtmosphere
                    ? 'border-[#48A9FF]/22 bg-[#102B46]/55 text-[#EAF5FF] hover:bg-[#102B46]'
                    : 'border-[#CFD9E5] bg-white text-[#334155] hover:bg-[#F1F5F9]'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                aria-label="Partager le lien interactif sur WhatsApp"
                title="Partager avec le jury (WhatsApp)"
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                  isDarkAtmosphere
                    ? 'border-[#22C55E]/45 bg-[#22C55E]/15 text-[#86EFAC] hover:bg-[#22C55E]/25'
                    : 'border-[#22C55E]/45 bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5" />
              </button>

              {!isStandaloneFile && (
                <button
                  type="button"
                  onClick={() => setShowDownloadModal(true)}
                  aria-label="Télécharger la présentation hors ligne"
                  title="Télécharger (.zip ou .html)"
                  className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                    isDarkAtmosphere
                      ? 'border-[#48A9FF]/22 bg-[#102B46]/55 text-[#00CFE8] hover:bg-[#102B46]'
                      : 'border-[#CFD9E5] bg-white text-[#0284C7] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowSheetsModal(true)}
                title="Fiches originales"
                className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors 2xl:gap-1.5 2xl:px-3 2xl:text-xs ${
                  isDarkAtmosphere
                    ? 'border-[#48A9FF]/22 bg-[#102B46]/55 text-[#EAF5FF] hover:bg-[#102B46]'
                    : 'border-[#CFD9E5] bg-white text-[#0F172A] hover:bg-[#F1F5F9]'
                }`}
              >
                <FileText className={`h-3.5 w-3.5 ${isDarkAtmosphere ? 'text-[#00CFE8]' : 'text-[#0284C7]'}`} />
                <span className="hidden 2xl:inline">Fiches originales</span>
                <span className="hidden sm:inline 2xl:hidden">Fiches</span>
              </button>
            </div>
          </div>

          {/* Continuous thin electric-cyan scene progress indicator */}
          <div className={`h-[2px] w-full ${isDarkAtmosphere ? 'bg-[#102B46]/60' : 'bg-transparent'}`}>
            <div
              className="h-full bg-gradient-to-r from-[#48A9FF] to-[#00CFE8] transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </header>
      )}

      {/* ================================================================= */}
      {/* SCÈNE 1 — INTRODUCTION ÉPIQUE                                     */}
      {/* ================================================================= */}
      {sceneId === 'intro' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10 bg-gradient-to-b from-[#071525]/50 via-[#071525]/68 to-[#071525]/86 md:hidden"
          />
          <main className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 text-[#EAF5FF] sm:p-8 md:p-14">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono-num text-[11px] font-medium tracking-wider text-[#9EC0DC] sm:text-xs">
              {PROJECT_IDENTITY.discipline} · {PROJECT_IDENTITY.school}
            </span>
            <div className="pointer-events-auto flex items-center gap-2">
              <VoiceControlButton
                enabled={voiceEnabled}
                volume={voiceVolume}
                subtitlesOn={subtitlesOn}
                paused={animationsPaused}
                darkAtmosphere={true}
                snapshot={narratorSnap}
                onToggleEnabled={() => setVoiceEnabled((v) => !v)}
                onChangeVolume={setVoiceVolume}
                onToggleSubtitles={() => setSubtitlesOn((s) => !s)}
                onTogglePause={() => setAnimationsPaused((p) => !p)}
                onStop={handleStopNarration}
                onReplay={handleReplayNarration}
                onChangePreset={handleChangeVoicePreset}
                onChangeRate={handleChangeVoiceRate}
                onChangeLocalVoice={handleChangeLocalVoice}
                onTestVoice={handleTestVoice}
              />
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Quitter le plein écran' : 'Mode plein écran'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#48A9FF]/24 bg-[#102B46]/55 text-[#EAF5FF] transition-colors hover:bg-[#102B46]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="pointer-events-auto max-w-2xl">
            <div
              className={`sfg-reveal-item flex items-center gap-3 ${
                introRevealed ? 'is-visible' : ''
              }`}
              style={{ transitionDelay: '80ms' }}
            >
              <span aria-hidden="true" className="h-px w-8 bg-[#00CFE8]" />
              <p className="font-mono-num text-xs font-medium uppercase tracking-[0.18em] text-[#48A9FF]">
                {PROJECT_IDENTITY.classLabel} · {PROJECT_IDENTITY.classCode}
              </p>
            </div>
            <h1
              className={`sfg-reveal-item font-display mt-3 text-[clamp(2.5rem,5.6vw,4.75rem)] font-bold leading-[1.01] tracking-[-0.03em] text-[#EAF5FF] [text-wrap:balance] ${
                introRevealed ? 'is-visible' : ''
              }`}
              style={{ transitionDelay: '180ms' }}
            >
              {PROJECT_IDENTITY.title}
            </h1>
            <p
              className={`sfg-reveal-item mt-4 max-w-lg text-base leading-relaxed text-[#CFE3F5] sm:text-lg ${
                introRevealed ? 'is-visible' : ''
              }`}
              style={{ transitionDelay: '300ms' }}
            >
              {PROJECT_IDENTITY.subtitle}.
            </p>

            <div
              className={`sfg-reveal-item mt-7 inline-flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-[#48A9FF]/20 pt-3.5 text-sm text-[#9EC0DC] ${
                introRevealed ? 'is-visible' : ''
              }`}
              style={{ transitionDelay: '400ms' }}
            >
              <strong className="font-semibold text-[#EAF5FF]">
                {PROJECT_IDENTITY.studentName}
              </strong>
              <span aria-hidden="true" className="text-[#00CFE8]/60">—</span>
              <span>{PROJECT_IDENTITY.classCode}</span>
              <span aria-hidden="true" className="text-[#00CFE8]/60">—</span>
              <span>{PROJECT_IDENTITY.school}</span>
            </div>

            <div
              className={`sfg-reveal-item mt-8 flex flex-wrap items-center gap-4 ${
                introRevealed ? 'is-visible' : ''
              }`}
              style={{ transitionDelay: '500ms' }}
            >
              <button
                type="button"
                onClick={() => navigateScene('problematique')}
                className="inline-flex cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-xl bg-[#00CFE8] px-6 py-3.5 text-sm font-semibold text-[#071525] shadow-[0_14px_34px_rgba(0,207,232,0.3)] transition-all hover:bg-[#48A9FF] hover:shadow-[0_16px_38px_rgba(72,169,255,0.34)]"
              >
                Cliquez ici pour découvrir le projet
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => navigateScene('showcase')}
                className="cursor-pointer whitespace-nowrap rounded-xl border border-[#48A9FF]/30 bg-[#102B46]/55 px-4 py-3 text-sm font-medium text-[#EAF5FF] transition-colors hover:border-[#00CFE8]/60 hover:bg-[#102B46]"
              >
                Accès direct au modèle 3D
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#48A9FF]/14 pt-3 text-xs text-[#9EC0DC]">
            <span>Utilisez les flèches du clavier pour parcourir les 11 scènes</span>
            <div className="pointer-events-auto flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#86EFAC] underline-offset-4 hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Partager (WhatsApp)
              </button>
              {!isStandaloneFile && (
                <button
                  type="button"
                  onClick={() => setShowDownloadModal(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#00CFE8] underline-offset-4 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  Télécharger (.zip / .html)
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSheetsModal(true)}
                className="cursor-pointer font-medium text-[#CFE3F5] underline-offset-4 hover:text-[#48A9FF] hover:underline"
              >
                Consulter nos deux fiches originales
              </button>
            </div>
          </div>
        </main>
        </>
      )}

      {/* ================================================================= */}
      {/* SCÈNES 2 & 3 : ÉVENTAIL MÉCANIQUE 180° ROTATIF                    */}
      {/* ================================================================= */}
      {(sceneId === 'problematique' || sceneId === 'solution') && (
        <main className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center px-4 pt-16 pb-[72px] lg:justify-start">
          <RadialFanStage
            variant={sceneId}
            closing={fanClosing}
            onNavigateScene={navigateScene}
            onOpenSheets={() => setShowSheetsModal(true)}
          />
        </main>
      )}

      {/* ================================================================= */}
      {/* SCÈNES 4 & 9 : ALERTES & SIMULATION                               */}
      {/* ================================================================= */}
      {(sceneId === 'alerts' || sceneId === 'simulation') && (
        <main className="pointer-events-none fixed inset-0 z-20 flex items-end px-4 pt-20 pb-20 md:items-center md:px-10 md:pb-24">
          <ChapterPanel
            sceneId={sceneId}
            waterLevel={waterLevel}
            alertDemoLevel={alertDemoLevel}
            autoRising={autoRising}
            buzzerMuted={buzzerMuted}
            onChangeAlertDemo={setAlertDemoLevel}
            onChangeWaterLevel={(lvl) => {
              setAutoRising(false);
              setWaterLevel(lvl);
            }}
            onToggleAutoRise={() => {
              if (!autoRising && waterLevel >= 98) setWaterLevel(0);
              setAutoRising((r) => !r);
            }}
            onResetSimulation={() => {
              setAutoRising(false);
              setWaterLevel(0);
            }}
            onToggleMute={() => {
              buzzerAudio.unlock();
              setBuzzerMuted((m) => !m);
            }}
            onNavigateScene={navigateScene}
            onOpenSheets={() => setShowSheetsModal(true)}
          />
        </main>
      )}

      {/* ================================================================= */}
      {/* SCÈNE 8 : CÂBLAGE ÉLECTRONIQUE ARDUINO UNO R3                     */}
      {/* ================================================================= */}
      {sceneId === 'wiring' && (
        <ArduinoWiringStage
          activeConditionIdx={arduinoConditionIdx}
          onSelectCondition={setArduinoConditionIdx}
          onNavigateScene={navigateScene}
          animationsPaused={animationsPaused}
          showTable={wiringTableOpen}
          onToggleTable={() => setWiringTableOpen((t) => !t)}
        />
      )}

      {/* ================================================================= */}
      {/* SCÈNE 9 : CIRCUIT ET PROGRAMMATION ARDUINO                        */}
      {/* ================================================================= */}
      {sceneId === 'arduino' && (
        <main className="pointer-events-none fixed inset-0 z-20 flex items-end px-4 pt-20 pb-20 transition-all duration-500 ease-out md:items-center md:px-10 md:pb-24">
          <ArduinoLabPanel
            activeConditionIdx={arduinoConditionIdx}
            onSelectCondition={setArduinoConditionIdx}
            onOpenOriginalPhotos={() => setShowSheetsModal(true)}
          />
        </main>
      )}

      {/* ================================================================= */}
      {/* SCÈNES 5, 6 & 7 : CHORÉGRAPHIE, EXPLORATION, VUE ÉCLATÉE          */}
      {/* ================================================================= */}
      {showInteractiveDock && (
        <div className="pointer-events-none fixed inset-x-0 top-[70px] z-20 flex items-start justify-between gap-4 px-5 md:px-8">
          <div className="flex max-w-md flex-col gap-2.5">
            <div
              className={`rounded-xl border px-4 py-2.5 ${
                isDarkAtmosphere
                  ? 'sfg-panel-dark border-[#48A9FF]/24 text-[#EAF5FF]'
                  : 'border-[#DCE4EE] bg-white/94 text-[#0F172A] shadow-sm'
              }`}
            >
              <p
                className={`font-mono-num text-[11px] font-medium ${
                  isDarkAtmosphere ? 'text-[#00CFE8]' : 'text-[#0284C7]'
                }`}
              >
                {sceneId === 'showcase'
                  ? 'Scène 05 · Modèle 3D interactif'
                  : sceneId === 'explore'
                  ? 'Scène 06 · Exploration interactive 3D'
                  : 'Scène 07 · Vue éclatée · 10 repères (21 pièces)'}
              </p>
              <p
                className={`text-xs ${
                  isDarkAtmosphere ? 'text-[#CFE3F5]' : 'text-[#475569]'
                }`}
              >
                {sceneId === 'showcase'
                  ? manualMode
                    ? 'Mode manuel actif : faites glisser ou choisissez une vue.'
                    : showcaseShotLabel
                  : sceneId === 'explore'
                  ? 'Cliquez directement sur une pièce du modèle 3D.'
                  : 'Cliquez sur un numéro ou déplacez le curseur d’éclatement.'}
              </p>
            </div>

            {(sceneId === 'showcase' || sceneId === 'explore') && (
              <div
                className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                  isDarkAtmosphere
                    ? 'sfg-panel-dark border-[#00CFE8]/32 text-[#EAF5FF]'
                    : 'border-[#BAE6FD] bg-white/95 text-[#0F172A] shadow-[0_8px_24px_rgba(2,132,199,0.10)]'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    isDarkAtmosphere
                      ? 'bg-[#00CFE8]/18 text-[#00CFE8]'
                      : 'bg-[#E0F2FE] text-[#0284C7]'
                  }`}
                >
                  <MousePointerClick className="h-3 w-3" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium leading-snug">
                    <span
                      className={`font-semibold ${
                        isDarkAtmosphere ? 'text-[#00CFE8]' : 'text-[#0284C7]'
                      }`}
                    >
                      INTERACTION :
                    </span>{' '}
                    Cliquez sur un composant pour découvrir son fonctionnement et son rôle
                    dans le système.
                  </p>
                  {controlsCollapsed && (
                    <button
                      type="button"
                      onClick={() => setControlsCollapsed(false)}
                      className={`mt-1 cursor-pointer text-[11px] font-semibold underline-offset-2 hover:underline ${
                        isDarkAtmosphere ? 'text-[#48A9FF]' : 'text-[#0284C7]'
                      }`}
                    >
                      Afficher la liste des 10 composants
                    </button>
                  )}
                </div>
              </div>
            )}

            {hoveredPart && hoveredPart !== selectedPart && (
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#00CFE8]/55 bg-[#071525]/94 px-3 py-1 text-[11px] font-medium text-[#EAF5FF] shadow-md">
                <span className="font-mono-num text-[#00CFE8]">
                  {String(NOMENCLATURE_BY_ID[hoveredPart].number).padStart(2, '0')}
                </span>
                <span>{NOMENCLATURE_BY_ID[hoveredPart].name}</span>
                <span className="text-[#9EC0DC]">· cliquer pour écouter</span>
              </div>
            )}
          </div>

          {selectedPart && (
            <PartDetailCard
              item={NOMENCLATURE_BY_ID[selectedPart]}
              darkAtmosphere={isDarkAtmosphere}
              voiceSpeaking={
                narratorSnap.speaking && narratorSnap.activePartId === selectedPart
              }
              voiceLoading={
                narratorSnap.loading && narratorSnap.activePartId === selectedPart
              }
              onReplayVoice={() => {
                setVoiceEnabled(true);
                setAnimationsPaused(false);
                voiceNarrator.setEnabled(true);
                voiceNarrator.setPaused(false);
                voiceNarrator.speakComponent(selectedPart);
              }}
              onStopVoice={handleStopNarration}
              onReset={() => handleSelectPart(null)}
              onSelectByOffset={handleSelectByOffset}
            />
          )}
        </div>
      )}

      {/* Collapsible unified bottom dock for Scenes 5, 6 & 7 (positioned cleanly above Jury bar) */}
      {showInteractiveDock && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[66px] z-30 flex flex-col items-center px-4">
          <button
            type="button"
            onClick={() => setControlsCollapsed((c) => !c)}
            className={`pointer-events-auto mb-1 inline-flex cursor-pointer items-center gap-1.5 rounded-t-lg border border-b-0 px-3.5 py-1 text-[11px] font-medium transition-colors ${
              isDarkAtmosphere
                ? 'border-[#48A9FF]/24 bg-[#071525]/94 text-[#CFE3F5] hover:text-[#EAF5FF]'
                : 'border-[#DCE4EE] bg-white/95 text-[#475569] shadow-sm hover:text-[#0F172A]'
            }`}
          >
            {controlsCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Afficher les contrôles
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Masquer les contrôles
              </>
            )}
          </button>

          {!controlsCollapsed && (
            <div
              className={`pointer-events-auto w-full max-w-[1180px] rounded-2xl border px-4 py-3 ${
                isDarkAtmosphere
                  ? 'sfg-panel-dark border-[#48A9FF]/24 text-[#EAF5FF]'
                  : 'border-[#DCE4EE] bg-white/95 text-[#0F172A] shadow-[0_14px_40px_rgba(15,23,42,0.10)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Camera angles */}
                <div
                  className={`flex flex-wrap items-center gap-1 rounded-lg p-1 ${
                    isDarkAtmosphere
                      ? 'border border-[#48A9FF]/16 bg-[#071525]/80'
                      : 'bg-[#F1F5F9]'
                  }`}
                >
                  {SHOWCASE_SHOTS.map((cam) => {
                    const active = !selectedPart && cameraPreset === cam.id;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => requestCameraPreset(cam.id)}
                        className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                          active
                            ? isDarkAtmosphere
                              ? 'bg-[#00CFE8] font-semibold text-[#071525]'
                              : 'bg-white text-[#0F172A] shadow-sm'
                            : isDarkAtmosphere
                            ? 'text-[#9EC0DC] hover:text-[#EAF5FF]'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        {cam.label}
                      </button>
                    );
                  })}
                </div>

                {/* Explode slider */}
                <div className="flex min-w-[170px] max-w-[260px] flex-1 items-center gap-2">
                  <Layers
                    className={`h-4 w-4 shrink-0 ${
                      isDarkAtmosphere ? 'text-[#00CFE8]' : 'text-[#0284C7]'
                    }`}
                  />
                  <input
                    aria-label="Progression de la vue éclatée"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(explodeTarget * 100)}
                    onChange={(e) => {
                      const val = Number(e.target.value) / 100;
                      setExplodeTarget(val);
                    }}
                    className={`${isDarkAtmosphere ? 'studio-slider-dark' : 'studio-slider'} flex-1`}
                  />
                  <span
                    className={`font-mono-num w-9 text-right text-xs font-medium ${
                      isDarkAtmosphere ? 'text-[#EAF5FF]' : 'text-[#334155]'
                    }`}
                  >
                    {Math.round(explodeTarget * 100)}%
                  </span>
                </div>

                {/* Scene-specific primary action */}
                <div className="flex flex-wrap items-center gap-2">
                  {sceneId === 'showcase' && (
                    <button
                      type="button"
                      onClick={() => {
                        setManualMode((m) => !m);
                        if (manualMode) setCameraPreset(null);
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        manualMode
                          ? 'border-[#00CFE8] bg-[#00CFE8]/20 text-[#00CFE8]'
                          : 'border-[#48A9FF]/28 bg-[#102B46]/60 text-[#EAF5FF] hover:border-[#00CFE8]/50 hover:bg-[#102B46]'
                      }`}
                    >
                      <Hand className="h-3.5 w-3.5" />
                      {manualMode ? 'Reprendre chorégraphie' : 'Mode manuel'}
                    </button>
                  )}

                  {sceneId === 'explore' && (
                    <button
                      type="button"
                      onClick={toggleGuidedTour}
                      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        guidedTourActive
                          ? 'bg-[#00CFE8] text-[#071525]'
                          : 'border border-[#48A9FF]/28 bg-[#102B46]/70 text-[#EAF5FF] hover:bg-[#102B46]'
                      }`}
                    >
                      {guidedTourActive ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          Arrêter le guide
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          Visite guidée
                        </>
                      )}
                    </button>
                  )}

                  {explodeTarget > 0.05 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setExplodeTarget(0);
                        requestCameraPreset('perspective');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isDarkAtmosphere
                          ? 'bg-[#00CFE8] text-[#071525] hover:bg-[#48A9FF]'
                          : 'bg-[#0F172A] font-medium text-white hover:bg-[#1E293B]'
                      }`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reconstruire le dispositif
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setExplodeTarget(1);
                        requestCameraPreset('exploded');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isDarkAtmosphere
                          ? 'bg-[#00CFE8] text-[#071525] hover:bg-[#48A9FF]'
                          : 'bg-[#0284C7] font-medium text-white hover:bg-[#0369A1]'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Vue éclatée
                    </button>
                  )}
                </div>
              </div>

              {/* Exact 10-part nomenclature index strip */}
              <div
                className={`mt-2.5 flex flex-wrap items-center justify-center gap-1.5 border-t pt-2.5 ${
                  isDarkAtmosphere ? 'border-[#48A9FF]/16' : 'border-[#E6EDF5]'
                }`}
              >
                {NOMENCLATURE.map((item) => {
                  const active = selectedPart === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPart(active ? null : item.id)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? isDarkAtmosphere
                            ? 'border-[#00CFE8] bg-[#00CFE8]/20 text-[#EAF5FF]'
                            : 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                          : isDarkAtmosphere
                          ? 'border-[#48A9FF]/18 bg-[#102B46]/55 text-[#CFE3F5] hover:border-[#48A9FF]/45 hover:text-[#EAF5FF]'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A]'
                      }`}
                    >
                      <span
                        className={`font-mono-num font-semibold ${
                          isDarkAtmosphere ? 'text-[#00CFE8]' : 'text-[#0284C7]'
                        }`}
                      >
                        {item.number}
                      </span>
                      <span>{item.name}</span>
                      <span
                        className={`font-mono-num ${
                          isDarkAtmosphere ? 'text-[#9EC0DC]' : 'text-[#64748B]'
                        }`}
                      >
                        ×{item.quantity}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SCÈNE 10 — CONCLUSION CINÉMATIQUE                                 */}
      {/* ================================================================= */}
      {sceneId === 'conclusion' && !showComparisonFan && (
        <main className="pointer-events-none fixed inset-x-0 bottom-[68px] z-20 flex flex-col items-center px-4 text-center md:bottom-[72px] md:px-6">
          <div className="pointer-events-auto sfg-panel-dark max-w-2xl rounded-2xl border border-[#48A9FF]/30 px-6 py-4 text-[#EAF5FF] md:px-8 md:py-5">
            <p className="font-mono-num text-xs font-medium text-[#00CFE8]">
              Scène 11 · Conclusion
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#EAF5FF] md:text-3xl [text-wrap:balance]">
              {PROJECT_IDENTITY.slogan}
            </h2>
            <p className="mt-3 text-sm font-semibold text-[#48A9FF]">
              {PROJECT_IDENTITY.title}
            </p>
            <p className="mt-1 text-xs text-[#CFE3F5]">
              {PROJECT_IDENTITY.studentName} — {PROJECT_IDENTITY.classCode} —{' '}
              {PROJECT_IDENTITY.school}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => navigateScene('intro')}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00CFE8] px-4 py-2 text-xs font-semibold text-[#071525] transition-colors hover:bg-[#48A9FF]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Revoir depuis l’introduction
              </button>
              <button
                type="button"
                onClick={() => setShowComparisonFan(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#48A9FF]/40 bg-[#102B46]/80 px-4 py-2 text-xs font-medium text-[#EAF5FF] transition-colors hover:bg-[#102B46]"
              >
                Rappel Problématique → Solution
              </button>
              <button
                type="button"
                onClick={() => navigateScene('exploded')}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#48A9FF]/22 bg-[#102B46]/55 px-4 py-2 text-xs font-medium text-[#EAF5FF] transition-colors hover:bg-[#102B46]"
              >
                Ouvrir la vue éclatée
              </button>
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#22C55E]/50 bg-[#22C55E]/18 px-4 py-2 text-xs font-semibold text-[#86EFAC] transition-colors hover:bg-[#22C55E]/28"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Partager sur WhatsApp
              </button>
              {!isStandaloneFile && (
                <button
                  type="button"
                  onClick={() => setShowDownloadModal(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#00CFE8]/40 bg-[#00CFE8]/14 px-4 py-2 text-xs font-medium text-[#00CFE8] transition-colors hover:bg-[#00CFE8]/22"
                >
                  <Download className="h-3.5 w-3.5" />
                  Télécharger (.zip / .html)
                </button>
              )}
            </div>
          </div>
        </main>
      )}

      {/* Callback Comparison Radial Fan Overlay in Scene 10 */}
      {sceneId === 'conclusion' && showComparisonFan && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-[#071525]/84 px-4 pt-16 pb-[76px]">
          <RadialFanStage
            variant="comparison"
            closing={false}
            onCloseOverlay={() => setShowComparisonFan(false)}
          />
        </div>
      )}

      {/* Dedicated Jury Presentation Bar (PRÉCÉDENT · XX / 11 · Auto · SUIVANT) */}
      {sceneId !== 'intro' && (
        <nav
          aria-label="Navigation du jury"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-center justify-center px-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]"
        >
          <div
            className={`pointer-events-auto flex items-center gap-2 rounded-full border px-2.5 py-1.5 sm:gap-3 sm:px-3 ${
              isDarkAtmosphere
                ? 'sfg-panel-dark border-[#48A9FF]/24 text-[#EAF5FF]'
                : 'border-[#DCE4EE] bg-white/96 text-[#0F172A] shadow-[0_10px_28px_rgba(15,23,42,0.16)]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                const prev = getPrevScene(sceneId);
                if (prev) navigateScene(prev);
              }}
              aria-label="Scène précédente"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                isDarkAtmosphere
                  ? 'text-[#CFE3F5] hover:bg-[#102B46] hover:text-[#EAF5FF]'
                  : 'text-[#334155] hover:bg-[#F1F5F9]'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PRÉCÉDENT</span>
            </button>

            <div className="flex flex-col items-center gap-1 px-1">
              <span
                className={`font-mono-num whitespace-nowrap text-[11px] font-semibold tracking-wide ${
                  isDarkAtmosphere ? 'text-[#00CFE8]' : 'text-[#0284C7]'
                }`}
              >
                SCÈNE {String(currentIndex + 1).padStart(2, '0')} / {SCENES.length}
              </span>
              <div
                className={`h-1 w-20 overflow-hidden rounded-full sm:w-32 ${
                  isDarkAtmosphere ? 'bg-[#102B46]' : 'bg-[#E2E8F0]'
                }`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#48A9FF] to-[#00CFE8] transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={!getNextScene(sceneId)}
              onClick={() => setAutoPresentActive((a) => !a)}
              aria-label={
                autoPresentActive
                  ? 'Arrêter la présentation automatique'
                  : 'Lancer la présentation automatique pour le jury'
              }
              title={
                autoPresentActive
                  ? 'Présentation auto active — cliquer pour arrêter'
                  : 'Présentation automatique (facultative)'
              }
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:cursor-default disabled:opacity-35 ${
                autoPresentActive
                  ? 'border-[#00CFE8] bg-[#00CFE8]/20 text-[#00CFE8]'
                  : isDarkAtmosphere
                  ? 'border-[#48A9FF]/22 text-[#CFE3F5] hover:bg-[#102B46] hover:text-[#EAF5FF]'
                  : 'border-[#DCE4EE] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
              }`}
            >
              {autoPresentActive ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3" />
              )}
              <span className="hidden md:inline">
                {autoPresentActive ? 'STOP' : 'AUTO'}
              </span>
            </button>

            <button
              type="button"
              disabled={!getNextScene(sceneId)}
              onClick={() => {
                const next = getNextScene(sceneId);
                if (next) navigateScene(next);
              }}
              aria-label="Scène suivante"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-default disabled:opacity-40 sm:px-3.5 ${
                isDarkAtmosphere
                  ? 'bg-[#00CFE8] text-[#071525] hover:bg-[#48A9FF]'
                  : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
              }`}
            >
              <span className="hidden sm:inline">SUIVANT</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </nav>
      )}

      <div
        className={
          (showInteractiveDock && !controlsCollapsed) ||
          sceneId === 'problematique' ||
          sceneId === 'solution' ||
          sceneId === 'alerts' ||
          sceneId === 'simulation' ||
          sceneId === 'arduino' ||
          (sceneId === 'wiring' && wiringTableOpen)
            ? 'hidden md:block'
            : sceneId === 'wiring'
            ? 'hidden lg:block'
            : ''
        }
      >
        <SubtitleOverlay
          visible={
            subtitlesOn &&
            !(sceneId === 'wiring' && wiringTableOpen) &&
            !showSheetsModal &&
            !showDownloadModal &&
            !showShareModal &&
            Boolean(narratorSnap.phraseText)
          }
          darkAtmosphere={isDarkAtmosphere}
          blocked={
            narratorSnap.blocked &&
            voiceEnabled &&
            !showSheetsModal &&
            !showDownloadModal &&
            !showShareModal
          }
          text={narratorSnap.phraseText}
          position={subtitlePosition}
          onUnlockClick={handleReplayNarration}
        />
      </div>

      <WorksheetsModal
        open={showSheetsModal}
        onClose={() => setShowSheetsModal(false)}
      />

      <DownloadModal
        open={showDownloadModal}
        onClose={() => setShowDownloadModal(false)}
      />

      <ShareModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
      />

      <InAppBrowserNotice />

      {/* Sculptural light-blue diagonal ribbon sweep matching the reference video */}
      {(sceneId === 'intro' || sceneId === 'conclusion') && (
        <VideoRibbonSweep key={`ribbon-${sceneId}`} mode={sceneId} />
      )}

      {/* Tailored cinematic transition layer (iris / ribbon / dive / fade) */}
      <SceneTransitionLayer
        active={transitionActive}
        kind={transitionKind}
        targetScene={transitionTarget}
      />
    </div>
  );
}
