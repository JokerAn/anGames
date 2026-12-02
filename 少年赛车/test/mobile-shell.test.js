import test from 'node:test';
import assert from 'node:assert/strict';
import {isCoarsePointer, shouldAutoPause, createMobileShell} from '../src/mobile.js';

function fakeWin({coarse = false, portrait = false, landscape = false, vibrate} = {}) {
  const listeners = {};
  return {
    matchMedia: (q) => ({matches: q.includes('coarse') ? coarse : q.includes('portrait') ? portrait : q.includes('landscape') ? landscape : false, addEventListener: () => {}}),
    addEventListener: (type, fn) => { listeners[type] = fn; },
    navigator: {vibrate},
    screen: {orientation: {lock: async () => {}, unlock: () => {}}},
    __listeners: listeners,
  };
}

test('粗指针识别', () => {
  assert.equal(isCoarsePointer(fakeWin({coarse: true})), true);
  assert.equal(isCoarsePointer(fakeWin()), false);
  assert.equal(isCoarsePointer({}), false);
});

test('旋转触发自动暂停，未知方向不触发', () => {
  assert.equal(shouldAutoPause('portrait', 'landscape', true), true);
  assert.equal(shouldAutoPause('landscape', 'portrait', true), true);
  assert.equal(shouldAutoPause('portrait', 'landscape', false), false);
  assert.equal(shouldAutoPause('unknown', 'landscape', true), false);
});

test('震动缺失时不抛错', () => {
  const shell = createMobileShell({win: fakeWin(), doc: {}});
  assert.doesNotThrow(() => shell.vibrate(20));
});

test('比赛内旋转回调暂停', async () => {
  const win = fakeWin({portrait: true});
  const doc = {documentElement: {}, addEventListener: () => {}, visibilityState: 'visible'};
  let paused = 0;
  const shell = createMobileShell({win, doc});
  await shell.enterRace({onPause: () => { paused += 1; }});
  win.matchMedia = (q) => ({matches: q.includes('landscape'), addEventListener: () => {}});
  win.__listeners.orientationchange();
  assert.equal(paused, 1);
  await shell.leaveRace();
});
