import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import {
  AlertLevel,
  CameraPresetId,
  NOMENCLATURE,
  NOMENCLATURE_BY_ID,
  PartId,
  SceneId,
} from '../data/projectData';
import { buildSmartFloodGuardModel } from '../three/smartFloodGuardModel';
import { createCinematicRibbon } from '../three/cinematicRibbon';
import { createSceneBackdrops } from '../three/sceneBackdrops';
import {
  createContactShadowTexture,
  createSkyscraperFacadeTexture,
  createSoftGlowSpriteTexture,
  createStudioFloorTexture,
} from '../three/proceduralTextures';
import { evaluateWaterState, waterLevelToWorldY } from '../utils/floodLogic';
import { AppEdition } from '../utils/editionLogic';

export interface FloodGuardSceneProps {
  sceneId: SceneId;
  edition?: AppEdition;
  cameraPreset: CameraPresetId | null;
  cameraRequestKey: number;
  selectedPart: PartId | null;
  explodeTarget: number; // 0..1
  waterLevel: number; // 0..100
  alertDemoLevel: AlertLevel;
  arduinoConditionIdx?: number; // 0, 1, 2
  animationsPaused: boolean;
  manualMode: boolean;
  showMarkers: boolean;
  onSelectPart: (partId: PartId | null) => void;
  onShowcaseShotChange?: (shotLabel: string) => void;
  onHoverPart?: (partId: PartId | null) => void;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  perspective: { pos: [5.4, 1.65, 9.2], target: [0, 0.2, 0] },
  front: { pos: [0.0, 0.65, 10.6], target: [0, 0.2, 0] },
  profileLeft: { pos: [-10.4, 0.75, 0.2], target: [0, 0.2, 0] },
  profileRight: { pos: [10.4, 0.75, 0.2], target: [0, 0.2, 0] },
  rear: { pos: [-1.8, 1.65, -9.8], target: [0, 0.55, 0] },
  boxCloseUp: { pos: [2.2, 2.15, 4.4], target: [0, 1.95, 0.25] },
  buzzerCloseUp: { pos: [1.85, 2.65, 3.05], target: [0.38, 2.34, 0.36] },
  ledsCloseUp: { pos: [0.45, 1.65, 3.45], target: [0, 1.56, 0.38] },
  sensorsCloseUp: { pos: [2.35, -0.35, 3.65], target: [0, -0.42, 0.16] },
  mainSupportCloseUp: { pos: [4.2, 0.75, -4.4], target: [0, 0.22, -0.42] },
  exploded: { pos: [8.8, 1.75, 11.4], target: [0, -0.1, 0] },
};

const _scratchVec = new THREE.Vector3();
const _pointer = new THREE.Vector2();
// Official exhibition palette (#071525 / #102B46 / #00CFE8 / #48A9FF / #EAF5FF)
const _stormBg = new THREE.Color(0x061221); // Deep midnight storm navy
const _floodBg = new THREE.Color(0x091d33); // Deep ocean exhibition blue
const _studioBg = new THREE.Color(0x091c31); // Keynote midnight ocean studio (Scene 5)
const _techBg = new THREE.Color(0x071525); // Midnight navy electronics
const _explodedBg = new THREE.Color(0x08192b); // Deep ocean engineering blueprint
const _labBg = new THREE.Color(0x071525); // Midnight navy Arduino
const _simBg = new THREE.Color(0x052831); // Deep petrol teal simulation
const _conclusionBg = new THREE.Color(0x071525); // Midnight navy finale
const _alertDarkBg = new THREE.Color(0x071525);
const _waterStorm = new THREE.Color(0x041220);
const _waterStudio = new THREE.Color(0x008eb0);
const _tintGreen = new THREE.Color(0x082a20);
const _tintOrange = new THREE.Color(0x2e1709);
const _tintRed = new THREE.Color(0x310b11);
const _targetBgScratch = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getExplodeOffsetForPart(partId: PartId, ex: number): [number, number, number] {
  if (ex <= 0.02) return [0, 0, 0];
  switch (partId) {
    case 'buzzer':
      return [0.58 * ex, 0.28 * ex, 1.45 * ex];
    case 'leds':
      return [0, -0.02 * ex, 1.45 * ex];
    case 'controlBox':
      return [0, 0.14 * ex, 0];
    case 'column':
      return [0, -0.35 * ex, 0];
    case 'sensorSupports':
      return [0, -0.35 * ex, 0.88 * ex];
    case 'oRings':
      return [0, -0.35 * ex, 1.5 * ex];
    case 'waterSensors':
      return [0, -0.35 * ex, 2.15 * ex];
    case 'columnSupport':
      return [0, 0.14 * ex, -0.95 * ex];
    case 'screws':
      return [0, 0.14 * ex, -1.65 * ex];
    case 'mainSupport':
      return [0, -0.05 * ex, -2.25 * ex];
  }
}

