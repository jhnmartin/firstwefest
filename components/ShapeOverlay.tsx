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

type ShapeLayerProps = {
  seed: string;
  /** Blur radius in overlay units (the overlay is 900 wide). */
  blur?: number;
  /** Opacity of the shapes, so the image shows through (0 to 1). */
  opacity?: number;
  className?: string;
} & ShapeOverlayOptions;

/**
 * One blurred layer of the card overlay, generated from `seed` (the same seed
 * always draws the same shapes):
 *
 * - "backdrop": a dark copy of the base polygon, mirrored onto the left, to
 *   sit behind the card's text.
 * - "gradient": the base polygon bottom right with its coloured copies behind
 *   it. Each copy is its own <g data-layer>, ready to animate individually.
 *
 * They are separate so a card can put content between them.
 */
export function ShapeLayer({
  seed,
  layer,
  blur = 70,
  opacity = 0.9,
  className,
  ...options
}: ShapeLayerProps & { layer: "backdrop" | "gradient" }) {
  // Run the shape far enough past the edges that the blur cannot fade them.
  const spec = createShapeOverlay(seed, { bleed: blur * 3, ...options });
  const filterId = `shape-blur-${layer}-${seed.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const pad = blur * 3;

  return (
    <svg
      aria-hidden="true"
      data-slot={`shape-${layer}`}
      viewBox={`0 0 ${OVERLAY_WIDTH} ${OVERLAY_HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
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
        {layer === "backdrop" ? (
          <path
            d={spec.path}
            transform={spec.textBackdropTransform}
            className="fill-card"
          />
        ) : (
          spec.layers.map((shape, i) => (
            <g key={i} data-layer={shape.color === null ? "base" : i}>
              <path
                d={spec.path}
                transform={`translate(${shape.dx} ${shape.dy})`}
                className={shape.color === null ? "fill-card" : undefined}
                fill={shape.color ?? undefined}
              />
            </g>
          ))
        )}
      </g>
    </svg>
  );
}

/** Static grain across the whole card. Put it above everything else. */
export function Grain({
  strength = 0.28,
  className,
}: {
  /** 0 turns it off, 1 is full. */
  strength?: number;
  className?: string;
}) {
  if (strength <= 0) return null;
  return (
    <div
      aria-hidden="true"
      data-slot="grain"
      className={cn("pointer-events-none absolute inset-0", className)}
      style={{ backgroundImage: GRAIN_TILE, opacity: strength }}
    />
  );
}

/**
 * The whole overlay in one piece: text backdrop, gradient stack and grain.
 * Use the separate ShapeLayer and Grain parts when content has to sit between
 * the layers, as FeatureCard does.
 */
export function ShapeOverlay({
  grain = 0.28,
  textBackdrop = true,
  ...props
}: ShapeLayerProps & {
  /** Strength of the grain over the whole card (0 turns it off, 1 is full). */
  grain?: number;
  /** Draw a dark, mirrored copy of the shape on the left, behind the text. */
  textBackdrop?: boolean;
}) {
  return (
    <>
      {textBackdrop ? <ShapeLayer layer="backdrop" {...props} /> : null}
      <ShapeLayer layer="gradient" {...props} />
      <Grain strength={grain} />
    </>
  );
}
