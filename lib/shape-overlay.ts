// Deterministic geometry and colour for the blurred-shape card overlay.
// Everything derives from a seed string, so a given post always gets the same
// overlay on the server and in the browser (no Math.random at render time).

/** Drawing space of the overlay: a 9:16 card. */
export const OVERLAY_WIDTH = 900;
export const OVERLAY_HEIGHT = 1600;

export type Point = { x: number; y: number };

export type OverlayLayer = {
  /** Offset of this copy of the shape from the base position. */
  dx: number;
  dy: number;
  /** CSS colour. `null` means the base layer, drawn in the theme's zinc 900. */
  color: string | null;
};

export type ShapeOverlaySpec = {
  /** SVG path data for the organic polygon, in overlay coordinates. */
  path: string;
  sides: number;
  /** Back to front. The last layer is the base shape. */
  layers: OverlayLayer[];
  /**
   * SVG transform that mirrors the base shape onto the left edge, to sit
   * behind the card's text. Drawn in zinc 900, behind every other layer.
   */
  textBackdropTransform: string;
};

export type ShapeOverlayOptions = {
  /** Number of coloured copies behind the base shape. */
  colorLayers?: number;
  /** Colours to use instead of random ones, back to front. */
  palette?: string[];
  /** Share of the card's width and height the base shape covers (0 to 1). */
  coverage?: number;
  /** How far the base shape runs past the right and bottom edges. */
  bleed?: number;
};

// FNV-1a string hash, used to turn a seed string into a 32-bit number.
function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: small seeded pseudo-random generator returning values in [0, 1). */
export function createRandom(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function between(random: () => number, min: number, max: number): number {
  return min + random() * (max - min);
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * An irregular polygon anchored in the bottom-right corner.
 *
 * One vertex sits on the corner itself; the others fan out along an arc from
 * the bottom edge round to the right edge, each with a jittered angle and
 * distance. The result is then stretched so its bounding box is exactly
 * `width` x `height`, which makes every shape cover the same footprint while
 * still looking different.
 */
export function cornerPolygon(
  random: () => number,
  sides: number,
  corner: Point,
  width: number,
  height: number,
): Point[] {
  const arcPoints = sides - 1;
  const step = Math.PI / 2 / (arcPoints - 1);
  // Offsets from the corner, pointing left (x) and up (y).
  const offsets = Array.from({ length: arcPoints }, (_, i) => {
    const isEnd = i === 0 || i === arcPoints - 1;
    const angle = i * step + (isEnd ? 0 : between(random, -0.25, 0.25) * step);
    const reach = isEnd ? between(random, 0.8, 1) : between(random, 0.95, 1.3);
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
  });
  const maxX = Math.max(...offsets.map((o) => o.x));
  const maxY = Math.max(...offsets.map((o) => o.y));
  return [
    corner,
    ...offsets.map((o) => ({
      x: round(corner.x - (o.x / maxX) * width),
      y: round(corner.y - (o.y / maxY) * height),
    })),
  ];
}

function toPath(points: Point[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ") + " Z";
}

export function createShapeOverlay(
  seed: string,
  { colorLayers = 3, palette, coverage = 0.6, bleed = 200 }: ShapeOverlayOptions = {},
): ShapeOverlaySpec {
  const random = createRandom(seed);
  const sides = 5 + Math.floor(random() * 3); // 5, 6 or 7

  // Base shape: covers the bottom-right `coverage` of the card (60% of its
  // width and height by default). It runs `bleed` past the right and bottom
  // edges so the blur only softens the top and left sides.
  const path = toPath(
    cornerPolygon(
      random,
      sides,
      { x: OVERLAY_WIDTH + bleed, y: OVERLAY_HEIGHT + bleed },
      OVERLAY_WIDTH * coverage + bleed,
      OVERLAY_HEIGHT * coverage + bleed,
    ),
  );

  // Coloured copies: each one sits further up than the last, nudged left or
  // right at random. Built nearest-first, then reversed to draw back to front.
  const startHue = random() * 360;
  const colored: OverlayLayer[] = [];
  let dy = 0;
  for (let i = 0; i < colorLayers; i++) {
    dy -= OVERLAY_HEIGHT * between(random, 0.07, 0.11);
    const hue = (startHue + i * between(random, 70, 150)) % 360;
    colored.push({
      dx: round(OVERLAY_WIDTH * between(random, -0.16, 0.1)),
      dy: round(dy),
      color: `oklch(0.68 0.16 ${Math.round(hue)})`,
    });
  }
  colored.reverse();
  if (palette) {
    colored.forEach((layer, i) => {
      layer.color = palette[i % palette.length];
    });
  }

  // Text backdrop: the same shape flipped left to right, pulled partly off the
  // left edge and raised towards the middle, so white text always has
  // something dark behind it, even on a pure white image.
  const textBackdropTransform = `translate(${round(OVERLAY_WIDTH * 0.78)} ${round(-OVERLAY_HEIGHT * 0.12)}) scale(-1 1)`;

  return {
    path,
    sides,
    layers: [...colored, { dx: 0, dy: 0, color: null }],
    textBackdropTransform,
  };
}