export const FloodGuardScene: React.FC<FloodGuardSceneProps> = ({
  sceneId,
  edition = 'enhanced',
  cameraPreset,
  cameraRequestKey,
  selectedPart,
  explodeTarget,
  waterLevel,
  alertDemoLevel,
  arduinoConditionIdx = 0,
  animationsPaused,
  manualMode,
  showMarkers,
  onSelectPart,
  onShowcaseShotChange,
  onHoverPart,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const markerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const transitionVeilRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const propsRef = useRef({
    sceneId,
    edition,
    selectedPart,
    explodeTarget,
    waterLevel,
    alertDemoLevel,
    arduinoConditionIdx,
    animationsPaused,
    manualMode,
    showMarkers,
    onSelectPart,
    onShowcaseShotChange,
    onHoverPart,
  });
  propsRef.current = {
    sceneId,
    edition,
    selectedPart,
    explodeTarget,
    waterLevel,
    alertDemoLevel,
    arduinoConditionIdx,
    animationsPaused,
    manualMode,
    showMarkers,
    onSelectPart,
    onShowcaseShotChange,
    onHoverPart,
  };

  // GSAP-animated proxy values shared cleanly with the Three.js render loop
  const animStateRef = useRef({
    camPos: new THREE.Vector3(2.2, 0.45, 11.2),
    camTarget: new THREE.Vector3(-1.25, 0.35, 0),
    studioMix: 0, // 0 = dark storm intro, 0.5 = flood street, 1 = pearl-white luxury studio
    explodeProgress: 0,
    waterDisplay: 42,
    flashOpacity: 0,
    columnOpen: 0,
    archOpen: 0,
    fovTarget: 40,
  });

  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const activeCameraTweenRef = useRef<gsap.core.Tween | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const prevSceneRef = useRef<SceneId | null>(null);

  const killChoreography = () => {
    activeTimelineRef.current?.kill();
    activeTimelineRef.current = null;
    activeCameraTweenRef.current?.kill();
    activeCameraTweenRef.current = null;
  };

  const tweenCameraTo = (
    pos: [number, number, number],
    target: [number, number, number],
    duration = 1.45,
    ease = 'power3.inOut'
  ) => {
    activeCameraTweenRef.current?.kill();
    const state = animStateRef.current;
    gsap.killTweensOf(state.camPos);
    gsap.killTweensOf(state.camTarget);
    const tl = gsap.timeline();
    tl.to(state.camPos, {
      x: pos[0],
      y: pos[1],
      z: pos[2],
      duration,
      ease,
    }, 0).to(
      state.camTarget,
      {
        x: target[0],
        y: target[1],
        z: target[2],
        duration,
        ease,
      },
      0
    );
    activeTimelineRef.current = tl;
  };

  // Smooth GSAP explode/reconstruct tween
  useEffect(() => {
    gsap.to(animStateRef.current, {
      explodeProgress: explodeTarget,
      duration: 1.15,
      ease: 'power3.inOut',
      overwrite: 'auto',
    });
  }, [explodeTarget]);

  // Trigger manual camera preset flights (when user presses Face / Profil / Arrière / Perspective)
  useEffect(() => {
    if (!cameraPreset || selectedPart) return;
    const preset = CAMERA_PRESETS[cameraPreset];
    killChoreography();
    tweenCameraTo(preset.pos, preset.target, 1.25);
  }, [cameraPreset, cameraRequestKey, selectedPart]);

  // Trigger GSAP zoom toward selected component (respects exploded offsets!)
  useEffect(() => {
    if (!selectedPart) return;
    killChoreography();
    const item = NOMENCLATURE_BY_ID[selectedPart];
    const [ox, oy, oz] = getExplodeOffsetForPart(selectedPart, propsRef.current.explodeTarget);
    tweenCameraTo(
      [item.cameraOffset[0] + ox, item.cameraOffset[1] + oy, item.cameraOffset[2] + oz],
      [item.cameraTarget[0] + ox, item.cameraTarget[1] + oy, item.cameraTarget[2] + oz],
      1.25,
      'power3.inOut'
    );
  }, [selectedPart]);

  // Main 9-scene GSAP continuous narrative choreography
  useEffect(() => {
    const prev = prevSceneRef.current;
    prevSceneRef.current = sceneId;
    const st = animStateRef.current;
    killChoreography();

    const tl = gsap.timeline({ paused: propsRef.current.animationsPaused });
    activeTimelineRef.current = tl;

    if (sceneId === 'intro') {
      // Scene 1: Almost-black storm surface skim revealing the device silhouette
      gsap.to(st, { studioMix: 0, columnOpen: 0, archOpen: 0, fovTarget: 41, duration: 1.4, ease: 'power2.inOut' });
      st.waterDisplay = 38;
      if (prev === null) {
        st.camPos.set(2.2, 0.45, 11.2);
        st.camTarget.set(-1.25, 0.35, 0);
      }
      tl.to(
        st.camPos,
        { x: 3.6, y: 0.92, z: 10.6, duration: 5.5, ease: 'power2.inOut' },
        0
      )
        .to(st.camTarget, { x: -1.45, y: 0.25, z: 0, duration: 5.5, ease: 'power2.inOut' }, 0)
        .to(st, { waterDisplay: 46, fovTarget: 39, duration: 5.5, ease: 'sine.inOut' }, 0);
    } else if (sceneId === 'problematique') {
      // Scene 2: Dramatic crane sweep + rising/pivoting urban skyscrapers beside the industrial fan
      gsap.to(st, { studioMix: 0.2, archOpen: 0, duration: 1.3, ease: 'power2.inOut' });
      st.columnOpen = 0;
      tl.to(st, { columnOpen: 1, duration: 1.9, ease: 'power3.out' }, 0.08)
        .to(st, { fovTarget: 42.5, duration: 0.85, ease: 'power2.out' }, 0)
        .to(st, { fovTarget: 39.5, duration: 1.35, ease: 'power2.inOut' }, 0.85)
        .to(
          st.camPos,
          { x: 6.2, y: 2.15, z: 11.2, duration: 1.95, ease: 'power3.out' },
          0
        )
        .to(st.camTarget, { x: -3.05, y: 0.12, z: 0, duration: 1.95, ease: 'power3.out' }, 0)
        .to(st, { waterDisplay: 54, duration: 4.5, ease: 'sine.inOut' }, 0)
        .to(
          st.camPos,
          { x: 5.4, y: 1.12, z: 10.6, duration: 4.2, ease: 'sine.inOut' },
          2.0
        );
    } else if (sceneId === 'solution') {
      // Scene 3: Submerged water dive -> unfolding architectural fins & cyan amphitheater reveal!
      const transition = gsap.timeline();
      st.archOpen = 0;
      if (prev === 'intro' || prev === 'problematique') {
        transition
          .to(st, { columnOpen: 0, duration: 0.65, ease: 'power2.in' }, 0)
          .to(st.camPos, { x: 2.6, y: -0.75, z: 5.8, duration: 0.68, ease: 'power2.in' }, 0)
          .to(st, { fovTarget: 46, flashOpacity: 0.58, duration: 0.42, ease: 'power2.in' }, 0.28)
          .to(st, { studioMix: 0.65, waterDisplay: 12, duration: 0.22 }, 0.68)
          .to(st, { archOpen: 1, duration: 1.75, ease: 'power3.out' }, 0.72)
          .to(st.camPos, { x: 5.8, y: 1.62, z: 11.1, duration: 1.7, ease: 'power3.out' }, 0.72)
          .to(st.camTarget, { x: -2.95, y: 0.22, z: 0, duration: 1.7, ease: 'power3.out' }, 0.72)
          .to(st, { fovTarget: 39.5, flashOpacity: 0, duration: 0.95, ease: 'power2.out' }, 0.78);
      } else {
        gsap.to(st, { studioMix: 0.65, columnOpen: 0, duration: 1.0, ease: 'power2.inOut' });
        transition
          .to(st, { archOpen: 1, fovTarget: 39.5, duration: 1.5, ease: 'power3.out' }, 0.05)
          .to(st.camPos, { x: 5.8, y: 1.62, z: 11.1, duration: 1.45, ease: 'power3.inOut' }, 0)
          .to(st.camTarget, { x: -2.95, y: 0.22, z: 0, duration: 1.45, ease: 'power3.inOut' }, 0);
      }
      activeTimelineRef.current = transition;
    } else if (sceneId === 'alerts') {
      // Scene 4: Dark dramatic alert framing control box + rising water levels
      gsap.to(st, { studioMix: 0.62, columnOpen: 0, archOpen: 0, fovTarget: 38.5, duration: 1.05, ease: 'power2.inOut' });
      const targetPos: [number, number, number] =
        propsRef.current.alertDemoLevel === 'danger'
          ? [3.4, 2.25, 6.2]
          : propsRef.current.alertDemoLevel === 'alert'
          ? [4.6, 1.35, 7.6]
          : [5.2, 1.25, 8.8];
      const targetLook: [number, number, number] =
        propsRef.current.alertDemoLevel === 'danger'
          ? [-0.55, 1.45, 0]
          : [-1.15, 0.35, 0];
      tweenCameraTo(targetPos, targetLook, 1.45);
    } else if (sceneId === 'showcase') {
      // Scene 5: Complete 8-shot automated GSAP camera choreography inside open architectural amphitheater
      gsap.to(st, { studioMix: 1, columnOpen: 0, archOpen: 1, fovTarget: 40, duration: 1.15, ease: 'power2.inOut' });
      if (!propsRef.current.manualMode && !propsRef.current.selectedPart) {
        const shots: Array<{ label: string; preset: CameraPresetId; dur: number }> = [
          { label: 'Vue générale en perspective', preset: 'perspective', dur: 2.2 },
          { label: 'Zoom sur le buzzer (repère 1)', preset: 'buzzerCloseUp', dur: 2.3 },
          { label: 'Zoom sur les trois LED (repère 2)', preset: 'ledsCloseUp', dur: 2.2 },
          { label: 'Gros plan sur les capteurs (repère 6)', preset: 'sensorsCloseUp', dur: 2.4 },
          { label: 'Vue de profil gauche', preset: 'profileLeft', dur: 2.5 },
          { label: 'Rotation vers la vue arrière (supports & vis)', preset: 'rear', dur: 2.8 },
          { label: 'Zoom sur le support principal (repère 8)', preset: 'mainSupportCloseUp', dur: 2.4 },
          { label: 'Retour en vue générale', preset: 'perspective', dur: 2.4 },
        ];
        const choreo = gsap.timeline({
          repeat: -1,
          paused: propsRef.current.animationsPaused,
        });
        shots.forEach((shot) => {
          const p = CAMERA_PRESETS[shot.preset];
          choreo.call(() => propsRef.current.onShowcaseShotChange?.(shot.label));
          choreo.to(st.camPos, {
            x: p.pos[0],
            y: p.pos[1],
            z: p.pos[2],
            duration: shot.dur,
            ease: 'power2.inOut',
          });
          choreo.to(
            st.camTarget,
            {
              x: p.target[0],
              y: p.target[1],
              z: p.target[2],
              duration: shot.dur,
              ease: 'power2.inOut',
            },
            '<'
          );
          choreo.to({}, { duration: 1.0 });
        });
        activeTimelineRef.current = choreo;
      }
    } else if (sceneId === 'explore') {
      // Scene 6: Deep night-blue electronics backdrop ready for interactive 3D exploration
      gsap.to(st, { studioMix: 0.58, columnOpen: 0, archOpen: 0, fovTarget: 39.5, duration: 0.95, ease: 'power2.inOut' });
      if (!propsRef.current.selectedPart) {
        tweenCameraTo(CAMERA_PRESETS.perspective.pos, CAMERA_PRESETS.perspective.target, 1.35);
      }
    } else if (sceneId === 'exploded') {
      // Scene 7: Smooth crane pullback revealing precision exploded assembly axis
      gsap.to(st, { studioMix: 0.56, columnOpen: 0, archOpen: 0, fovTarget: 41.5, duration: 0.95, ease: 'power2.inOut' });
      const exTl = gsap.timeline({ paused: propsRef.current.animationsPaused });
      if (prev !== 'exploded') {
        exTl
          .to(st.camPos, { x: 0.2, y: 0.5, z: 10.6, duration: 0.72, ease: 'power2.inOut' }, 0)
          .to(st.camTarget, { x: 0, y: 0.2, z: 0, duration: 0.72, ease: 'power2.inOut' }, 0)
          .to(st.camPos, { x: 8.8, y: 1.75, z: 11.4, duration: 1.85, ease: 'power3.inOut' }, 0.55)
          .to(st.camTarget, { x: 0, y: -0.1, z: 0, duration: 1.85, ease: 'power3.inOut' }, 0.55);
      } else {
        exTl
          .to(st.camPos, { x: 8.8, y: 1.75, z: 11.4, duration: 1.3, ease: 'power3.inOut' }, 0)
          .to(st.camTarget, { x: 0, y: -0.1, z: 0, duration: 1.3, ease: 'power3.inOut' }, 0);
      }
      activeTimelineRef.current = exTl;
    } else if (sceneId === 'wiring') {
      // Scene 8: Smooth cinematic zoom-in toward the electronics zone revealing the Arduino Uno R3 wiring board
      gsap.to(st, { studioMix: 0.6, columnOpen: 0, archOpen: 0, fovTarget: 36, duration: 1.1, ease: 'power2.inOut' });
      tweenCameraTo([1.55, 2.0, 5.2], [0, 1.45, 0], 1.55);
    } else if (sceneId === 'arduino') {
      // Scene 9: Smooth zoom-out recenter from wiring to frame device beside Arduino coding panel (same #071426 backdrop)
      gsap.to(st, { studioMix: 0.6, columnOpen: 0, archOpen: 0, fovTarget: 40, duration: 1.05, ease: 'power2.inOut' });
      tweenCameraTo([4.9, 1.45, 9.6], [-2.05, 0.45, 0], 1.55);
    } else if (sceneId === 'simulation') {
      // Scene 9: Petroleum-blue glass tank simulation framed right beside control panel
      gsap.to(st, { studioMix: 0.58, columnOpen: 0, archOpen: 0, fovTarget: 40, duration: 0.95, ease: 'power2.inOut' });
      tweenCameraTo([5.4, 1.45, 9.8], [-1.35, 0.25, 0], 1.35);
    } else if (sceneId === 'conclusion') {
      // Scene 10: Deep cinematic dolly-out reveal wrapped by 3D wavy light-blue ribbon
      gsap.to(st, { studioMix: 0.42, columnOpen: 0, archOpen: 0, fovTarget: 41, duration: 1.15, ease: 'power2.inOut' });
      const cTl = gsap.timeline({ paused: propsRef.current.animationsPaused });
      cTl
        .to(st.camPos, { x: 5.8, y: 1.9, z: 14.8, duration: 1.3, ease: 'power2.out' }, 0)
        .to(st.camTarget, { x: 0, y: -1.55, z: 0, duration: 1.3, ease: 'power2.out' }, 0)
        .to(st.camPos, { x: 6.4, y: 2.15, z: 15.8, duration: 6.5, ease: 'sine.inOut' }, 1.3)
        .to(st.camTarget, { x: 0, y: -1.65, z: 0, duration: 6.5, ease: 'sine.inOut' }, 1.3);
      activeTimelineRef.current = cTl;
    }

    return () => {
      // Kill cleanly on scene switch (no conflicting tweens)
    };
  }, [sceneId, alertDemoLevel, manualMode]);

  // Pause / resume GSAP timelines cleanly
  useEffect(() => {
    if (animationsPaused) {
      activeTimelineRef.current?.pause();
    } else {
      activeTimelineRef.current?.play();
    }
  }, [animationsPaused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    const isMobileViewport = window.innerWidth <= 768;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.5 : 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = _stormBg.clone();
    scene.fog = new THREE.Fog(0x071525, 18, 42);

    // Mandatory studio environment map for realistic chrome/silver/glass reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      85
    );
    camera.position.copy(animStateRef.current.camPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.minDistance = 1.6;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.copy(animStateRef.current.camTarget);
    controls.update();
    controlsRef.current = controls;

    // When user drags manually, cancel active GSAP camera tween so controls never fight
    const onControlStart = () => {
      killChoreography();
      animStateRef.current.camPos.copy(camera.position);
      animStateRef.current.camTarget.copy(controls.target);
    };
    controls.addEventListener('start', onControlStart);

    // Balanced 3-point lighting rig (morphs between storm cool-rim and pearl studio)
    const hemiLight = new THREE.HemisphereLight(0xf0f8ff, 0xcbd5e1, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.0);
    keyLight.position.set(5.5, 8.5, 6.5);
    if (!isSoftwareGl) {
      const shadowSize = isMobileViewport ? 1024 : 2048;
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(shadowSize, shadowSize);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.85);
    fillLight.position.set(-6, 4.5, 4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 1.15);
    rimLight.position.set(-2.5, 5.5, -6.5);
    scene.add(rimLight);

    // Studio floor & dark anodized exhibition plinth
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const glowTex = createSoftGlowSpriteTexture();
    const floorTex = createStudioFloorTexture(maxAniso);
    const floorGeom = new THREE.CircleGeometry(30, 64);
    floorGeom.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTex,
      roughness: 0.42,
      metalness: 0.38,
    });
    const floorMesh = new THREE.Mesh(floorGeom, floorMat);
    floorMesh.position.y = -2.23;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const plinthGeom = new THREE.CylinderGeometry(1.75, 1.94, 0.06, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x0e233a,
      roughness: 0.3,
      metalness: 0.62,
    });
    const plinth = new THREE.Mesh(plinthGeom, plinthMat);
    plinth.position.set(0, -2.21, -0.08);
    plinth.receiveShadow = true;
    scene.add(plinth);

    const plinthRingGeom = new THREE.TorusGeometry(1.76, 0.016, 12, 80);
    plinthRingGeom.rotateX(Math.PI / 2);
    const plinthRingMat = new THREE.MeshBasicMaterial({
      color: 0x00cfe8,
      transparent: true,
      opacity: 0.85,
    });
    const plinthRing = new THREE.Mesh(plinthRingGeom, plinthRingMat);
    plinthRing.position.set(0, -2.178, -0.08);
    scene.add(plinthRing);

    const shadowTex = createContactShadowTexture();
    const shadowGeom = new THREE.PlaneGeometry(3.2, 3.2);
    shadowGeom.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeom, shadowMat);
    contactShadow.position.set(0, -2.176, -0.06);
    scene.add(contactShadow);

    // =========================================================================
    // Wide storm ocean surface (Scenes 1 & 2) that smoothly fades into studio
    // =========================================================================
    const oceanGeom = new THREE.PlaneGeometry(38, 38, 44, 44);
    oceanGeom.rotateX(-Math.PI / 2);
    const oceanPos = oceanGeom.attributes.position as THREE.BufferAttribute;
    const oceanBaseY = new Float32Array(oceanPos.count);
    for (let i = 0; i < oceanPos.count; i++) oceanBaseY[i] = oceanPos.getY(i);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x061525,
      roughness: 0.62,
      metalness: 0.08,
      envMapIntensity: 0.06,
      emissive: 0x030c17,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    const oceanMesh = new THREE.Mesh(oceanGeom, oceanMat);
    oceanMesh.position.y = -1.2;
    scene.add(oceanMesh);

    // Crisp angled cinematic rain streaks (LineSegments — zero blocky squares!)
    const rainCount = 320;
    const rainPositions = new Float32Array(rainCount * 6);
    const rainDrops: Array<{ x: number; y: number; z: number; len: number; speed: number }> = [];
    for (let i = 0; i < rainCount; i++) {
      const drop = {
        x: (Math.random() - 0.5) * 22,
        y: Math.random() * 12 - 2.6,
        z: (Math.random() - 0.5) * 18 - 1.5,
        len: 0.34 + Math.random() * 0.38,
        speed: 11 + Math.random() * 6,
      };
      rainDrops.push(drop);
      rainPositions[i * 6 + 0] = drop.x;
      rainPositions[i * 6 + 1] = drop.y;
      rainPositions[i * 6 + 2] = drop.z;
      rainPositions[i * 6 + 3] = drop.x - 0.08;
      rainPositions[i * 6 + 4] = drop.y - drop.len;
      rainPositions[i * 6 + 5] = drop.z;
    }
    const rainGeom = new THREE.BufferGeometry();
    rainGeom.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeom, rainMat);
    scene.add(rainLines);

    // Grounded dark wet-titanium storm pier beneath the hero device in Scenes 1 & 2
    const stormPierGroup = new THREE.Group();
    const pierDeckGeom = new THREE.CylinderGeometry(1.22, 1.44, 0.3, 48);
    const pierMat = new THREE.MeshStandardMaterial({
      color: 0x0a1c2e,
      roughness: 0.36,
      metalness: 0.58,
    });
    const pierDeck = new THREE.Mesh(pierDeckGeom, pierMat);
    pierDeck.position.set(0, -2.23, -0.06);
    stormPierGroup.add(pierDeck);

    const pierRingGeom = new THREE.TorusGeometry(1.23, 0.018, 10, 64);
    pierRingGeom.rotateX(Math.PI / 2);
    const pierRingMat = new THREE.MeshBasicMaterial({
      color: 0x00cfe8,
      transparent: true,
      opacity: 0.68,
    });
    const pierRing = new THREE.Mesh(pierRingGeom, pierRingMat);
    pierRing.position.set(0, -2.075, -0.06);
    stormPierGroup.add(pierRing);
    scene.add(stormPierGroup);

    // =========================================================================
    // Studio rising water basin (Scenes 3, 4 & 8) aligned to plinth ring
    // =========================================================================
    const waterGroup = new THREE.Group();
    const basinRadius = 1.76;
    const waterGeom = new THREE.CylinderGeometry(basinRadius, basinRadius, 1, 48);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const waterVolume = new THREE.Mesh(waterGeom, waterMat);
    waterVolume.renderOrder = 4;
    waterGroup.add(waterVolume);

    const surfaceGeom = new THREE.CircleGeometry(basinRadius, 40);
    surfaceGeom.rotateX(-Math.PI / 2);
    const surfPosAttr = surfaceGeom.attributes.position as THREE.BufferAttribute;
    const baseSurfaceY = new Float32Array(surfPosAttr.count);
    for (let i = 0; i < surfPosAttr.count; i++) baseSurfaceY[i] = surfPosAttr.getY(i);
    const surfaceMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.08,
      metalness: 0.14,
      clearcoat: 1,
      transparent: true,
      opacity: 0.64,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const waterSurface = new THREE.Mesh(surfaceGeom, surfaceMat);
    waterSurface.renderOrder = 5;
    waterGroup.add(waterSurface);

    const meniscusGeom = new THREE.TorusGeometry(basinRadius, 0.018, 10, 64);
    meniscusGeom.rotateX(Math.PI / 2);
    const meniscusMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const meniscus = new THREE.Mesh(meniscusGeom, meniscusMat);
    meniscus.renderOrder = 6;
    waterGroup.add(meniscus);

    waterGroup.visible = false;
    scene.add(waterGroup);

    // =========================================================================
    // Bespoke 3D Scene Environments (100% procedural, zero external assets)
    // =========================================================================

    // A. Scene 2: Wet architectural skyscrapers with procedural curtain-wall facade textures
    const urbanGroup = new THREE.Group();
    const curbMat = new THREE.MeshStandardMaterial({
      color: 0x0d1f33,
      roughness: 0.52,
      metalness: 0.32,
    });
    const curbGeom = new THREE.BoxGeometry(28, 0.36, 1.8);
    const curbMesh = new THREE.Mesh(curbGeom, curbMat);
    curbMesh.position.set(0, -2.15, -0.8);
    urbanGroup.add(curbMesh);

    const sidewalkGeom = new THREE.BoxGeometry(28, 0.42, 6.4);
    const sidewalkMesh = new THREE.Mesh(sidewalkGeom, curbMat);
    sidewalkMesh.position.set(0, -2.12, -4.6);
    urbanGroup.add(sidewalkMesh);

    const bldgSpecs = [
      { x: -6.8, w: 3.3, h: 7.2, d: 2.3 },
      { x: -2.4, w: 3.8, h: 9.4, d: 2.5 },
      { x: 2.5, w: 3.5, h: 7.8, d: 2.3 },
      { x: 7.0, w: 4.0, h: 10.2, d: 2.6 },
    ];
    const urbanColumns: Array<{
      group: THREE.Group;
      baseY: number;
      baseX: number;
      idx: number;
    }> = [];
    const facadeTextures: THREE.CanvasTexture[] = [];
    const bldgMaterials: THREE.MeshStandardMaterial[] = [];
    const columnRailMat = new THREE.MeshBasicMaterial({
      color: 0xff9d42,
      transparent: true,
      opacity: 0.38,
    });
    const columnCyanMat = new THREE.MeshBasicMaterial({
      color: 0x48a9ff,
      transparent: true,
      opacity: 0.24,
    });
    bldgSpecs.forEach((b, idx) => {
      const colGroup = new THREE.Group();
      const baseY = -1.95 + b.h / 2;
      colGroup.position.set(b.x, baseY, -7.2);

      const fTex = createSkyscraperFacadeTexture(idx, maxAniso);
      facadeTextures.push(fTex);
      const bMat = new THREE.MeshStandardMaterial({
        map: fTex,
        emissive: new THREE.Color(0x112a45),
        emissiveMap: fTex,
        emissiveIntensity: 0.85,
        roughness: 0.36,
        metalness: 0.34,
      });
      bldgMaterials.push(bMat);

      const bGeom = new THREE.BoxGeometry(b.w, b.h, b.d);
      const bMesh = new THREE.Mesh(bGeom, bMat);
      colGroup.add(bMesh);

      // Architectural stepped parapet crown cap
      const capGeom = new THREE.BoxGeometry(b.w + 0.16, 0.18, b.d + 0.16);
      const capMesh = new THREE.Mesh(capGeom, curbMat);
      capMesh.position.set(0, b.h / 2 + 0.08, 0);
      colGroup.add(capMesh);

      const roofLineGeom = new THREE.BoxGeometry(b.w + 0.18, 0.035, 0.04);
      const roofBeacon = new THREE.Mesh(roofLineGeom, idx % 2 === 0 ? columnRailMat : columnCyanMat);
      roofBeacon.position.set(0, b.h / 2 + 0.17, b.d / 2 + 0.08);
      colGroup.add(roofBeacon);

      // Delicate vertical architectural corner fin highlight (refined hairline!)
      const railGeom = new THREE.BoxGeometry(0.025, b.h * 0.94, 0.03);
      const railL = new THREE.Mesh(railGeom, columnRailMat);
      railL.position.set(-b.w / 2 + 0.02, 0, b.d / 2 + 0.015);
      const railR = new THREE.Mesh(railGeom, columnCyanMat);
      railR.position.set(b.w / 2 - 0.02, 0, b.d / 2 + 0.015);
      colGroup.add(railL, railR);

      urbanGroup.add(colGroup);
      urbanColumns.push({ group: colGroup, baseY, baseX: b.x, idx });
    });
    urbanGroup.visible = false;
    scene.add(urbanGroup);

    // B. Scenes 3 & 5: Unfolding dark-titanium architectural fins & dual counter-rotating halo rings
    const studioArchGroup = new THREE.Group();
    const archMat = new THREE.MeshStandardMaterial({
      color: 0x0f253c,
      roughness: 0.28,
      metalness: 0.68,
      transparent: true,
      opacity: 0.88,
    });
    const finEdgeMat = new THREE.MeshBasicMaterial({
      color: 0x00cfe8,
      transparent: true,
      opacity: 0.68,
    });
    const archFins: Array<{
      pivot: THREE.Group;
      targetAngle: number;
      idx: number;
    }> = [];
    for (let i = 0; i < 7; i++) {
      const targetAngle = ((i - 3) / 3) * 0.94;
      const finPivot = new THREE.Group();
      const finGeom = new THREE.BoxGeometry(0.16, 9.6, 1.48);
      const fin = new THREE.Mesh(finGeom, archMat);
      finPivot.add(fin);
      const edgeGeom = new THREE.BoxGeometry(0.038, 9.5, 0.04);
      const edge = new THREE.Mesh(edgeGeom, finEdgeMat);
      edge.position.set(0, 0, 0.75);
      finPivot.add(edge);
      const radius = 8.8;
      finPivot.position.set(
        Math.sin(targetAngle) * radius,
        2.35,
        -Math.cos(targetAngle) * radius * 0.88
      );
      finPivot.rotation.y = -targetAngle;
      studioArchGroup.add(finPivot);
      archFins.push({ pivot: finPivot, targetAngle, idx: i });
    }
    const haloGeom = new THREE.TorusGeometry(4.25, 0.036, 16, 96);
    haloGeom.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x00cfe8,
      transparent: true,
      opacity: 0.65,
    });
    const haloRing = new THREE.Mesh(haloGeom, haloMat);
    haloRing.position.set(0, 4.95, 0);
    studioArchGroup.add(haloRing);

    const innerHaloGeom = new THREE.TorusGeometry(3.5, 0.018, 12, 84);
    innerHaloGeom.rotateX(Math.PI / 2);
    const innerHaloMat = new THREE.MeshBasicMaterial({
      color: 0x48a9ff,
      transparent: true,
      opacity: 0.42,
    });
    const innerHaloRing = new THREE.Mesh(innerHaloGeom, innerHaloMat);
    innerHaloRing.position.set(0, 4.65, 0);
    studioArchGroup.add(innerHaloRing);

    const floorRingGeom = new THREE.TorusGeometry(3.55, 0.015, 10, 96);
    floorRingGeom.rotateX(Math.PI / 2);
    const floorRingMat = new THREE.MeshBasicMaterial({
      color: 0x48a9ff,
      transparent: true,
      opacity: 0.36,
    });
    const floorOuterRing = new THREE.Mesh(floorRingGeom, floorRingMat);
    floorOuterRing.position.set(0, -2.195, -0.08);
    studioArchGroup.add(floorOuterRing);
    studioArchGroup.visible = false;
    scene.add(studioArchGroup);

    // C. Scene 7: Precision exploded engineering grid, pulse rings & vertical alignment axis
    const techGridGroup = new THREE.Group();
    const gridHelper = new THREE.GridHelper(24, 24, 0x00cfe8, 0x163858);
    gridHelper.position.y = -2.215;
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.52;
      });
    } else {
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = 0.52;
    }
    techGridGroup.add(gridHelper);

    const axisPoints = [new THREE.Vector3(0, -2.2, 0), new THREE.Vector3(0, 4.6, 0)];
    const axisGeom = new THREE.BufferGeometry().setFromPoints(axisPoints);
    const axisMat = new THREE.LineBasicMaterial({
      color: 0x00cfe8,
      transparent: true,
      opacity: 0.52,
    });
    const axisLine = new THREE.Line(axisGeom, axisMat);
    techGridGroup.add(axisLine);

    const labRings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const rGeom = new THREE.TorusGeometry(2.65 + i * 1.2, 0.016, 12, 96);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x00cfe8,
        transparent: true,
        opacity: 0.28 - i * 0.06,
      });
      const rMesh = new THREE.Mesh(rGeom, rMat);
      rMesh.position.set(0, 0.4, -2.8 - i * 0.65);
      techGridGroup.add(rMesh);
      labRings.push(rMesh);
    }
    techGridGroup.visible = false;
    scene.add(techGridGroup);

    // D. Scene 9: Virtual transparent glass water tank walls around basin
    const tankGlassGroup = new THREE.Group();
    const tankGeom = new THREE.CylinderGeometry(basinRadius + 0.03, basinRadius + 0.03, 3.38, 48, 1, true);
    const tankMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const tankWall = new THREE.Mesh(tankGeom, tankMat);
    tankWall.position.set(0, -0.51, 0);
    tankWall.renderOrder = 3;
    tankGlassGroup.add(tankWall);

    const rimGeom = new THREE.TorusGeometry(basinRadius + 0.03, 0.016, 10, 64);
    rimGeom.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.22,
      metalness: 0.85,
    });
    const tankTopRim = new THREE.Mesh(rimGeom, rimMat);
    tankTopRim.position.set(0, 1.18, 0);
    tankGlassGroup.add(tankTopRim);

    // Three subtle water-level graduation rings matching the 3 sensor thresholds
    [25, 48, 76].forEach((pct) => {
      const gRing = new THREE.Mesh(
        new THREE.TorusGeometry(basinRadius + 0.035, 0.008, 8, 64).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: pct === 76 ? 0xdc2626 : pct === 48 ? 0xea580c : 0x16a34a,
          transparent: true,
          opacity: 0.52,
        })
      );
      gRing.position.set(0, waterLevelToWorldY(pct), 0);
      tankGlassGroup.add(gRing);
    });
    tankGlassGroup.visible = false;
    scene.add(tankGlassGroup);

    // E. Soft floating circular studio bokeh motes (depth across Scenes 3–11)
    const moteCount = 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3 + 0] = (Math.random() - 0.5) * 18;
      motePos[i * 3 + 1] = Math.random() * 8 - 1.5;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    }
    const moteGeom = new THREE.BufferGeometry();
    moteGeom.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      map: glowTex,
      size: 0.19,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const studioMotes = new THREE.Points(moteGeom, moteMat);
    scene.add(studioMotes);

    // Faithful 21-piece Smart Flood Guard 3D model
    const rig = buildSmartFloodGuardModel(maxAniso, isSoftwareGl);
    scene.add(rig.root);

    // Volumetric 3D wavy light-blue ribbon (Opening Scene 1 & Closing Scene 11)
    const ribbon = createCinematicRibbon(glowTex);
    scene.add(ribbon.group);

    // Dynamic procedural backdrops (Electronics, Arduino, Simulation caustics, Dark Alerts)
    const backdrops = createSceneBackdrops(maxAniso, glowTex);
    scene.add(backdrops.circuitGroup);
    scene.add(backdrops.arduinoGroup);
    scene.add(backdrops.waterCausticGroup);
    scene.add(backdrops.alertBackdropGroup);

    // Raycasting setup (active in Explore, Exploded, and Showcase manual mode)
    const raycaster = new THREE.Raycaster();
    let hoveredPart: PartId | null = null;
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const getCanvasPointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickPart = (): PartId | null => {
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(rig.interactables, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.partId as PartId) || null;
    };

    const isPickingEnabled = (id: SceneId) =>
      id === 'explore' || id === 'exploded' || id === 'showcase';

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      if (!isPickingEnabled(propsRef.current.sceneId)) return;
      getCanvasPointer(e);
      const hit = pickPart();
      propsRef.current.onSelectPart(hit);
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;
      if (!isPickingEnabled(propsRef.current.sceneId)) {
        if (hoveredPart !== null) {
          hoveredPart = null;
          propsRef.current.onHoverPart?.(null);
        }
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      getCanvasPointer(e);
      const hit = pickPart();
      if (hit !== hoveredPart) {
        hoveredPart = hit;
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        propsRef.current.onHoverPart?.(hit);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastSelectedApplied: PartId | null | undefined = undefined;
    let lastHoveredApplied: PartId | null | undefined = undefined;
    let lastEditionApplied: AppEdition | undefined = undefined;
    let waveNormalTick = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    const updateLedVisual = (
      led: typeof rig.leds.green,
      isOn: boolean,
      boost = 1
    ) => {
      if (isOn) {
        led.lensMat.color.setHex(led.activeColor);
        led.lensMat.emissive.setHex(led.activeColor);
        led.lensMat.emissiveIntensity = 1.75 * boost;
        led.coreMat.color.setHex(0xffffff);
        led.coreMat.emissive.setHex(led.activeColor);
        led.coreMat.emissiveIntensity = 2.8 * boost;
      } else {
        led.lensMat.color.setHex(led.idleColor);
        led.lensMat.emissive.setHex(led.idleColor);
        led.lensMat.emissiveIntensity = 0.08;
        led.coreMat.color.setHex(led.idleColor);
        led.coreMat.emissive.setHex(led.idleColor);
        led.coreMat.emissiveIntensity = 0.04;
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const {
        sceneId: curScene,
        edition: curEdition,
        selectedPart: curSelected,
        waterLevel: curWaterLevel,
        alertDemoLevel: curAlertDemo,
        arduinoConditionIdx: curArduinoIdx,
        animationsPaused: paused,
        showMarkers: curShowMarkers,
      } = propsRef.current;

      const isEnhanced = curEdition === 'enhanced';
      if (curEdition !== lastEditionApplied) {
        rig.setEdition(curEdition);
        lastEditionApplied = curEdition;
      }

      if (!paused) elapsed += dt;

      const st = animStateRef.current;

      // 1. Atmosphere, bespoke scene backdrops & dynamic lighting morph
      const mix = Math.max(0, Math.min(1, st.studioMix));
      const bgColor = scene.background as THREE.Color;
      if (curScene === 'alerts') {
        const alertTint =
          curAlertDemo === 'danger'
            ? _tintRed
            : curAlertDemo === 'alert'
            ? _tintOrange
            : _tintGreen;
        _targetBgScratch.copy(_alertDarkBg).lerp(alertTint, 0.55);
        bgColor.lerp(_targetBgScratch, Math.min(1, dt * 4.5));
      } else if (curScene === 'explore') {
        bgColor.lerp(_techBg, Math.min(1, dt * 4.5));
      } else if (curScene === 'exploded') {
        bgColor.lerp(_explodedBg, Math.min(1, dt * 4.5));
      } else if (curScene === 'wiring' || curScene === 'arduino') {
        bgColor.lerp(_labBg, Math.min(1, dt * 4.5));
      } else if (curScene === 'simulation') {
        bgColor.lerp(_simBg, Math.min(1, dt * 4.5));
      } else if (curScene === 'solution') {
        bgColor.lerp(_floodBg, Math.min(1, dt * 4.5));
      } else if (curScene === 'conclusion') {
        bgColor.lerp(_conclusionBg, Math.min(1, dt * 4.5));
      } else if (curScene === 'showcase') {
        bgColor.lerp(_studioBg, Math.min(1, dt * 4.5));
      } else if (mix < 0.3) {
        bgColor.copy(_stormBg).lerp(_floodBg, mix / 0.3);
      } else {
        bgColor.copy(_floodBg).lerp(_studioBg, (mix - 0.3) / 0.7);
      }
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(bgColor);
      }

      // Toggle bespoke 3D environment layers cleanly per scene
      urbanGroup.visible = curScene === 'problematique';
      studioArchGroup.visible = curScene === 'showcase' || curScene === 'solution';
      techGridGroup.visible = curScene === 'exploded';
      tankGlassGroup.visible = curScene === 'simulation';
      studioMotes.visible = mix > 0.25 && curScene !== 'intro';
      stormPierGroup.visible = curScene === 'intro' || curScene === 'problematique';

      // Update volumetric 3D wavy light-blue ribbon (Opening Scene 1 & Closing Scene 11)
      const ribbonTargetVis =
        curScene === 'intro' ? 0.92 : curScene === 'conclusion' ? 0.88 : 0;
      ribbon.update(
        elapsed,
        ribbonTargetVis,
        curScene === 'conclusion' ? 'conclusion' : 'intro'
      );

      // Update custom dynamic backdrops (Electronics, Arduino, Simulation, Dark Alerts)
      backdrops.update(elapsed, curScene, curAlertDemo, curArduinoIdx);

      // Subtle cinema-lens FOV breathing tied to scene choreography
      if (Math.abs(camera.fov - st.fovTarget) > 0.05) {
        camera.fov += (st.fovTarget - camera.fov) * Math.min(1, dt * 4.5);
        camera.updateProjectionMatrix();
      }

      // Dynamic 3D motion on Scene 2 urban skyscrapers, Scene 3/5 unfolding dark-titanium fins & Scene 7 alignment axis
      if (urbanGroup.visible) {
        const cOpen = Math.max(0, Math.min(1, st.columnOpen));
        columnRailMat.opacity = 0.2 + 0.24 * cOpen + 0.08 * Math.sin(elapsed * 2.1);
        columnCyanMat.opacity = 0.16 + 0.2 * cOpen;
        urbanColumns.forEach(({ group, baseY, baseX, idx }) => {
          const stagger = Math.max(0, Math.min(1, cOpen * 1.35 - idx * 0.12));
          const eased = 1 - Math.pow(1 - stagger, 3);
          const breathe = Math.sin(elapsed * 0.8 + idx * 1.1) * 0.05;
          group.position.y = baseY - (1 - eased) * 2.6 + breathe;
          group.position.x = baseX + (1 - eased) * (idx < 1.5 ? -0.9 : 0.9);
          group.rotation.y = (1 - eased) * (idx < 1.5 ? 0.34 : -0.34) + Math.sin(elapsed * 0.4 + idx) * 0.018;
        });
      }
      if (studioArchGroup.visible) {
        const aOpen = Math.max(0, Math.min(1, st.archOpen));
        haloMat.opacity = 0.56 + 0.18 * Math.sin(elapsed * 1.4);
        haloMat.color.setHex(curScene === 'solution' ? 0x00cfe8 : 0x48a9ff);
        haloRing.rotation.z = elapsed * 0.16;
        innerHaloRing.rotation.z = -elapsed * 0.24;
        innerHaloRing.scale.setScalar(0.76 + 0.24 * aOpen);
        innerHaloMat.opacity = curScene === 'solution' ? 0.5 : 0.36;
        finEdgeMat.opacity = 0.42 + 0.38 * aOpen;
        archMat.opacity = curScene === 'solution' ? 0.72 : 0.86;
        archFins.forEach(({ pivot, targetAngle, idx }) => {
          const distFromCenter = Math.abs(idx - 3) / 3;
          const stagger = Math.max(0, Math.min(1, aOpen * 1.4 - distFromCenter * 0.3));
          const eased = 1 - Math.pow(1 - stagger, 3);
          const angle = targetAngle * (0.24 + 0.76 * eased);
          const radius = 5.8 + 3.0 * eased;
          pivot.position.set(
            Math.sin(angle) * radius,
            2.35 - (1 - eased) * 1.2 + Math.sin(elapsed * 0.75 + idx * 0.6) * 0.04,
            -Math.cos(angle) * radius * 0.88
          );
          pivot.rotation.y = -angle + (1 - eased) * (idx < 3 ? 0.62 : -0.62);
          pivot.scale.y = 0.66 + 0.34 * eased;
        });
      }
      if (techGridGroup.visible) {
        axisMat.opacity = 0.16 + st.explodeProgress * 0.56;
        labRings.forEach((ring, idx) => {
          ring.visible = true;
          const sc = 1 + 0.04 * Math.sin(elapsed * 1.8 - idx * 0.9);
          ring.scale.set(sc, sc, 1);
          const rMat = ring.material as THREE.MeshBasicMaterial;
          rMat.color.setHex(0x00cfe8);
          rMat.opacity = 0.26 + 0.12 * Math.sin(elapsed * 2.0 - idx * 0.8);
        });
      }
      if (studioMotes.visible) {
        moteMat.opacity = isEnhanced ? 0.52 : 0.38;
        moteMat.size = isEnhanced ? 0.2 : 0.16;
        if (!paused) studioMotes.rotation.y = elapsed * 0.024;
      }

      const isShowcase = curScene === 'showcase';
      const isStormSceneNow = curScene === 'intro' || curScene === 'problematique';
      // Keynote 3-point lighting crafted so the pearl-white Smart Flood Guard gleams against Midnight Navy
      keyLight.color.setHex(0xfffaf2);
      keyLight.intensity = isShowcase
        ? 2.25
        : isStormSceneNow
        ? 1.75
        : 1.95;
      hemiLight.color.setHex(isStormSceneNow ? 0x265985 : 0x5fb4ff);
      hemiLight.intensity = isShowcase ? 0.85 : isStormSceneNow ? 0.62 : 0.72;
      fillLight.color.setHex(0x48a9ff);
      fillLight.intensity = isShowcase ? 0.78 : isStormSceneNow ? 0.48 : 0.68;
      rimLight.color.setHex(
        curScene === 'problematique'
          ? 0x48a9ff
          : curScene === 'alerts' && curAlertDemo === 'danger'
          ? 0xf04444
          : curScene === 'alerts' && curAlertDemo === 'alert'
          ? 0xff9d42
          : curScene === 'alerts'
          ? 0x22c55e
          : 0x00cfe8
      );
      rimLight.intensity = isShowcase
        ? 2.4
        : curScene === 'alerts'
        ? 1.55
        : isStormSceneNow
        ? 1.65
        : 2.2;
      renderer.toneMappingExposure = isShowcase ? 1.07 : isStormSceneNow ? 1.02 : 1.05;

      // Water dive flash veil (Scene 2 -> 3 continuity!)
      if (transitionVeilRef.current) {
        transitionVeilRef.current.style.opacity = st.flashOpacity.toFixed(3);
      }

      // 2. Storm ocean surface (positioned strictly BELOW lower sensors so device never clips in half!)
      const isStormScene = curScene === 'intro' || curScene === 'problematique';
      const stormVis = isStormScene ? Math.max(0.88, 1 - mix * 0.25) : 0;
      oceanMesh.visible = stormVis > 0.04;
      rainLines.visible = stormVis > 0.08 && isStormScene;
      if (oceanMesh.visible) {
        oceanMat.opacity = 0.96;
        oceanMat.roughness = 0.66;
        oceanMat.metalness = 0.08;
        oceanMat.envMapIntensity = 0.06;
        oceanMat.emissive.setHex(0x020912);
        oceanMat.emissiveIntensity = 0.25;
        oceanMat.color.copy(_waterStorm).lerp(_waterStudio, isStormScene ? 0.02 : mix * 0.16);
        // Keep crest grounded beneath the glowing storm pier rim (y = -2.075)
        const oceanY = curScene === 'intro' ? -2.14 : -2.08;
        oceanMesh.position.y = oceanY;
        if (!paused || waveNormalTick === 0) {
          const oArr = oceanGeom.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < oArr.count; i++) {
            const x = oArr.getX(i);
            const z = oArr.getZ(i);
            oArr.setY(
              i,
              oceanBaseY[i] +
                Math.sin(x * 0.55 + elapsed * 1.8) * 0.08 +
                Math.cos(z * 0.48 - elapsed * 1.45) * 0.065 +
                Math.sin((x + z) * 0.32 + elapsed * 1.1) * 0.032
            );
          }
          oArr.needsUpdate = true;
          if (!isSoftwareGl || waveNormalTick % 2 === 0) {
            oceanGeom.computeVertexNormals();
          }
        }
        waveNormalTick += 1;
      }
      if (rainLines.visible) {
        rainMat.opacity = stormVis * 0.34;
        if (!paused) {
          const rArr = rainGeom.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < rainCount; i++) {
            const drop = rainDrops[i];
            drop.y -= dt * drop.speed;
            drop.x -= dt * 1.4;
            if (drop.y < -2.6) {
              drop.y = 9.2;
              drop.x = (Math.random() - 0.5) * 22 + 1.5;
            }
            rArr.setXYZ(i * 2, drop.x, drop.y, drop.z);
            rArr.setXYZ(i * 2 + 1, drop.x - 0.09, drop.y - drop.len, drop.z);
          }
          rArr.needsUpdate = true;
        }
      }

      // Studio floor & dark anodized plinth visible across Scenes 3–11
      const showStudioBase = curScene !== 'intro' && curScene !== 'problematique';
      floorMesh.visible = showStudioBase;
      floorMat.color.setHex(curScene === 'showcase' ? 0xdbeeff : 0xb2d4f0);
      floorMat.roughness = curScene === 'showcase' ? 0.38 : 0.44;
      floorMat.metalness = curScene === 'showcase' ? 0.42 : 0.36;
      plinth.visible = showStudioBase;
      plinthMat.color.setHex(curScene === 'showcase' ? 0x102841 : 0x0c2036);
      plinthRing.visible = showStudioBase;
      plinthRingMat.color.setHex(curScene === 'showcase' ? 0x00cfe8 : 0x48a9ff);
      contactShadow.visible = showStudioBase;

      // 3. Apply GSAP-driven exploded view progress
      rig.updateExplosion(st.explodeProgress);

      // 4. Water level & LED/buzzer state machine (synced cleanly to Scene 8 Arduino condition too!)
      const useBasin = curScene === 'alerts' || curScene === 'simulation';
      const activeWaterPercent =
        curScene === 'alerts'
          ? curAlertDemo === 'danger'
            ? 88
            : curAlertDemo === 'alert'
            ? 55
            : 12
          : curScene === 'simulation'
          ? curWaterLevel
          : curScene === 'wiring' || curScene === 'arduino'
          ? curArduinoIdx === 2
            ? 88
            : curArduinoIdx === 1
            ? 55
            : 12
          : curScene === 'intro' || curScene === 'problematique'
          ? st.waterDisplay
          : 0;

      const waterState = evaluateWaterState(
        useBasin ||
          curScene === 'wiring' ||
          curScene === 'arduino' ||
          curScene === 'intro' ||
          curScene === 'problematique'
          ? activeWaterPercent
          : 8
      );

      waterGroup.visible = useBasin && activeWaterPercent > 1.5;
      if (waterGroup.visible) {
        const surfY = waterLevelToWorldY(activeWaterPercent);
        const h = Math.max(0.02, surfY + 2.2);
        waterVolume.scale.set(1, h, 1);
        waterVolume.position.y = -2.2 + h / 2;
        waterSurface.position.y = surfY;
        meniscus.position.y = surfY + 0.005;

        const sArr = surfaceGeom.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < sArr.count; i++) {
          const x = sArr.getX(i);
          const z = sArr.getZ(i);
          const r = Math.hypot(x, z);
          sArr.setY(
            i,
            baseSurfaceY[i] +
              Math.sin(r * 4.5 - elapsed * 2.8) * 0.015 +
              Math.cos(x * 2.2 + elapsed * 1.9) * 0.008
          );
        }
        sArr.needsUpdate = true;

        if (waterState.alertLevel === 'danger') {
          waterMat.color.setHex(0x0284c7);
          waterMat.opacity = 0.42;
        } else if (waterState.alertLevel === 'alert') {
          waterMat.color.setHex(0x0ea5e9);
          waterMat.opacity = 0.36;
        } else {
          waterMat.color.setHex(0x38bdf8);
          waterMat.opacity = 0.28;
        }
      }

      const dangerPulse =
        waterState.alertLevel === 'danger' ? 0.78 + 0.4 * Math.sin(elapsed * 9.5) : 1;
      updateLedVisual(rig.leds.green, waterState.ledGreen, 1);
      updateLedVisual(rig.leds.orange, waterState.ledOrange, 1);
      updateLedVisual(rig.leds.red, waterState.ledRed, dangerPulse);

      // Sensor water-contact glow
      const sensorActive = [
        waterState.sensorHighActive,
        waterState.sensorMidActive,
        waterState.sensorLowActive,
      ];
      rig.sensorGlowMats.forEach((mat, idx) => {
        const sub = (useBasin || curScene === 'problematique') && sensorActive[idx];
        mat.emissiveIntensity = THREE.MathUtils.damp(
          mat.emissiveIntensity,
          sub ? 0.58 : 0.0,
          7,
          dt
        );
      });

      // Acoustic wave rings around buzzer in danger state
      const showBuzzerWave =
        waterState.buzzerActive &&
        (useBasin || curScene === 'problematique' || curScene === 'arduino');
      if (showBuzzerWave) {
        rig.buzzerCoreMat.emissiveIntensity = 0.7 + 0.6 * Math.sin(elapsed * 16);
        rig.buzzerWaveRings.forEach((wave, idx) => {
          const phase = (elapsed * 1.45 + idx * 0.333) % 1;
          const sc = 1 + phase * 2.2;
          wave.scale.set(sc, sc, 1);
          (wave.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.78;
        });
      } else {
        rig.buzzerCoreMat.emissiveIntensity = THREE.MathUtils.damp(
          rig.buzzerCoreMat.emissiveIntensity,
          0,
          8,
          dt
        );
        rig.buzzerWaveRings.forEach((wave) => {
          (wave.material as THREE.MeshBasicMaterial).opacity = 0;
        });
      }

      // 5. Highlight/dim selection changes
      if (
        curSelected !== lastSelectedApplied ||
        hoveredPart !== lastHoveredApplied
      ) {
        rig.updateVisualHighlight(curSelected, hoveredPart);
        lastSelectedApplied = curSelected;
        lastHoveredApplied = hoveredPart;
      }

      // 6. Sync Three.js camera directly with GSAP choreography when not dragging manually
      const tlActive =
        activeTimelineRef.current !== null && activeTimelineRef.current.isActive();
      if (tlActive) {
        camera.position.copy(st.camPos);
        controls.target.copy(st.camTarget);
      }

      controls.update();
      renderer.render(scene, camera);

      // 7. Project numbered callout pins (1..10) directly to DOM refs
      const w = container.clientWidth;
      const h = container.clientHeight;
      const showPins = curShowMarkers && st.explodeProgress > 0.3;

      for (let i = 0; i < NOMENCLATURE.length; i++) {
        const item = NOMENCLATURE[i];
        const btn = markerRefs.current[item.id];
        if (!btn) continue;
        if (!showPins) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          continue;
        }
        rig.markerAnchors[item.id].getWorldPosition(_scratchVec);
        _scratchVec.project(camera);
        if (_scratchVec.z > 1) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
        } else {
          const sx = (_scratchVec.x * 0.5 + 0.5) * w;
          const sy = (-_scratchVec.y * 0.5 + 0.5) * h;
          btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
          btn.style.opacity = Math.min(1, (st.explodeProgress - 0.3) * 2.2).toFixed(2);
          btn.style.pointerEvents = 'auto';
        }
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      killChoreography();
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      rig.dispose();
      ribbon.dispose();
      backdrops.dispose();
      floorGeom.dispose();
      floorMat.dispose();
      floorTex.dispose();
      glowTex.dispose();
      plinthGeom.dispose();
      plinthMat.dispose();
      plinthRingGeom.dispose();
      plinthRingMat.dispose();
      shadowGeom.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      oceanGeom.dispose();
      oceanMat.dispose();
      rainGeom.dispose();
      rainMat.dispose();
      pierDeckGeom.dispose();
      pierMat.dispose();
      pierRingGeom.dispose();
      pierRingMat.dispose();
      waterGeom.dispose();
      waterMat.dispose();
      surfaceGeom.dispose();
      surfaceMat.dispose();
      meniscusGeom.dispose();
      meniscusMat.dispose();
      curbGeom.dispose();
      curbMat.dispose();
      sidewalkGeom.dispose();
      facadeTextures.forEach((t) => t.dispose());
      bldgMaterials.forEach((m) => m.dispose());
      columnRailMat.dispose();
      columnCyanMat.dispose();
      archMat.dispose();
      finEdgeMat.dispose();
      haloGeom.dispose();
      haloMat.dispose();
      innerHaloGeom.dispose();
      innerHaloMat.dispose();
      axisGeom.dispose();
      axisMat.dispose();
      floorRingGeom.dispose();
      floorRingMat.dispose();
      tankGeom.dispose();
      tankMat.dispose();
      rimGeom.dispose();
      rimMat.dispose();
      moteGeom.dispose();
      moteMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#0F1A29]"
      data-testid="three-canvas-container"
    >
      <div ref={mountRef} className="h-full w-full" />

      {/* Luminous cyan-petroleum veil triggered during the Scene 2 -> 3 water-surface dive */}
      <div
        ref={transitionVeilRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#8BDDF2]/80 via-[#0B2738] to-[#071426]"
      />

      {/* Projected 3D numbered callout pins (1..10) visible in Exploded View */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {NOMENCLATURE.map((item) => {
          const isSelected = selectedPart === item.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                markerRefs.current[item.id] = el;
              }}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectPart(item.id);
              }}
              aria-label={`Repère ${item.number} : ${item.name}`}
              title={`${item.number}. ${item.name} (×${item.quantity})`}
              style={{ opacity: 0, pointerEvents: 'none' }}
              className={`absolute top-0 left-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border text-xs font-semibold shadow-md transition-colors font-mono-num ${
                isSelected
                  ? 'border-white bg-[#0284C7] text-white ring-2 ring-[#0284C7]/40 scale-110'
                  : 'border-[#0284C7]/70 bg-white/95 text-[#0F172A] hover:bg-[#0284C7] hover:text-white'
              }`}
            >
              {item.number}
            </button>
          );
        })}
      </div>

      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F4F7FB] p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#DCE4EE] bg-white p-6 shadow-sm">
            <p className="font-display text-lg font-semibold text-[#0F172A]">
              Rendu 3D indisponible
            </p>
            <p className="mt-2 text-sm text-[#475569]">
              Votre navigateur ne prend pas en charge WebGL.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
