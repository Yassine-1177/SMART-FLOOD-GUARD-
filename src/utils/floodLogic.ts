import { AlertLevel, NOMENCLATURE, SCENES, SceneId } from '../data/projectData';

/** Threshold percentages (0..100) matching the 3 vertical sensors on the column */
export const SENSOR_THRESHOLDS = {
  low: 25,
  mid: 48,
  high: 76,
} as const;

export interface WaterSimulationState {
  levelPercent: number;
  alertLevel: AlertLevel;
  sensorLowActive: boolean;
  sensorMidActive: boolean;
  sensorHighActive: boolean;
  ledGreen: boolean;
  ledOrange: boolean;
  ledRed: boolean;
  buzzerActive: boolean;
}

export function clampWaterLevel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/**
 * Pure state machine mapping water height percentage (0-100)
 * to the three worksheet states: normal (VERT), alert (ORANGE), danger (ROUGE + buzzer).
 */
export function evaluateWaterState(rawLevel: number): WaterSimulationState {
  const levelPercent = clampWaterLevel(rawLevel);
  const sensorLowActive = levelPercent >= SENSOR_THRESHOLDS.low;
  const sensorMidActive = levelPercent >= SENSOR_THRESHOLDS.mid;
  const sensorHighActive = levelPercent >= SENSOR_THRESHOLDS.high;

  let alertLevel: AlertLevel = 'normal';
  if (sensorHighActive) {
    alertLevel = 'danger';
  } else if (sensorMidActive) {
    alertLevel = 'alert';
  }

  return {
    levelPercent,
    alertLevel,
    sensorLowActive,
    sensorMidActive,
    sensorHighActive,
    ledGreen: alertLevel === 'normal',
    ledOrange: alertLevel === 'alert',
    ledRed: alertLevel === 'danger',
    buzzerActive: alertLevel === 'danger',
  };
}

/**
 * Maps water level percentage (0..100) to world-space Y coordinate of the water surface
 * relative to the grounded Smart Flood Guard post.
 * Ground is y = -2.20, bottom of control box is y = 1.24.
 */
export function waterLevelToWorldY(levelPercent: number): number {
  const clamped = clampWaterLevel(levelPercent);
  const minY = -2.18;
  const maxY = 1.18;
  return minY + (clamped / 100) * (maxY - minY);
}

/** Total physical piece count from Worksheet 2 nomenclature */
export function getTotalPhysicalParts(): number {
  return NOMENCLATURE.reduce((sum, item) => sum + item.quantity, 0);
}

export function getSceneIndex(id: SceneId): number {
  return SCENES.findIndex((s) => s.id === id);
}

export function getNextScene(id: SceneId): SceneId | null {
  const idx = getSceneIndex(id);
  if (idx < 0 || idx >= SCENES.length - 1) return null;
  return SCENES[idx + 1].id;
}

export function getPrevScene(id: SceneId): SceneId | null {
  const idx = getSceneIndex(id);
  if (idx <= 0) return null;
  return SCENES[idx - 1].id;
}

const VALID_SCENES: readonly SceneId[] = SCENES.map((s) => s.id);

export function resolveInitialScene(search: string): SceneId {
  const params = new URLSearchParams(search);
  const requested = params.get('scene');
  if (requested && (VALID_SCENES as readonly string[]).includes(requested)) {
    return requested as SceneId;
  }
  if (params.get('autostart') === '1') {
    return 'showcase';
  }
  return 'intro';
}

/** Progress percentage (0..100) for scene indicator bar */
export function getSceneProgress(id: SceneId): number {
  const idx = getSceneIndex(id);
  if (idx < 0) return 0;
  return ((idx + 1) / SCENES.length) * 100;
}
