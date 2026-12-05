export const STAGGER = 0.08;
export const EXIT_DURATION = 520;
export const MOBILE_CABLE_COUNT = 32;

/** Ease-out with a small overshoot; starts above its support and settles exactly. */
export function dropOffset(time: number, index: number, mobile: boolean) {
  const duration = mobile ? 0.38 : 0.65;
  const p = Math.max(0, Math.min(1, (time - index * STAGGER * (mobile ? 0.45 : 1)) / duration));
  const q = p - 1;
  return -(2.05 * q * q * q + 1.05 * q * q) * (mobile ? 2 : 3.8);
}

export function activateTouch(armed: string | null, selected: string) {
  return armed === selected ? "navigate" : "preview";
}
