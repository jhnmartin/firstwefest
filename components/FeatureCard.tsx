import Image from "next/image";
import { Grain, ShapeLayer } from "@/components/ShapeOverlay";
import { cn } from "@/lib/utils";

export const PILLARS = ["event", "venue", "artist", "promoter"] as const;
export type Pillar = (typeof PILLARS)[number];

// Two-letter symbols for the pillars, in the style of the periodic table.
export const PILLAR_SYMBOLS: Record<Pillar, string> = {
  event: "Ev",
  venue: "Ve",
  artist: "Ar",
  promoter: "Pr",
};

export type FeatureCardItem = {
  pillar: Pillar;
  /** Name of the event, venue, artist or promoter. */
  name: string;
  /** Where it is, e.g. "Cleveland, OH". */
  location: string;
  /** Optional date, shown above the text block (events). */
  date?: string;
  /** Optional single line shown above the name row. */
  tagline?: string;
  /** Optional short block of text (two lines) beside the name. */
  description?: string;
  imageUrl: string;
};

/**
 * The card's vertical text, set up the bottom-left edge (reading bottom to
 * top): a tagline line, then the date above a two-line text block, followed
 * by the name and location. Every slot has a fixed size and is always rendered, so the
 * name and location stay put when the optional text is missing.
 *
 * The card draws this twice, at different depths, with identical layout:
 * "under" shows the text block and location (below the gradient stack, so its
 * colour washes over them) and "over" shows the tagline, name and date. The
 * other parts are kept invisible in each copy purely to hold the layout.
 */
function CardText({
  item,
  show,
}: {
  item: FeatureCardItem;
  show: "under" | "over";
}) {
  const under = show === "under" ? undefined : "invisible";
  const over = show === "over" ? undefined : "invisible";
  return (
    <div
      data-slot={`card-text-${show}`}
      className="absolute bottom-[5cqw] left-[5cqw] flex rotate-180 flex-col gap-[2cqw] text-[4.5cqw] leading-[1.15] font-light whitespace-nowrap text-white [text-shadow:0_0_3cqw_rgb(0_0_0/0.65),0_0_0.6cqw_rgb(0_0_0/0.5)] [writing-mode:vertical-rl]"
    >
      <p className={cn("[block-size:5.2cqw] opacity-70", over)}>
        {item.tagline}
      </p>
      <div className="flex gap-[3cqw]">
        <div className="flex flex-col gap-[0.6cqw]">
          <p
            className={cn(
              "[block-size:5.5cqw] text-[5.5cqw] leading-none tabular-nums",
              over,
            )}
          >
            {item.date}
          </p>
          <p
            className={cn(
              "[block-size:10.4cqw] [inline-size:27cqw] overflow-hidden whitespace-normal",
              under,
            )}
          >
            {item.description}
          </p>
        </div>
        <div className="flex flex-col gap-[1.5cqw]">
          <h3
            className={cn(
              "font-heading text-[9cqw] leading-none font-bold uppercase",
              over,
            )}
          >
            {item.name}
          </h3>
          <p className={cn("text-[5.5cqw] leading-none font-semibold", under)}>
            {item.location}
          </p>
        </div>
      </div>
    </div>
  );
}

// Feature card for one piece of curated content. Every post features one of
// the four pillars: an event, a venue, an artist or a promoter.
//
// Layers, back to front:
//   1. the image
//   2. dark text backdrop (mirrored polygon, left)
//   3. text block and location
//   4. gradient stack (dark base polygon bottom right + coloured copies)
//   5. tagline, name and date
//   6. pillar symbol, inverting whatever is behind it
//   7. grain over everything
export function FeatureCard({
  item,
  seed,
  preload = false,
}: {
  item: FeatureCardItem;
  /** Seed for the generated overlay shapes, e.g. the post's id. */
  seed: string;
  preload?: boolean;
}) {
  return (
    <article
      data-pillar={item.pillar}
      className="@container relative isolate aspect-[9/16] w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border"
    >
      <Image
        src={item.imageUrl}
        alt={`${item.name}, ${item.location}`}
        fill
        unoptimized
        preload={preload}
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
        className="object-cover"
      />
      <ShapeLayer seed={seed} layer="backdrop" />
      <CardText item={item} show="under" />
      <ShapeLayer seed={seed} layer="gradient" />
      <CardText item={item} show="over" />
      <p
        data-slot="card-symbol"
        aria-label={item.pillar}
        className="absolute right-[5cqw] bottom-[3cqw] font-heading text-[48cqw] leading-none font-bold tracking-tighter text-white mix-blend-difference"
      >
        {PILLAR_SYMBOLS[item.pillar]}
      </p>
      <Grain />
    </article>
  );
}
