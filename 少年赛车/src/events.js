// 轻量事件总线：跨模块只传事实事件，不传可变状态，避免模块间直接耦合。
export function createBus() {
  const listeners = new Map();
  return {
    on(type, fn) {
      if (typeof fn !== 'function') throw new TypeError('listener must be a function');
      const set = listeners.get(type) || new Set();
      set.add(fn); listeners.set(type, set);
      return () => set.delete(fn);
    },
    emit(type, payload) {
      const set = listeners.get(type);
      if (!set) return 0;
      let count = 0;
      for (const fn of [...set]) { fn(payload); count += 1; }
      return count;
    },
    count(type) { return listeners.get(type)?.size || 0; }
  };
}
export const bus = createBus();
