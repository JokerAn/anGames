// 漂移计分：纯函数，便于在 node 测试里复核，不依赖渲染或 DOM。
const TIER_POINTS = [0, 60, 140, 260];
const TIER_NAMES = ['', '蓝焰', '金焰', '紫焰'];
const IDLE_RESET = 2.5;

export function createDriftScore() {
  return {score: 0, combo: 0, multiplier: 1, best: 0, idle: 0, active: false, lastGain: 0, lastTier: 0, lastName: ''};
}

export function multiplierFor(combo) {
  return Math.min(5, 1 + Math.max(0, combo) * 0.25);
}

// sample: {drifting, tier, speed, crashed}; dt 单位秒，最大 0.1 防止后台切回跳分。
export function stepDriftScore(state, sample, dt) {
  const d = Math.max(0, Math.min(0.1, Number(dt) || 0));
  const crashed = !!sample.crashed;
  const drifting = !!sample.drifting && !crashed;
  if (drifting) {
    state.idle = 0;
    state.active = true;
    const speedFactor = Math.min(1.6, Math.max(0.2, (Number(sample.speed) || 0) / 90));
    state.score += 18 * d * speedFactor * state.multiplier;
    if (state.score > state.best) state.best = state.score;
    return state;
  }
  state.idle += d;
  if (state.active) {
    const tier = Math.max(0, Math.min(3, Math.floor(Number(sample.tier) || 0)));
    if (!crashed && tier > 0) {
      const gain = TIER_POINTS[tier] * state.multiplier;
      state.score += gain;
      state.combo += 1;
      state.lastGain = gain;
      state.lastTier = tier;
      state.lastName = TIER_NAMES[tier];
    } else if (crashed) {
      state.combo = 0;
      state.lastGain = 0;
    }
    state.active = false;
    state.multiplier = multiplierFor(state.combo);
    if (state.score > state.best) state.best = state.score;
  }
  if (state.idle > IDLE_RESET && state.combo > 0) {
    state.combo = 0;
    state.multiplier = 1;
  }
  return state;
}

export function formatScore(value) {
  const n = Math.max(0, Math.round(Number(value) || 0));
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function finalizeDriftScore(state) {
  return {score: Math.round(state.score), best: Math.round(state.best), combo: state.combo};
}
