import {
  OVERLAY_HEIGHT,
  OVERLAY_WIDTH,
  createShapeOverlay,
  type ShapeOverlayOptions,
} from "@/lib/shape-overlay";
import { cn } from "@/lib/utils";

// Fine static grain: one small noise tile, generated once by the browser and
// repeated across the card.
const GRAIN_TILE = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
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
  opacity = 0.85,
  grain = true,
  className,
  ...options
}: {
  seed: string;
  /** Blur radius in overlay units (the overlay is 900 wide). */
  blur?: number;
  /** Opacity of the shapes, so the image shows through (0 to 1). */
  opacity?: number;
  grain?: boolean;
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
      {grain ? (
        <div
          className="absolute inset-0 opacity-30 mix-blend-overlay"
          style={{ backgroundImage: GRAIN_TILE }}
        />
      ) : null}
    </div>
  );
}
