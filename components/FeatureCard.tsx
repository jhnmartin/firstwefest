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
      {/* Name and location, set vertically up the bottom-left edge (reading
          bottom to top). This sits over the bare photo, where inverting text
          turns unreadable on mid-tones, so it is white with a soft shadow. */}
      <div className="absolute bottom-[5cqw] left-[5cqw] flex rotate-180 flex-col gap-[1.5cqw] whitespace-nowrap text-white [text-shadow:0_0_3cqw_rgb(0_0_0/0.65),0_0_0.6cqw_rgb(0_0_0/0.5)] [writing-mode:vertical-rl]">
        <h3 className="font-heading text-[9cqw] leading-none font-bold uppercase">
          {item.name}
        </h3>
        <p className="text-[5.5cqw] leading-none font-semibold">
          {item.location}
        </p>
      </div>
      {/* Oversized pillar symbol. Difference blending inverts whatever is
          behind it, so it stays legible on any image or overlay colour. */}
      <p
        aria-label={item.pillar}
        className="absolute right-[5cqw] bottom-[3cqw] font-heading text-[40cqw] leading-none font-bold tracking-tighter text-white mix-blend-difference"
      >
        {PILLAR_SYMBOLS[item.pillar]}
      </p>
    </article>
  );
}
