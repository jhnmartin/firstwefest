import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  events: defineTable({
    title: v.string(),
    venue: v.string(),
    city: v.string(),
    state: v.string(),
    // ISO date (YYYY-MM-DD) in the venue's local time.
    date: v.string(),
    genre: v.string(),
    imageUrl: v.string(),
  })
    .index("by_date", ["date"])
    .index("by_city_and_date", ["city", "date"]),
  // Instagram posts shown on the home grid. `url` is the canonical permalink.
  posts: defineTable({
    url: v.string(),
  }).index("by_url", ["url"]),
});
