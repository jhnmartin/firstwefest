"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { EventGrid } from "@/components/EventGrid";

const SKELETON_CELLS = Array.from({ length: 8 }, (_, i) => i);

export function LiveEventGrid() {
  const events = useQuery(api.events.list);

  if (events === undefined) {
    return (
      <ul
        aria-busy="true"
        aria-label="Loading events"
        className="grid grid-cols-2 gap-px bg-white/10 md:grid-cols-4"
      >
        {SKELETON_CELLS.map((i) => (
          <li key={i} className="aspect-[4/5] bg-neutral-950">
            <div className="h-full w-full animate-pulse bg-neutral-900" />
          </li>
        ))}
      </ul>
    );
  }

  if (events.length === 0) {
    return (
      <p className="px-5 py-16 font-mono text-xs uppercase tracking-widest text-neutral-500 md:px-8">
        No events yet. Check back soon.
      </p>
    );
  }

  return (
    <EventGrid
      events={events.map(({ _id, ...event }) => ({ id: _id, ...event }))}
    />
  );
}
