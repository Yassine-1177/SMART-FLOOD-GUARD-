import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTO_PRESENT_DURATION_MS,
  getAutoPresentNextScene,
  getComponentTechnicalDetails,
  getNextEdition,
  resolveInitialEdition,
} from './editionLogic';
import { NOMENCLATURE, SCENES } from '../data/projectData';

test('resolveInitialEdition prioritizes URL query param over storage and defaults to enhanced', () => {
  assert.equal(resolveInitialEdition('?edition=original', 'enhanced'), 'original');
  assert.equal(resolveInitialEdition('?edition=enhanced', 'original'), 'enhanced');
  assert.equal(resolveInitialEdition('', 'original'), 'original');
  assert.equal(resolveInitialEdition('', null), 'enhanced');
  assert.equal(resolveInitialEdition('?edition=invalid', 'original'), 'original');
});

test('getNextEdition toggles cleanly between original and enhanced', () => {
  assert.equal(getNextEdition('enhanced'), 'original');
  assert.equal(getNextEdition('original'), 'enhanced');
});

test('getAutoPresentNextScene traverses all 11 scenes and stops at conclusion', () => {
  assert.equal(getAutoPresentNextScene('intro'), 'problematique');
  assert.equal(getAutoPresentNextScene('exploded'), 'wiring');
  assert.equal(getAutoPresentNextScene('wiring'), 'arduino');
  assert.equal(getAutoPresentNextScene('arduino'), 'simulation');
  assert.equal(getAutoPresentNextScene('simulation'), 'conclusion');
  assert.equal(getAutoPresentNextScene('conclusion'), null);
  for (const sc of SCENES) {
    assert.ok(typeof AUTO_PRESENT_DURATION_MS[sc.id] === 'number');
  }
});

test('every nomenclature component has grounded utility and interaction details', () => {
  for (const item of NOMENCLATURE) {
    const details = getComponentTechnicalDetails(item.id);
    assert.ok(details.utility.length > 20, `missing utility for ${item.id}`);
    assert.ok(details.interactions.length > 20, `missing interactions for ${item.id}`);
  }
});
