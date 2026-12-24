import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampWaterLevel,
  evaluateWaterState,
  getNextScene,
  getPrevScene,
  getSceneIndex,
  getSceneProgress,
  getTotalPhysicalParts,
  resolveInitialScene,
  waterLevelToWorldY,
} from './floodLogic';
import { ARDUINO_CONDITIONS, ARDUINO_PINS, NOMENCLATURE, SCENES } from '../data/projectData';

test('nomenclature strictly matches worksheet 2 (10 entries, 21 pieces)', () => {
  assert.equal(NOMENCLATURE.length, 10);
  assert.deepEqual(
    NOMENCLATURE.map((i) => i.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  );
  assert.deepEqual(
    NOMENCLATURE.map((i) => i.quantity),
    [1, 3, 1, 1, 3, 3, 3, 1, 1, 4]
  );
  assert.equal(getTotalPhysicalParts(), 21);
});

test('11 cinematic scenes form a continuous sequence including Wiring and Arduino', () => {
  assert.equal(SCENES.length, 11);
  assert.equal(getSceneIndex('intro'), 0);
  assert.equal(getSceneIndex('wiring'), 7);
  assert.equal(getSceneIndex('arduino'), 8);
  assert.equal(getSceneIndex('simulation'), 9);
  assert.equal(getSceneIndex('conclusion'), 10);
  assert.equal(getPrevScene('intro'), null);
  assert.equal(getNextScene('intro'), 'problematique');
  assert.equal(getNextScene('exploded'), 'wiring');
  assert.equal(getNextScene('wiring'), 'arduino');
  assert.equal(getNextScene('arduino'), 'simulation');
  assert.equal(getNextScene('conclusion'), null);
  assert.ok(getSceneProgress('intro') > 0);
  assert.equal(getSceneProgress('conclusion'), 100);
});

test('arduino pins and 3 logical conditions match uploaded photos strictly', () => {
  assert.deepEqual(
    ARDUINO_PINS.inputs.map((p) => p.pin),
    [8, 9, 10]
  );
  assert.deepEqual(
    ARDUINO_PINS.outputs.map((p) => p.pin),
    [11, 12, 13, 7]
  );
  assert.equal(ARDUINO_CONDITIONS.length, 3);
  assert.deepEqual(ARDUINO_CONDITIONS[0].outputs, { pin11: 1, pin12: 0, pin13: 0, pin7: 0 });
  assert.deepEqual(ARDUINO_CONDITIONS[1].outputs, { pin11: 0, pin12: 1, pin13: 0, pin7: 0 });
  assert.deepEqual(ARDUINO_CONDITIONS[2].outputs, { pin11: 0, pin12: 0, pin13: 1, pin7: 1 });
});

test('evaluateWaterState activates VERT, ORANGE, ROUGE+buzzer cleanly', () => {
  const normal = evaluateWaterState(12);
  assert.equal(normal.alertLevel, 'normal');
  assert.equal(normal.ledGreen, true);
  assert.equal(normal.buzzerActive, false);

  const alert = evaluateWaterState(55);
  assert.equal(alert.alertLevel, 'alert');
  assert.equal(alert.sensorMidActive, true);
  assert.equal(alert.ledOrange, true);
  assert.equal(alert.buzzerActive, false);

  const danger = evaluateWaterState(88);
  assert.equal(danger.alertLevel, 'danger');
  assert.equal(danger.sensorHighActive, true);
  assert.equal(danger.ledRed, true);
  assert.equal(danger.buzzerActive, true);
});

test('clampWaterLevel and waterLevelToWorldY respect physical bounds', () => {
  assert.equal(clampWaterLevel(-10), 0);
  assert.equal(clampWaterLevel(140), 100);
  assert.equal(clampWaterLevel(Number.NaN), 0);
  assert.ok(waterLevelToWorldY(0) < waterLevelToWorldY(50));
  assert.ok(waterLevelToWorldY(50) < waterLevelToWorldY(100));
  assert.ok(waterLevelToWorldY(100) < 1.24);
});

test('resolveInitialScene parses autostart and scene params safely', () => {
  assert.equal(resolveInitialScene(''), 'intro');
  assert.equal(resolveInitialScene('?autostart=1'), 'showcase');
  assert.equal(resolveInitialScene('?scene=wiring'), 'wiring');
  assert.equal(resolveInitialScene('?scene=arduino'), 'arduino');
  assert.equal(resolveInitialScene('?scene=exploded'), 'exploded');
  assert.equal(resolveInitialScene('?scene=simulation'), 'simulation');
  assert.equal(resolveInitialScene('?scene=invalid'), 'intro');
});
