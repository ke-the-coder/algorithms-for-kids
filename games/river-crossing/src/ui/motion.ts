/**
 * Timing helpers, and the one switch that turns decoration off.
 *
 * When the visitor has asked for reduced motion, pieces still move to their
 * new places (so the state change is visible) but quickly and in a straight
 * line, and everything that only decorates (idle loops, hops, confetti fall,
 * wakes) is skipped. The stylesheet does its half through `html.calm`.
 */

const query = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

export const motion = {
  calm: query?.matches ?? false,
};

function apply(): void {
  document.documentElement.classList.toggle('calm', motion.calm);
}

export function watchMotionPreference(onChange: () => void): void {
  apply();
  query?.addEventListener('change', (event) => {
    motion.calm = event.matches;
    apply();
    onChange();
  });
}

/** A duration for a move that changes state: shortened when motion is reduced. */
export function ms(full: number): number {
  return motion.calm ? Math.min(full, 160) : full;
}

export function wait(duration: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, Math.max(0, duration)));
}

/** Resolves when an animation ends, however it ends. */
export function done(animation: Animation | null | undefined): Promise<void> {
  if (!animation) return Promise.resolve();
  return animation.finished.then(
    () => undefined,
    () => undefined,
  );
}

export function animate(
  node: Element,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null {
  if (typeof node.animate !== 'function') return null;
  return node.animate(keyframes, options);
}
