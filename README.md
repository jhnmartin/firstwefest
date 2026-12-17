# FirstWeFest

EDM and nightlife events for every US city, curated weekly. Next.js (App Router) + Convex.

## Setup

```bash
npm install
npm run dev
```

The landing page currently renders placeholder events from `lib/events.ts`; no Convex deployment is needed yet.

When moving to Convex: run `npx convex dev`, then `npx convex run seed:run`, wrap the app in `ConvexClientProvider` (`app/layout.tsx`) and read `api.events.list` in the grid.

## Layout

- `app/page.tsx` — landing page
- `components/EventGrid.tsx` — event image grid
- `lib/events.ts` — 16 placeholder events (picsum images)
- `convex/` — `events` schema, `events.list` query and seed, not yet wired to the page
