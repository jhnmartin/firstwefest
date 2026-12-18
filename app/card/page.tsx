import type { Metadata } from "next";
import { FeatureCard, type FeatureCardItem } from "@/components/FeatureCard";

export const metadata: Metadata = {
  title: "Feature card test — FirstWeFest",
  robots: { index: false },
};

const WHITE_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='9' height='16'%3E%3Crect width='9' height='16' fill='white'/%3E%3C/svg%3E";

// One dummy card per content pillar, for designing the feature card. The
// promoter card has no optional text, to show that name and location hold
// their position without it.
const DUMMY_ITEMS: FeatureCardItem[] = [
  {
    pillar: "event",
    name: "Event Name",
    location: "Cleveland, OH",
    date: "12.01.27",
    tagline: "Featuring this dj and that dj, tickets on sale now.",
    description: "Featuring this dj and that dj, tickets on sale now.",
    imageUrl: "https://picsum.photos/seed/firstwefest-event/1080/1920",
  },
  {
    pillar: "venue",
    name: "Venue Name",
    location: "Austin, TX",
    tagline: "Two rooms, one rooftop, open late every weekend.",
    description: "Warehouse club with a big system and a rooftop bar.",
    imageUrl: "https://picsum.photos/seed/firstwefest-venue/1080/1920",
  },
  {
    pillar: "artist",
    name: "Artist Name",
    location: "Denver, CO",
    tagline: "On tour this winter with new music out now.",
    description: "Melodic house and techno, playing all night long.",
    // Pure white image: the worst case for white text.
    imageUrl: WHITE_IMAGE,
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
            <FeatureCard item={item} seed={`dummy-${item.pillar}`} preload />
          </li>
        ))}
      </ul>
    </main>
  );
}
