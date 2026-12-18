import type { Metadata } from "next";
import { EventCard, type EventCardEvent } from "@/components/EventCard";

export const metadata: Metadata = {
  title: "Feature card test — FirstWeFest",
  robots: { index: false },
};

// Single dummy event for designing the feature card.
const DUMMY_EVENT: EventCardEvent = {
  title: "Dummy event",
  imageUrl: "https://picsum.photos/seed/firstwefest-card/1080/1920",
};

export default function CardTestPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm">
        <EventCard event={DUMMY_EVENT} />
      </div>
    </main>
  );
}
