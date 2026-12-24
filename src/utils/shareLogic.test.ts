import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExternalBrowserHref,
  classifyAppUrl,
  isRestrictedInAppBrowser,
} from './shareLogic';

test('classifyAppUrl flags AI Studio preview/dev and aistudio.google.com URLs as preview', () => {
  assert.equal(
    classifyAppUrl('https://ais-pre-mncxf5ycb5oyuiut7durmo-1024642843916.europe-west2.run.app'),
    'preview'
  );
  assert.equal(
    classifyAppUrl('https://ais-dev-mncxf5ycb5oyuiut7durmo-1024642843916.europe-west2.run.app'),
    'preview'
  );
  assert.equal(classifyAppUrl('https://aistudio.google.com/apps/drive/123'), 'preview');
});

test('classifyAppUrl flags localhost and file URLs as local', () => {
  assert.equal(classifyAppUrl('http://localhost:3000'), 'local');
  assert.equal(classifyAppUrl('http://127.0.0.1:3000'), 'local');
  assert.equal(classifyAppUrl('file:///Users/test/index.html'), 'local');
});

test('classifyAppUrl accepts real published HTTPS URLs as public', () => {
  assert.equal(
    classifyAppUrl('https://smart-flood-guard-12345.europe-west2.run.app'),
    'public'
  );
  assert.equal(classifyAppUrl('https://smart-flood-guard.app'), 'public');
});

test('isRestrictedInAppBrowser matches Messenger/Facebook/Instagram only', () => {
  assert.equal(
    isRestrictedInAppBrowser('Mozilla/5.0 ... [FBAN/MessengerForAndroid;FBAV/410.0]'),
    true
  );
  assert.equal(
    isRestrictedInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Instagram 301.0'),
    true
  );
  assert.equal(
    isRestrictedInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Version/17.0 Mobile Safari/604.1'),
    false
  );
  assert.equal(
    isRestrictedInAppBrowser('Mozilla/5.0 (Linux; Android 14) Chrome/126.0.0.0 Mobile Safari/537.36'),
    false
  );
});

test('buildExternalBrowserHref builds Chrome intent URI on Android HTTPS only', () => {
  const androidUa = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36';
  assert.equal(
    buildExternalBrowserHref('https://smart-flood-guard.app/?scene=wiring', androidUa),
    'intent://smart-flood-guard.app/?scene=wiring#Intent;scheme=https;package=com.android.chrome;end'
  );
  assert.equal(buildExternalBrowserHref('https://smart-flood-guard.app', 'iPhone'), null);
});
