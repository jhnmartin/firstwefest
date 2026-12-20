import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kits — FirstWeFest",
  robots: { index: false },
};

// The flyer is the first asset in a kit. 4:5 is the Instagram feed portrait
// size, 1080 × 1350.
const FLYER = { width: 1080, height: 1350 };

const TOOL_SLOTS = [1, 2, 3, 4, 5, 6];

export default function KitsPage() {
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex shrink-0 items-center justify-between gap-6 border-b px-5 py-3 md:px-8">
        <div className="flex items-baseline gap-3">
          <Link
            href="/"
            className="font-display text-xl uppercase leading-none"
          >
            First<span className="text-lime-300">We</span>Fest
          </Link>
          <h1 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Kits
          </h1>
        </div>
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Untitled event
        </p>
      </header>

      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
        {/* The toolbox. A left column on desktop, a short strip under the
            canvas on phones. The slots are placeholders for real tools. */}
        <aside
          aria-label="Toolbox"
          className="flex max-h-40 shrink-0 flex-col gap-4 overflow-y-auto border-t bg-sidebar p-4 text-sidebar-foreground md:max-h-none md:w-72 md:border-r md:border-t-0"
        >
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Toolbox
          </h2>
          <ul className="grid grid-cols-4 gap-2 md:grid-cols-2">
            {TOOL_SLOTS.map((slot) => (
              <li
                key={slot}
                className="flex aspect-square items-center justify-center rounded-md border border-dashed border-foreground/20 font-mono text-xs uppercase tracking-widest text-muted-foreground"
              >
                Tool {slot}
              </li>
            ))}
          </ul>
        </aside>

        {/* The canvas. A size container, so the artboard can fit itself to
            whichever of the canvas's width or height runs out first. */}
        <main className="@container-[size] min-h-0 min-w-0 flex-1 bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] bg-size-[24px_24px] p-6 md:p-10">
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <div
              className="flex aspect-4/5 w-[min(100cqw,(100cqh-2rem)*4/5)] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-foreground/25 bg-card text-center"
              aria-label="Flyer placeholder"
            >
              <p className="font-display text-2xl uppercase leading-none md:text-4xl">
                Flyer
              </p>
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                4:5 · {FLYER.width} × {FLYER.height}
              </p>
            </div>
            <p className="h-5 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Initial flyer
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
