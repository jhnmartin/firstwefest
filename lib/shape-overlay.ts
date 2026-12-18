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
};

export type ShapeOverlayOptions = {
  /** Number of coloured copies behind the base shape. */
  colorLayers?: number;
  /** Colours to use instead of random ones, back to front. */
  palette?: string[];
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
 * An irregular polygon: `sides` points spread around a centre, each with a
 * jittered angle and distance so no two shapes look alike.
 */
export function organicPolygon(
  random: () => number,
  sides: number,
  center: Point,
  radius: number,
): Point[] {
  const step = (Math.PI * 2) / sides;
  const start = random() * Math.PI * 2;
  return Array.from({ length: sides }, (_, i) => {
    const angle = start + i * step + between(random, -0.3, 0.3) * step;
    const r = radius * between(random, 0.75, 1.15);
    return {
      x: round(center.x + Math.cos(angle) * r),
      y: round(center.y + Math.sin(angle) * r),
    };
  });
}

function toPath(points: Point[]): string {
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ") + " Z";
}

export function createShapeOverlay(
  seed: string,
  { colorLayers = 3, palette }: ShapeOverlayOptions = {},
): ShapeOverlaySpec {
  const random = createRandom(seed);
  const sides = 5 + Math.floor(random() * 3); // 5, 6 or 7

  // Base shape: pinned bottom right and pushed past the right and bottom edges.
  const center = {
    x: OVERLAY_WIDTH * between(random, 0.68, 0.8),
    y: OVERLAY_HEIGHT * between(random, 0.8, 0.9),
  };
  const path = toPath(
    organicPolygon(random, sides, center, OVERLAY_WIDTH * between(random, 0.62, 0.72)),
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

  return { path, sides, layers: [...colored, { dx: 0, dy: 0, color: null }] };
}
