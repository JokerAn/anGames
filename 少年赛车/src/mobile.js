// 移动端外壳：全屏、横屏锁定、屏幕唤醒、触觉反馈与旋转自动暂停。
// 全部是渐进增强：桌面浏览器或权限被拒时静默降级，不影响比赛逻辑。
export function isCoarsePointer(win = globalThis) {
  try { return win.matchMedia?.('(pointer:coarse)')?.matches === true; } catch { return false; }
}

export function shouldAutoPause(previous, next, active) {
  return !!active && previous !== next && (previous === 'portrait' || previous === 'landscape');
}

function readOrientation(win = globalThis) {
  try {
    if (win.matchMedia?.('(orientation:portrait)')?.matches) return 'portrait';
    if (win.matchMedia?.('(orientation:landscape)')?.matches) return 'landscape';
  } catch {}
  return 'unknown';
}

export function createMobileShell({win = globalThis, doc = globalThis.document} = {}) {
  let wakeLock = null;
  let lastOrientation = readOrientation(win);
  let onPause = null;
  let listening = false;

  const vibrate = (pattern) => {
    try { win.navigator?.vibrate?.(pattern); } catch {}
  };

  async function requestWakeLock() {
    if (!win.navigator?.wakeLock?.request) return false;
    try { wakeLock = await win.navigator.wakeLock.request('screen'); return true; } catch { return false; }
  }

  async function releaseWakeLock() {
    try { await wakeLock?.release?.(); } catch {}
    wakeLock = null;
  }

  async function enterRace(options = {}) {
    onPause = typeof options.onPause === 'function' ? options.onPause : null;
    if (!listening && win.addEventListener) {
      const handler = () => {
        const next = readOrientation(win);
        if (shouldAutoPause(lastOrientation, next, !!onPause)) onPause();
        lastOrientation = next;
      };
      win.addEventListener('orientationchange', handler, {passive: true});
      try { win.matchMedia?.('(orientation: portrait)')?.addEventListener?.('change', handler); } catch {}
      const visibility = () => { if (doc?.visibilityState === 'visible' && !wakeLock) requestWakeLock(); };
      doc?.addEventListener?.('visibilitychange', visibility);
      listening = true;
    }
    // 全屏与横屏锁定都要求用户手势；失败不阻断比赛。
    try { if (doc?.documentElement?.requestFullscreen && !doc.fullscreenElement) await doc.documentElement.requestFullscreen({navigationUI: 'hide'}); } catch {}
    try { await win.screen?.orientation?.lock?.('landscape'); } catch {}
    await requestWakeLock();
    return {coarse: isCoarsePointer(win)};
  }

  async function leaveRace() {
    onPause = null;
    await releaseWakeLock();
    try { if (doc?.fullscreenElement) await doc.exitFullscreen(); } catch {}
    try { win.screen?.orientation?.unlock?.(); } catch {}
  }

  return {enterRace, leaveRace, vibrate, isCoarse: () => isCoarsePointer(win), orientation: () => readOrientation(win)};
}
