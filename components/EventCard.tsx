import Image from "next/image";

export type EventCardEvent = {
  title: string;
  imageUrl: string;
};

// Feature card for a single event. Image only for now (9:16); the remaining
// event information is added once its design is settled.
export function EventCard({ event }: { event: EventCardEvent }) {
  return (
    <article className="relative aspect-[9/16] w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border">
      <Image
        src={event.imageUrl}
        alt={event.title}
        fill
        unoptimized
        preload
        sizes="(min-width: 640px) 24rem, 100vw"
        className="object-cover"
      />
    </article>
  );
}
