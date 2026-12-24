import test from 'node:test';
import assert from 'node:assert/strict';
import { NOMENCLATURE, SCENES } from '../data/projectData';
import {
  COMPONENT_NARRATION,
  pickBestFrenchVoice,
  SCENE_NARRATION,
  splitNarrationIntoPhrases,
} from './narrationLogic';

test('all 11 scenes have non-empty French scientific presenter narration scripts', () => {
  assert.equal(SCENES.length, 11);
  for (const scene of SCENES) {
    const script = SCENE_NARRATION[scene.id];
    assert.ok(
      typeof script === 'string' && script.trim().length >= 80,
      `Missing script for ${scene.id}`
    );
  }
});

test('all 10 components have unique, distinct spoken explanations matching nomenclature', () => {
  const seen = new Set<string>();
  assert.equal(NOMENCLATURE.length, 10);
  for (const item of NOMENCLATURE) {
    const script = COMPONENT_NARRATION[item.id];
    assert.ok(
      typeof script === 'string' && script.trim().length >= 120,
      `Missing or short explanation for component ${item.id}`
    );
    assert.ok(!seen.has(script), `Duplicate narration script found for ${item.id}`);
    seen.add(script);
  }
  assert.match(COMPONENT_NARRATION.buzzer, /sonore/i);
  assert.match(COMPONENT_NARRATION.leds, /vert.*orange.*rouge/i);
  assert.match(COMPONENT_NARRATION.oRings, /étanchéité/i);
  assert.match(COMPONENT_NARRATION.screws, /quatre/i);
  assert.match(COMPONENT_NARRATION.controlBox, /ne détaillent pas/i);
});

test('conclusion narration ends with official slogan and credits', () => {
  const script = SCENE_NARRATION.conclusion;
  assert.match(script, /Hancha Yassine/);
  assert.match(script, /Anticiper le danger, protéger les vies\./);
});

test('arduino narration references all documented pins and excludes invented wiring', () => {
  const script = SCENE_NARRATION.arduino.toLowerCase();
  for (const pinWord of ['huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'sept']) {
    assert.ok(script.includes(pinWord), `Expected pin word "${pinWord}" in arduino narration`);
  }
  assert.match(script, /aucun câblage physique non représenté/);
});

test('wiring narration references all 7 verified Arduino Uno pins', () => {
  const script = SCENE_NARRATION.wiring.toLowerCase();
  for (const pinWord of ['huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'sept']) {
    assert.ok(script.includes(pinWord), `Expected pin word "${pinWord}" in wiring narration`);
  }
});

test('pickBestFrenchVoice prefers fr-FR neural FEMALE voice over male or non-French voices', () => {
  const picked = pickBestFrenchVoice([
    { name: 'Samantha', lang: 'en-US', default: true },
    { name: 'Microsoft Henri Online (Natural) - French (France)', lang: 'fr-FR' },
    { name: 'Microsoft Denise Online (Natural) - French (France)', lang: 'fr-FR' },
    { name: 'Amélie', lang: 'fr-CA' },
  ]);
  assert.ok(picked);
  assert.equal(picked.name, 'Microsoft Denise Online (Natural) - French (France)');
});

test('pickBestFrenchVoice falls back to any fr voice and returns null when none exists', () => {
  const fallback = pickBestFrenchVoice([
    { name: 'David', lang: 'en-US' },
    { name: 'Julie', lang: 'fr-CA' },
  ]);
  assert.equal(fallback?.name, 'Julie');
  assert.equal(pickBestFrenchVoice([{ name: 'David', lang: 'en-US' }]), null);
  assert.equal(pickBestFrenchVoice([]), null);
});

test('splitNarrationIntoPhrases splits cleanly without empty items', () => {
  const phrases = splitNarrationIntoPhrases(
    '  Première phrase.  Deuxième phrase ! Troisième question ?  '
  );
  assert.deepEqual(phrases, [
    'Première phrase.',
    'Deuxième phrase !',
    'Troisième question ?',
  ]);
  assert.deepEqual(splitNarrationIntoPhrases('   '), []);
});

test('VOICE_PRESETS defaults to lively Zephyr voice and supports male fallback pick', async () => {
  const { DEFAULT_VOICE_PRESET_ID, getVoicePreset, VOICE_PRESETS } = await import(
    './narrationLogic'
  );
  assert.equal(DEFAULT_VOICE_PRESET_ID, 'zephyr');
  assert.equal(VOICE_PRESETS.length, 3);
  assert.equal(getVoicePreset('puck').voice, 'Puck');
  assert.equal(getVoicePreset('kore').voice, 'Kore');
  const pickedMale = pickBestFrenchVoice(
    [
      { name: 'Microsoft Denise Online (Natural) - French (France)', lang: 'fr-FR' },
      { name: 'Microsoft Henri Online (Natural) - French (France)', lang: 'fr-FR' },
    ],
    'male'
  );
  assert.equal(pickedMale?.name, 'Microsoft Henri Online (Natural) - French (France)');
});

