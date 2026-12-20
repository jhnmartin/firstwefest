"use client";

import { useCallback, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import {
  FLYER,
  MIN_FONT_SIZE,
  MIN_WIDTH,
  fontFamily,
  type KitElement,
} from "./model";

export const CANVAS_DROP_ID = "canvas";

type Handle = "nw" | "ne" | "sw" | "se" | "w" | "e";

const HANDLES: { id: Handle; className: string }[] = [
  { id: "nw", className: "top-0 left-0 cursor-nwse-resize" },
  { id: "ne", className: "top-0 left-full cursor-nesw-resize" },
  { id: "sw", className: "top-full left-0 cursor-nesw-resize" },
  { id: "se", className: "top-full left-full cursor-nwse-resize" },
  { id: "w", className: "top-1/2 left-0 cursor-ew-resize" },
  { id: "e", className: "top-1/2 left-full cursor-ew-resize" },
];

function boxStyle(element: KitElement): React.CSSProperties {
  return {
    left: element.x,
    top: element.y,
    width: element.width,
    fontFamily: fontFamily(element.font),
    fontSize: element.fontSize,
    lineHeight: element.lineHeight,
    color: element.color,
    textAlign: element.align,
  };
}

const BOX_CLASS =
  "absolute min-h-[1lh] touch-none whitespace-pre-wrap wrap-break-word select-none";

// The focused asset: one frame, shown as large as the space allows. Elements
// are laid out in frame pixels on a stage that is scaled down to fit.
export function Canvas({
  elements,
  selectedId,
  background,
  onSelect,
  onChange,
}: {
  elements: KitElement[];
  selectedId: string | null;
  background: string;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Partial<KitElement>) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_DROP_ID });
  const [scale, setScale] = useState(0);

  // Track the frame's shown width, to know how far the stage is scaled.
  const frameRef = useCallback(
    (node: HTMLDivElement | null) => {
      setNodeRef(node);
      if (!node) return;
      const observer = new ResizeObserver(([entry]) => {
        setScale(entry.contentRect.width / FLYER.width);
      });
      observer.observe(node);
      return () => {
        observer.disconnect();
        setNodeRef(null);
      };
    },
    [setNodeRef],
  );

  // Follow the pointer until it lifts, reporting movement in frame pixels.
  function track(
    event: React.PointerEvent,
    onMove: (dx: number, dy: number) => void,
  ) {
    event.preventDefault();
    event.stopPropagation();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const startX = event.clientX;
    const startY = event.clientY;
    const move = (next: PointerEvent) =>
      onMove((next.clientX - startX) / scale, (next.clientY - startY) / scale);
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  }

  function startMove(event: React.PointerEvent, element: KitElement) {
    onSelect(element.id);
    track(event, (dx, dy) =>
      onChange(element.id, {
        x: Math.round(element.x + dx),
        y: Math.round(element.y + dy),
      }),
    );
  }

  // Side handles change the width and let the text reflow. Corner handles
  // scale the whole element, text size included, from the opposite corner.
  function startResize(
    event: React.PointerEvent<HTMLElement>,
    element: KitElement,
    handle: Handle,
  ) {
    const box = event.currentTarget.closest<HTMLElement>("[data-box]");
    const height = box?.offsetHeight ?? 0;
    const west = handle.includes("w");
    const north = handle.includes("n");
    const corner = handle.length === 2;

    track(event, (dx) => {
      let width = Math.max(MIN_WIDTH, element.width + (west ? -dx : dx));
      const patch: Partial<KitElement> = {};
      if (corner) {
        const factor = Math.max(
          width / element.width,
          MIN_FONT_SIZE / element.fontSize,
        );
        width = element.width * factor;
        patch.fontSize = Math.round(element.fontSize * factor);
        if (north) patch.y = Math.round(element.y + height * (1 - factor));
      }
      patch.width = Math.round(width);
      if (west) patch.x = Math.round(element.x + element.width - width);
      onChange(element.id, patch);
    });
  }

  const selected = elements.find((element) => element.id === selectedId);
  const stageStyle = {
    width: FLYER.width,
    height: FLYER.height,
    transform: `scale(${scale})`,
    // Lets selection chrome stay the same size on screen at any scale.
    "--px": `${1 / scale}px`,
  } as React.CSSProperties;

  return (
    <div
      className="@container-[size] min-h-0 flex-1 bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] bg-size-[24px_24px] p-6 pb-20 md:p-10 md:pb-20"
      onPointerDown={() => onSelect(null)}
    >
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <div
          ref={frameRef}
          aria-label="Flyer"
          className={cn(
            "relative aspect-4/5 w-[min(100cqw,(100cqh-2rem)*4/5)] rounded-lg ring-1 ring-border",
            isOver && "ring-2 ring-ring",
          )}
        >
          {scale > 0 && (
            <>
              {/* The artwork, clipped to the frame. */}
              <div
                className="absolute inset-0 overflow-hidden rounded-lg"
                style={{ backgroundColor: background }}
              >
                <div className="origin-top-left" style={stageStyle}>
                  {elements.map((element) => (
                    <div
                      key={element.id}
                      className={cn(BOX_CLASS, "cursor-move")}
                      style={boxStyle(element)}
                      onPointerDown={(event) => startMove(event, element)}
                    >
                      {element.text}
                    </div>
                  ))}
                </div>
              </div>

              {/* Selection chrome, on a second stage that is not clipped so
                  it stays reachable past the frame's edge. The box repeats
                  the element with hidden text to match its size exactly. */}
              {selected && (
                <div
                  className="pointer-events-none absolute top-0 left-0 origin-top-left"
                  style={stageStyle}
                >
                  <div
                    data-box
                    className={cn(BOX_CLASS, "invisible")}
                    style={boxStyle(selected)}
                  >
                    {selected.text}
                    <div
                      className="pointer-events-auto visible absolute inset-0 cursor-move border-(length:--bw) border-blue-500 [--bw:calc(var(--px)*1.5)]"
                      onPointerDown={(event) => startMove(event, selected)}
                    >
                      {HANDLES.map((handle) => (
                        <div
                          key={handle.id}
                          className={cn(
                            "absolute size-(--hs) -translate-1/2 border-(length:--bw) border-blue-500 bg-white [--hs:calc(var(--px)*9)]",
                            handle.className,
                          )}
                          onPointerDown={(event) =>
                            startResize(event, selected, handle.id)
                          }
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <p className="h-5 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Flyer · 4:5 · {FLYER.width} × {FLYER.height}
        </p>
      </div>
    </div>
  );
}
