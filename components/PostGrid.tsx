"use client";

import { useEffect } from "react";
import Script from "next/script";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } };
  }
}

const GRID = "grid grid-cols-1 gap-5 px-5 sm:grid-cols-2 md:px-8 lg:grid-cols-3 xl:grid-cols-4";
const SKELETON_CELLS = Array.from({ length: 4 }, (_, i) => i);

export function PostGrid() {
  const posts = useQuery(api.posts.list);

  // Instagram's embed script turns each blockquote below into the post card.
  // Re-run it whenever the list changes so newly added posts render too.
  useEffect(() => {
    if (posts !== undefined) {
      window.instgrm?.Embeds.process();
    }
  }, [posts]);

  if (posts === undefined) {
    return (
      <ul aria-busy="true" aria-label="Loading posts" className={GRID}>
        {SKELETON_CELLS.map((i) => (
          <li key={i}>
            <Skeleton className="aspect-[4/7] w-full" />
          </li>
        ))}
      </ul>
    );
  }

  if (posts.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No posts yet</EmptyTitle>
          <EmptyDescription>Check back soon.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <>
      <ul className={GRID}>
        {posts.map((post) => (
          <li key={post._id} className="flex min-w-0 justify-center">
            <blockquote
              className="instagram-media w-full"
              data-instgrm-permalink={post.url}
              data-instgrm-version="14"
              style={{ margin: 0, minWidth: 0, maxWidth: 540 }}
            >
              <a
                href={post.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-lg bg-card p-5 font-mono text-xs text-muted-foreground"
              >
                View this post on Instagram
              </a>
            </blockquote>
          </li>
        ))}
      </ul>
      <Script
        src="https://www.instagram.com/embed.js"
        strategy="afterInteractive"
        onReady={() => window.instgrm?.Embeds.process()}
      />
    </>
  );
}
