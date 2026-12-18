import {
  OVERLAY_HEIGHT,
  OVERLAY_WIDTH,
  createShapeOverlay,
  type ShapeOverlayOptions,
} from "@/lib/shape-overlay";
import { cn } from "@/lib/utils";

// Static grain: one small high-contrast noise tile, generated once by the
// browser and repeated across the card. It is drawn as plain grey speckle, so
// it shows on dark areas as well as on colour and bright parts of the image.
const GRAIN_TILE = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/><feComponentTransfer><feFuncR type='linear' slope='2.4' intercept='-0.7'/><feFuncG type='linear' slope='2.4' intercept='-0.7'/><feFuncB type='linear' slope='2.4' intercept='-0.7'/><feFuncA type='linear' slope='0' intercept='1'/></feComponentTransfer></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
)}")`;

/**
 * Blurred stack of organic polygons with a grain finish, laid over a 9:16
 * card image. The shapes are generated from `seed`, so the same seed always
 * draws the same overlay. Each layer is its own <g data-layer>, ready to be
 * animated individually later.
 */
export function ShapeOverlay({
  seed,
  blur = 70,
  opacity = 0.9,
  grain = 0.28,
  textBackdrop = true,
  className,
  ...options
}: {
  seed: string;
  /** Blur radius in overlay units (the overlay is 900 wide). */
  blur?: number;
  /** Opacity of the shapes, so the image shows through (0 to 1). */
  opacity?: number;
  /** Strength of the grain over the whole card (0 turns it off, 1 is full). */
  grain?: number;
  /** Draw a dark, mirrored copy of the shape on the left, behind the text. */
  textBackdrop?: boolean;
  className?: string;
} & ShapeOverlayOptions) {
  // Run the shape far enough past the edges that the blur cannot fade them.
  const spec = createShapeOverlay(seed, { bleed: blur * 3, ...options });
  const filterId = `shape-blur-${seed.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const pad = blur * 3;

  return (
    <div
      aria-hidden="true"
      data-slot="shape-overlay"
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      <svg
        viewBox={`0 0 ${OVERLAY_WIDTH} ${OVERLAY_HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        <defs>
          <filter
            id={filterId}
            filterUnits="userSpaceOnUse"
            x={-pad}
            y={-pad}
            width={OVERLAY_WIDTH + pad * 2}
            height={OVERLAY_HEIGHT + pad * 2}
          >
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        </defs>
        <g filter={`url(#${filterId})`} opacity={opacity}>
          {textBackdrop ? (
            <g data-layer="text-backdrop">
              <path
                d={spec.path}
                transform={spec.textBackdropTransform}
                className="fill-card"
              />
            </g>
          ) : null}
          {spec.layers.map((layer, i) => (
            <g key={i} data-layer={layer.color === null ? "base" : i}>
              <path
                d={spec.path}
                transform={`translate(${layer.dx} ${layer.dy})`}
                className={layer.color === null ? "fill-card" : undefined}
                fill={layer.color ?? undefined}
              />
            </g>
          ))}
        </g>
      </svg>
      {grain > 0 ? (
        <div
          data-slot="shape-overlay-grain"
          className="absolute inset-0"
          style={{ backgroundImage: GRAIN_TILE, opacity: grain }}
        />
      ) : null}
    </div>
  );
}
