import type { Metadata } from "next";
import { FeatureCard, type FeatureCardItem } from "@/components/FeatureCard";
import { ShapeOverlay } from "@/components/ShapeOverlay";

export const metadata: Metadata = {
  title: "Feature card test — FirstWeFest",
  robots: { index: false },
};

// One dummy card per content pillar, for designing the feature card.
const DUMMY_ITEMS: FeatureCardItem[] = [
  {
    pillar: "event",
    title: "Dummy event",
    imageUrl: "https://picsum.photos/seed/firstwefest-event/1080/1920",
    overlayUrl: "/overlays/event-01.webp",
  },
  {
    pillar: "venue",
    title: "Dummy venue",
    imageUrl: "https://picsum.photos/seed/firstwefest-venue/1080/1920",
  },
  {
    pillar: "artist",
    title: "Dummy artist",
    imageUrl: "https://picsum.photos/seed/firstwefest-artist/1080/1920",
  },
  {
    pillar: "promoter",
    title: "Dummy promoter",
    imageUrl: "https://picsum.photos/seed/firstwefest-promoter/1080/1920",
  },
];

export default function CardTestPage() {
  return (
    <main className="flex-1 px-5 py-8 md:px-8">
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {DUMMY_ITEMS.map((item) => (
          <li key={item.pillar} className="flex flex-col gap-3">
            <h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              {item.pillar}
            </h2>
            <FeatureCard item={item} preload>
              {item.overlayUrl ? null : (
                <ShapeOverlay seed={`dummy-${item.pillar}`} />
              )}
            </FeatureCard>
          </li>
        ))}
      </ul>
    </main>
  );
}
