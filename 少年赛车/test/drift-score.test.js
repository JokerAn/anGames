import test from 'node:test';
import assert from 'node:assert/strict';
import {createDriftScore, stepDriftScore, multiplierFor, formatScore, finalizeDriftScore} from '../src/drift-score.js';

test('连击倍率封顶 5 倍', () => {
  assert.equal(multiplierFor(0), 1);
  assert.equal(multiplierFor(2), 1.5);
  assert.equal(multiplierFor(16), 5);
});

test('漂移中按速度持续累加', () => {
  const s = createDriftScore();
  stepDriftScore(s, {drifting: true, speed: 90}, 0.1);
  assert.ok(s.score > 0);
  assert.ok(s.active);
  const before = s.score;
  stepDriftScore(s, {drifting: true, speed: 45}, 0.1);
  assert.ok(s.score > before);
});

test('松手按档位给分并累加连击', () => {
  const s = createDriftScore();
  stepDriftScore(s, {drifting: true, tier: 2, speed: 80}, 0.1);
  stepDriftScore(s, {drifting: false, tier: 2, speed: 80}, 0.05);
  assert.equal(s.combo, 1);
  assert.equal(s.lastTier, 2);
  assert.ok(s.lastGain >= 140);
  assert.equal(s.multiplier, 1.25);
});

test('碰撞清空连击且不给档位分', () => {
  const s = createDriftScore();
  stepDriftScore(s, {drifting: true, tier: 3, speed: 80}, 0.1);
  stepDriftScore(s, {drifting: false, tier: 3, speed: 80}, 0.05);
  const score = s.score;
  stepDriftScore(s, {drifting: true, tier: 3, speed: 80}, 0.1);
  stepDriftScore(s, {drifting: false, tier: 3, crashed: true}, 0.05);
  assert.equal(s.combo, 0);
  assert.equal(s.multiplier, 1);
  assert.ok(s.score <= score + 3);
});

test('空闲超时重置连击', () => {
  const s = createDriftScore();
  stepDriftScore(s, {drifting: true, tier: 1, speed: 80}, 0.1);
  stepDriftScore(s, {drifting: false, tier: 1, speed: 80}, 0.05);
  assert.equal(s.combo, 1);
  for (let i = 0; i < 30; i += 1) stepDriftScore(s, {drifting: false}, 0.1);
  assert.equal(s.combo, 0);
  assert.equal(s.multiplier, 1);
});

test('单帧不跳分且分数可格式化', () => {
  const s = createDriftScore();
  stepDriftScore(s, {drifting: true, speed: 500}, 5);
  assert.ok(s.score <= 18 * 0.1 * 1.6 + 1e-9);
  assert.equal(formatScore(12345), '12,345');
  assert.equal(formatScore(-3), '0');
  assert.equal(finalizeDriftScore(s).score, Math.round(s.score));
});
