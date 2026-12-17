import { internalMutation } from "./_generated/server";
import { SEED_EVENTS } from "../lib/events";

// Inserts the placeholder events from lib/events.ts.
// Run with: npx convex run seed:run        (dev)
//           npx convex run seed:run --prod (production)
export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("events").first();
    if (existing !== null) {
      return "events table already has data, skipping seed";
    }
    for (const e of SEED_EVENTS) {
      await ctx.db.insert("events", {
        title: e.title,
        venue: e.venue,
        city: e.city,
        state: e.state,
        date: e.date,
        genre: e.genre,
        imageUrl: e.imageUrl,
      });
    }
    return `seeded ${SEED_EVENTS.length} events`;
  },
});
