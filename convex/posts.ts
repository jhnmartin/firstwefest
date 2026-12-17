import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

// Accepts any Instagram post or reel link (tracking params and all) and
// returns the canonical permalink, e.g. https://www.instagram.com/reel/ABC123/
function canonicalInstagramUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error(`Not a valid URL: ${input}`);
  }
  const host = url.hostname.replace(/^www\./, "");
  const match = url.pathname.match(/\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  if (host !== "instagram.com" || match === null) {
    throw new Error(`Not an Instagram post or reel link: ${input}`);
  }
  const kind = match[1] === "reels" ? "reel" : match[1];
  return `https://www.instagram.com/${kind}/${match[2]}/`;
}

// Newest first.
export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("posts").order("desc").take(48);
  },
});

// Run with: npx convex run posts:add '{"url": "https://www.instagram.com/p/..."}'
// or from the dashboard's Functions page. No-op if the post is already there.
export const add = internalMutation({
  args: { url: v.string() },
  handler: async (ctx, args) => {
    const url = canonicalInstagramUrl(args.url);
    const existing = await ctx.db
      .query("posts")
      .withIndex("by_url", (q) => q.eq("url", url))
      .unique();
    if (existing !== null) {
      return existing._id;
    }
    return await ctx.db.insert("posts", { url });
  },
});

// Run with: npx convex run posts:remove '{"url": "..."}'
export const remove = internalMutation({
  args: { url: v.string() },
  handler: async (ctx, args) => {
    const url = canonicalInstagramUrl(args.url);
    const existing = await ctx.db
      .query("posts")
      .withIndex("by_url", (q) => q.eq("url", url))
      .unique();
    if (existing !== null) {
      await ctx.db.delete("posts", existing._id);
    }
    return null;
  },
});
