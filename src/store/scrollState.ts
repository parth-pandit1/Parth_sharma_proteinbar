// Mutable scroll & transition state read inside R3F useFrame at 60fps
// without triggering React re-renders during scroll.

export const scrollState = {
  /** 0 in Hero, transitions 0 -> 1 entering Inside */
  heroToInside: 0,
  /** 0 -> 1 across the pinned Inside section (4 steps) */
  insideProgress: 0,
  /** 0 -> 1 as Inside exits upward into Shop */
  insideExit: 0,
  /** Overall canvas visibility opacity (1 in Flavors/Inside, 0 in Shop/Range) */
  canvasOpacity: 1,
  /** Continuous virtual index for Carousel3D so wrapping 0<->4 never snaps */
  carouselTargetFloat: 1, // matches initial Berry Oat index 1
  /** Hovered slot offset (-3..3) in Hero, null when none */
  hoveredOffset: null as number | null,
  /** Pointer normalized coordinates (-1..1) */
  pointerX: 0,
  pointerY: 0,
  /** Whether viewport is compact (< 900px) */
  isMobile: false,
};
