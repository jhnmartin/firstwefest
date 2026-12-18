import Image from "next/image";
import type { ReactNode } from "react";

export const PILLARS = ["event", "venue", "artist", "promoter"] as const;
export type Pillar = (typeof PILLARS)[number];

export type FeatureCardItem = {
  pillar: Pillar;
  title: string;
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
      className="relative aspect-[9/16] w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border"
    >
      <Image
        src={item.imageUrl}
        alt={item.title}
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
    </article>
  );
}
