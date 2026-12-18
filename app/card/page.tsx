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
    name: "Event Name",
    location: "Cleveland, OH",
    imageUrl: "https://picsum.photos/seed/firstwefest-event/1080/1920",
  },
  {
    pillar: "venue",
    name: "Venue Name",
    location: "Austin, TX",
    imageUrl: "https://picsum.photos/seed/firstwefest-venue/1080/1920",
  },
  {
    pillar: "artist",
    name: "Artist Name",
    location: "Denver, CO",
    imageUrl: "https://picsum.photos/seed/firstwefest-artist/1080/1920",
  },
  {
    pillar: "promoter",
    name: "Promoter Name",
    location: "Miami, FL",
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
              <ShapeOverlay seed={`dummy-${item.pillar}`} />
            </FeatureCard>
          </li>
        ))}
      </ul>
    </main>
  );
}
