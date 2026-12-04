// Cubic bezier equivalents of the GSAP curves used in the V3 prototype.
export const EXPO_OUT = [0.16, 1, 0.3, 1]
export const POWER_IN = [0.55, 0.085, 0.68, 0.53]

// Opens and closes a block by height, for forms and rows that appear in place.
export const collapse = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1, transition: { duration: 0.55, ease: EXPO_OUT } },
  exit: { height: 0, opacity: 0, transition: { duration: 0.35, ease: POWER_IN } },
  style: { overflow: 'hidden' },
}
