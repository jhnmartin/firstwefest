import Image from "next/image";
import type { ReactNode } from "react";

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
  /** Optional date, shown after the name (events). */
  date?: string;
  /** Optional single line shown above the name row. */
  tagline?: string;
  /** Optional short block of text (three or four lines) beside the name. */
  description?: string;
  imageUrl: string;
  /** Optional transparent 9:16 artwork laid directly over the image. */
  overlayUrl?: string;
};

// Feature card for one piece of curated content. Every post features one of
// the four pillars: an event, a venue, an artist or a promoter. Image only for
// now (9:16); the remaining information is added once its design is settled.
export function FeatureCard({
  item,
  preload = false,
  children,
}: {
  item: FeatureCardItem;
  preload?: boolean;
  /** Layers drawn over the image, such as a ShapeOverlay. */
  children?: ReactNode;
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
      {item.overlayUrl ? (
        <Image
          src={item.overlayUrl}
          alt=""
          fill
          unoptimized
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
      ) : null}
      {children}
      {/* Text set vertically up the bottom-left edge (reading bottom to top):
          a tagline line, then a text block followed by the name (with date)
          and location. Every slot has a fixed size and is always rendered, so
          the name and location stay put when the optional text is missing.
          White with a soft shadow; the overlay's text backdrop keeps something
          dark behind it. */}
      <div className="absolute bottom-[5cqw] left-[5cqw] flex rotate-180 flex-col gap-[2cqw] text-[4.5cqw] leading-[1.15] font-light whitespace-nowrap text-white [text-shadow:0_0_3cqw_rgb(0_0_0/0.65),0_0_0.6cqw_rgb(0_0_0/0.5)] [writing-mode:vertical-rl]">
        <p data-slot="card-tagline" className="[block-size:5.2cqw] opacity-70">
          {item.tagline}
        </p>
        <div className="flex gap-[3cqw]">
          <p
            data-slot="card-description"
            className="[block-size:16cqw] [inline-size:27cqw] overflow-hidden whitespace-normal"
          >
            {item.description}
          </p>
          <div className="flex flex-col gap-[1.5cqw]">
            <h3 className="flex items-baseline gap-[2.5cqw] font-heading text-[9cqw] leading-none font-bold uppercase">
              {item.name}
              <span
                data-slot="card-date"
                className="[inline-size:22cqw] text-[5.5cqw] font-light tabular-nums"
              >
                {item.date}
              </span>
            </h3>
            <p className="text-[5.5cqw] leading-none font-semibold">
              {item.location}
            </p>
          </div>
        </div>
      </div>
      {/* Oversized pillar symbol. Difference blending inverts whatever is
          behind it, so it stays legible on any image or overlay colour. */}
      <p
        aria-label={item.pillar}
        className="absolute right-[5cqw] bottom-[3cqw] font-heading text-[48cqw] leading-none font-bold tracking-tighter text-white mix-blend-difference"
      >
        {PILLAR_SYMBOLS[item.pillar]}
      </p>
    </article>
  );
}
