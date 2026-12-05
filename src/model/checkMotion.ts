// The tap on the circle (1.2, chosen by Liza from the «Нажатие на кружок» page): the circle sinks
// under the finger; on release a dark disc grows from the middle, the tick draws itself, the
// circle pops, two soft rings spread out and fade; then the card is gathered away (a slight lift,
// then smaller and gone) and leaves the board. Timings in ms; checked in tests/layout.test.ts.
export const CHECK_MOTION = {
  sink: 0.84, // circle size under the finger
  pop: 1.2, // how big it pops
  popMs: 180,
  drawDelay: 110,
  drawMs: 280,
  waveScale: 2.4, // rings spread to 2.4× the circle
  waveMs: 600,
  wave2Delay: 110,
  leaveDelay: 720, // the card starts leaving
  leaveMs: 420,
} as const;

/** When the board takes the card off: right after it has gone. */
export const COMPLETE_DELAY = CHECK_MOTION.leaveDelay + CHECK_MOTION.leaveMs + 10;

/** The card while it leaves (fade goes 1 → 0): a little lift first, then smaller, lower and gone. */
export const LEAVE = {
  input: [0, 0.75, 1],
  opacity: [0, 1, 1],
  scale: [0.9, 1.015, 1],
  translateY: [10, -4, 0],
};
