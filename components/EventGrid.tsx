import Image from "next/image";
import type { EventItem } from "@/lib/events";

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function EventGrid({ events }: { events: EventItem[] }) {
  return (
    <ul className="grid grid-cols-2 gap-px bg-white/10 md:grid-cols-4">
      {events.map((event, i) => (
        <li
          key={event.id}
          className="group relative aspect-[4/5] overflow-hidden bg-neutral-900"
        >
          <Image
            src={event.imageUrl}
            alt={`${event.title} at ${event.venue}, ${event.city}`}
            fill
            unoptimized
            priority={i < 4}
            sizes="(min-width: 768px) 25vw, 50vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-3 md:p-5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-lime-300 md:text-xs">
              {formatDate(event.date)} · {event.genre}
            </p>
            <h2 className="mt-1 font-display text-lg uppercase leading-none md:text-2xl">
              {event.title}
            </h2>
            <p className="mt-1 text-xs text-neutral-300 md:text-sm">
              {event.venue} · {event.city}, {event.state}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
