import { PostGrid } from "@/components/PostGrid";

export default function Home() {
  return (
    <>
      <header className="flex items-end justify-between gap-6 px-5 pb-6 pt-8 md:px-8 md:pt-12">
        <div>
          <h1 className="font-display text-4xl uppercase leading-none md:text-7xl">
            First<span className="text-lime-300">We</span>Fest
          </h1>
          <p className="mt-3 max-w-md text-sm text-muted-foreground md:text-base">
            The best EDM and nightlife events in every US city, curated weekly.
          </p>
        </div>
        <p className="hidden shrink-0 font-mono text-xs uppercase tracking-widest text-muted-foreground md:block">
          This week
        </p>
      </header>
      <main className="flex-1">
        <PostGrid />
      </main>
      <footer className="px-5 py-8 font-mono text-xs uppercase tracking-widest text-muted-foreground md:px-8">
        © FirstWeFest
      </footer>
    </>
  );
}
