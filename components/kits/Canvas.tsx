"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { RiAddLine, RiSubtractLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import { ElementContent, boxClass, boxStyle } from "./ElementView";
import type { Details } from "./details";
import { GESTURE } from "./history";
import type { Asset } from "./assets";
import {
  MIN_FONT_SIZE,
  MIN_SIZE,
  backgroundStyle,
  measureBox,
  unionBox,
  type ElementPatch,
  type KitElement,
  type TextElement,
} from "./model";

export const CANVAS_DROP_ID = "canvas";

type Handle = "nw" | "ne" | "sw" | "se" | "w" | "e" | "n" | "s";

const HANDLES: { id: Handle; className: string }[] = [
  { id: "nw", className: "top-0 left-0 cursor-nwse-resize" },
  { id: "ne", className: "top-0 left-full cursor-nesw-resize" },
  { id: "sw", className: "top-full left-0 cursor-nesw-resize" },
  { id: "se", className: "top-full left-full cursor-nwse-resize" },
  { id: "w", className: "top-1/2 left-0 cursor-ew-resize" },
  { id: "e", className: "top-1/2 left-full cursor-ew-resize" },
  { id: "n", className: "top-0 left-1/2 cursor-ns-resize" },
  { id: "s", className: "top-full left-1/2 cursor-ns-resize" },
];

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 8;
// How close, in screen pixels, an edge has to come to a guide to snap to it.
const SNAP_DISTANCE = 6;

// The view of the frame: 1 is fitted to the space, x and y are the pan.
type View = { zoom: number; x: number; y: number };
const FIT: View = { zoom: 1, x: 0, y: 0 };

type Guides = { x: number[]; y: number[] };
type Rect = { left: number; top: number; width: number; height: number };

// Find the smallest shift that lines one of the points up with one of the
// targets, and the targets that then have a point on them.
function snap(points: number[], targets: number[], distance: number) {
  let shift: number | null = null;
  for (const point of points) {
    for (const target of targets) {
      const gap = target - point;
      if (
        Math.abs(gap) <= distance &&
        Math.abs(gap) < Math.abs(shift ?? Infinity)
      ) {
        shift = gap;
      }
    }
  }
  if (shift === null) return { shift: 0, lines: [] };
  const moved = points.map((point) => point + (shift as number));
  return {
    shift,
    lines: [
      ...new Set(
        targets.filter((target) =>
          moved.some((point) => Math.abs(point - target) < 0.5),
        ),
      ),
    ],
  };
}

// An element being typed into on the flyer. It shows the text as written,
// field names and all. The browser owns the text while this is mounted, so
// the caret stays put as each keystroke is saved.
function EditableText({
  element,
  onChange,
  onDone,
}: {
  element: TextElement;
  onChange: (text: string) => void;
  onDone: () => void;
}) {
  const [initial] = useState(element.text);
  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      node.innerText = initial;
      node.focus();
      window.getSelection()?.selectAllChildren(node);
    },
    [initial],
  );

  return (
    <div
      ref={ref}
      data-element-id={element.id}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      className={cn(boxClass(element), "cursor-text outline-none select-text")}
      style={boxStyle(element)}
      onPointerDown={(event) => event.stopPropagation()}
      onInput={(event) => onChange(event.currentTarget.innerText)}
      onBlur={onDone}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.currentTarget.blur();
      }}
    />
  );
}

// The focused asset: one frame, shown as large as the space allows, that can
// be zoomed and panned. Elements are laid out in frame pixels on a stage
// that is scaled to fit.
export function Canvas({
  asset,
  details,
  selectedIds,
  showGuides,
  menu,
  onSelect,
  onChange,
  onPickImage,
}: {
  asset: Asset;
  details: Details;
  selectedIds: string[];
  // Whether to draw a print asset's trim and safe lines.
  showGuides: boolean;
  // The right-click menu's content.
  menu: React.ReactNode;
  onSelect: (ids: string[]) => void;
  // Change several elements at once. Changes sharing a key are one undo step.
  onChange: (patches: Record<string, ElementPatch>, key: string) => void;
  onPickImage: (id: string) => void;
}) {
  const { elements, background, width, height, bleed, safe } = asset;
  const { setNodeRef, isOver } = useDroppable({ id: CANVAS_DROP_ID });
  const frame = useRef<HTMLDivElement | null>(null);
  const gesture = useRef(0);
  const [fit, setFit] = useState(0);
  const [view, setView] = useState<View>(FIT);
  const [guides, setGuides] = useState<Guides | null>(null);
  const [marquee, setMarquee] = useState<Rect | null>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);
  // The element being typed into on the flyer, if any. Double-click starts
  // it; it ends when focus leaves.
  const [editingId, setEditingId] = useState<string | null>(null);

  // Frame pixels to screen pixels.
  const scale = fit * view.zoom;

  // Track the frame's laid-out width, to know how far the stage is scaled
  // before any zoom.
  const frameRef = useCallback(
    (node: HTMLDivElement | null) => {
      frame.current = node;
      setNodeRef(node);
      if (!node) return;
      const observer = new ResizeObserver(([entry]) => {
        setFit(entry.contentRect.width / width);
      });
      observer.observe(node);
      return () => {
        observer.disconnect();
        setNodeRef(null);
      };
    },
    [setNodeRef, width],
  );

  // Zoom by a factor, keeping the point under the pointer where it is.
  const zoomAt = useCallback(
    (factor: number, point?: { x: number; y: number }) => {
      const rect = frame.current?.getBoundingClientRect();
      if (!rect) return;
      setView((current) => {
        const zoom = Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, current.zoom * factor),
        );
        const ratio = zoom / current.zoom;
        // Where the frame's centre sits with no pan.
        const centerX = rect.left + rect.width / 2 - current.x;
        const centerY = rect.top + rect.height / 2 - current.y;
        const x = point?.x ?? centerX + current.x;
        const y = point?.y ?? centerY + current.y;
        return {
          zoom,
          x: x - centerX - ratio * (x - centerX - current.x),
          y: y - centerY - ratio * (y - centerY - current.y),
        };
      });
    },
    [],
  );

  // Wheel pans; with Ctrl or Cmd, or a trackpad pinch, it zooms. The
  // listener is added by hand because it has to be able to stop the page
  // from zooming.
  const rootRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node) return;
      const onWheel = (event: WheelEvent) => {
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) {
          // A mouse wheel notch is far bigger than a pinch step; cap it.
          const delta = Math.max(-30, Math.min(30, event.deltaY));
          zoomAt(Math.exp(-delta * 0.01), {
            x: event.clientX,
            y: event.clientY,
          });
        } else {
          setView((current) => ({
            ...current,
            x: current.x - event.deltaX,
            y: current.y - event.deltaY,
          }));
        }
      };
      node.addEventListener("wheel", onWheel, { passive: false });
      return () => node.removeEventListener("wheel", onWheel);
    },
    [zoomAt],
  );

  // Holding Space turns dragging into panning.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.code !== "Space") return;
      const target = event.target as HTMLElement;
      if (
        target.closest("input, textarea, select, button, [contenteditable]")
      ) {
        return;
      }
      event.preventDefault();
      setSpaceHeld(event.type === "keydown");
    }
    const release = () => setSpaceHeld(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", release);
    };
  }, []);

  // Follow the pointer until it lifts, reporting movement in screen pixels.
  function track(
    event: React.PointerEvent,
    onMove: (dx: number, dy: number, event: PointerEvent) => void,
    onEnd?: () => void,
  ) {
    event.preventDefault();
    event.stopPropagation();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const startX = event.clientX;
    const startY = event.clientY;
    const move = (next: PointerEvent) =>
      onMove(next.clientX - startX, next.clientY - startY, next);
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      onEnd?.();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  }

  function startPan(event: React.PointerEvent) {
    const start = view;
    track(event, (dx, dy) =>
      setView({ ...start, x: start.x + dx, y: start.y + dy }),
    );
  }

  function startMove(event: React.PointerEvent, element: KitElement) {
    if (spaceHeld || event.button === 1) return startPan(event);

    const wasSelected = selectedIds.includes(element.id);
    // Right-click picks the element for the menu, and leaves it where it is.
    if (event.button !== 0) {
      event.stopPropagation();
      if (!wasSelected) onSelect([element.id]);
      return;
    }
    // Shift-click adds to or takes from the selection.
    if (event.shiftKey) {
      event.stopPropagation();
      onSelect(
        wasSelected
          ? selectedIds.filter((id) => id !== element.id)
          : [...selectedIds, element.id],
      );
      return;
    }
    if (!wasSelected) onSelect([element.id]);

    // Everything selected moves together, snapping as one box to the frame
    // and to the elements staying put.
    const moving = wasSelected
      ? elements.filter((item) => selectedIds.includes(item.id) && !item.locked)
      : [element];
    const bounds = unionBox(moving.map(measureBox));
    const others = elements
      .filter((item) => !item.hidden && !moving.includes(item))
      .map(measureBox);
    // A print asset also snaps to its trim and safe lines.
    const insets = bleed ? [0, bleed, bleed + safe] : [0];
    const targetsX = [
      ...insets.flatMap((inset) => [inset, width - inset]),
      width / 2,
      ...others.flatMap((box) => [
        box.x,
        box.x + box.width / 2,
        box.x + box.width,
      ]),
    ];
    const targetsY = [
      ...insets.flatMap((inset) => [inset, height - inset]),
      height / 2,
      ...others.flatMap((box) => [
        box.y,
        box.y + box.height / 2,
        box.y + box.height,
      ]),
    ];
    const key = `${GESTURE}${++gesture.current}`;

    track(
      event,
      (screenX, screenY, next) => {
        let dx = screenX / scale;
        let dy = screenY / scale;
        // Shift keeps the move to one axis.
        if (next.shiftKey) {
          if (Math.abs(dx) > Math.abs(dy)) dy = 0;
          else dx = 0;
        }
        // Ctrl or Cmd moves freely.
        const free = next.ctrlKey || next.metaKey;
        const distance = free ? -1 : SNAP_DISTANCE / scale;
        const snapX = snap(
          [bounds.x, bounds.x + bounds.width / 2, bounds.x + bounds.width].map(
            (point) => point + dx,
          ),
          targetsX,
          distance,
        );
        const snapY = snap(
          [
            bounds.y,
            bounds.y + bounds.height / 2,
            bounds.y + bounds.height,
          ].map((point) => point + dy),
          targetsY,
          distance,
        );
        dx += snapX.shift;
        dy += snapY.shift;
        setGuides({ x: snapX.lines, y: snapY.lines });
        onChange(
          Object.fromEntries(
            moving.map((item) => [
              item.id,
              { x: Math.round(item.x + dx), y: Math.round(item.y + dy) },
            ]),
          ),
          key,
        );
      },
      () => setGuides(null),
    );
  }

  // On text, side handles change the width and let the lines reflow, and
  // corner handles scale the whole element, text size included. Other
  // elements resize from any handle; an image's corners keep its shape.
  function startResize(
    event: React.PointerEvent,
    element: KitElement,
    handle: Handle,
  ) {
    const start = measureBox(element);
    const west = handle.includes("w");
    const east = handle.includes("e");
    const north = handle.includes("n");
    const south = handle.includes("s");
    const corner = handle.length === 2;
    const key = `${GESTURE}${++gesture.current}`;

    track(event, (screenX, screenY) => {
      const dx = screenX / scale;
      const dy = screenY / scale;
      let width = start.width + (west ? -dx : east ? dx : 0);
      let height = start.height + (north ? -dy : south ? dy : 0);
      const patch: ElementPatch = {};

      if (element.type === "text") {
        width = Math.max(MIN_SIZE, width);
        height = start.height;
        if (corner) {
          const factor = Math.max(
            width / start.width,
            MIN_FONT_SIZE / element.fontSize,
          );
          width = start.width * factor;
          height = start.height * factor;
          patch.fontSize = Math.round(element.fontSize * factor);
        }
      } else {
        width = Math.max(MIN_SIZE, width);
        height = Math.max(MIN_SIZE, height);
        if (corner && element.type === "image") {
          height = (width * start.height) / start.width;
        }
        patch.height = Math.round(height);
      }

      patch.width = Math.round(width);
      if (west) patch.x = Math.round(start.x + start.width - width);
      if (north) patch.y = Math.round(start.y + start.height - height);
      onChange({ [element.id]: patch }, key);
    });
  }

  // Dragging on empty canvas draws a box and selects what it touches.
  function startMarquee(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button === 2) return;
    if (spaceHeld || event.button === 1) return startPan(event);

    const root = event.currentTarget.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const kept = event.shiftKey ? selectedIds : [];
    if (!event.shiftKey) onSelect([]);

    track(
      event,
      (dx, dy) => {
        const left = Math.min(startX, startX + dx);
        const top = Math.min(startY, startY + dy);
        const right = Math.max(startX, startX + dx);
        const bottom = Math.max(startY, startY + dy);
        setMarquee({
          left: left - root.left,
          top: top - root.top,
          width: right - left,
          height: bottom - top,
        });
        const touched = elements
          .filter((element) => !element.hidden && !element.locked)
          .filter((element) => {
            const rect = frame.current
              ?.querySelector(`[data-element-id="${element.id}"]`)
              ?.getBoundingClientRect();
            return (
              rect &&
              rect.left < right &&
              rect.right > left &&
              rect.top < bottom &&
              rect.bottom > top
            );
          })
          .map((element) => element.id);
        onSelect([...new Set([...kept, ...touched])]);
      },
      () => setMarquee(null),
    );
  }

  const shown = elements.filter((element) => !element.hidden);
  const selected = shown.filter((element) => selectedIds.includes(element.id));
  const single = selected.length === 1 ? selected[0] : undefined;
  const editing = single !== undefined && single.id === editingId;

  const handles = HANDLES.filter(
    (handle) =>
      single?.type !== "text" ||
      handle.id.length === 2 ||
      "we".includes(handle.id),
  );

  // Double-click types into text, and picks the file for an image.
  function open(element: KitElement) {
    if (element.type === "text") setEditingId(element.id);
    if (element.type === "image") onPickImage(element.id);
  }

  const stageStyle = {
    width,
    height,
    transform: `scale(${fit})`,
    // Lets selection chrome stay the same size on screen at any scale.
    "--px": `${1 / scale}px`,
  } as React.CSSProperties;

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <div
            ref={rootRef}
            className={cn(
              "@container-[size] relative min-h-0 flex-1 overflow-hidden bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] bg-size-[24px_24px] p-6 pb-20 md:p-10 md:pb-20",
              spaceHeld && "cursor-grab",
            )}
            onPointerDown={startMarquee}
          />
        }
      >
        <div className="flex h-full items-center justify-center">
          <div
            ref={frameRef}
            aria-label={asset.name}
            data-frame
            className={cn(
              "relative shrink-0 ring-1 ring-border",
              isOver && "ring-2 ring-ring",
            )}
            style={{
              // As large as fits the space, whichever side runs out first.
              aspectRatio: `${width} / ${height}`,
              width: `min(100cqw, 100cqh * ${width / height})`,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            }}
          >
            {fit > 0 && (
              <>
                {/* The artwork, clipped to the frame. The background is on
                    the stage itself so elements can blend with it. */}
                <div className="absolute inset-0 overflow-hidden">
                  <div
                    className="origin-top-left"
                    style={{ ...stageStyle, ...backgroundStyle(background) }}
                  >
                    {shown.map((element) =>
                      element.id === editingId && element.type === "text" ? (
                        <EditableText
                          key={element.id}
                          element={element}
                          onChange={(text) =>
                            onChange(
                              { [element.id]: { text } },
                              `type:${element.id}`,
                            )
                          }
                          onDone={() => setEditingId(null)}
                        />
                      ) : (
                        <div
                          key={element.id}
                          data-element-id={element.id}
                          className={cn(
                            boxClass(element),
                            element.locked
                              ? "pointer-events-none"
                              : "cursor-move",
                          )}
                          style={boxStyle(element)}
                          onPointerDown={(event) => startMove(event, element)}
                          onDoubleClick={() => open(element)}
                        >
                          <ElementContent element={element} details={details} />
                        </div>
                      ),
                    )}
                  </div>
                </div>

                {/* Selection chrome and guides, on a second stage that is
                    not clipped so it stays reachable past the frame's edge.
                    Each box repeats its element with hidden text to match
                    its size exactly. */}
                <div
                  className="pointer-events-none absolute top-0 left-0 origin-top-left"
                  style={stageStyle}
                >
                  {selected.map((element) => {
                    const typing = editing && element === single;
                    const grabbable = !typing && !element.locked;
                    return (
                      <div
                        key={element.id}
                        className={cn(boxClass(element), "invisible")}
                        style={boxStyle(element, true)}
                      >
                        {element.type === "text" &&
                          (typing ? (
                            element.text
                          ) : (
                            <ElementContent
                              element={element}
                              details={details}
                            />
                          ))}
                        {/* While typing, the outline stays but lets clicks
                            through to the text. */}
                        <div
                          className={cn(
                            "visible absolute inset-0 border-(length:--bw) border-blue-500 [--bw:calc(var(--px)*1.5)]",
                            grabbable && "pointer-events-auto cursor-move",
                          )}
                          onPointerDown={(event) => startMove(event, element)}
                          onDoubleClick={() => open(element)}
                        >
                          {grabbable &&
                            element === single &&
                            handles.map((handle) => (
                              <div
                                key={handle.id}
                                className={cn(
                                  "absolute size-(--hs) -translate-1/2 border-(length:--bw) border-blue-500 bg-white [--hs:calc(var(--px)*9)]",
                                  handle.className,
                                )}
                                onPointerDown={(event) =>
                                  startResize(event, element, handle.id)
                                }
                              />
                            ))}
                        </div>
                      </div>
                    );
                  })}

                  {/* Print guides: red where the sheet is trimmed, blue
                      around the area safe from the cut. */}
                  {showGuides && bleed > 0 && (
                    <>
                      <div
                        className="absolute border-(length:--px) border-dashed border-red-500"
                        style={{ inset: bleed }}
                      />
                      <div
                        className="absolute border-(length:--px) border-dashed border-sky-400"
                        style={{ inset: bleed + safe }}
                      />
                    </>
                  )}

                  {/* Lines showing what a dragged element has snapped to. */}
                  {guides?.x.map((x) => (
                    <div
                      key={`x${x}`}
                      className="absolute inset-y-0 w-(--px) bg-pink-500"
                      style={{ left: x }}
                    />
                  ))}
                  {guides?.y.map((y) => (
                    <div
                      key={`y${y}`}
                      className="absolute inset-x-0 h-(--px) bg-pink-500"
                      style={{ top: y }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {marquee && (
          <div
            className="pointer-events-none absolute border border-blue-500 bg-blue-500/10"
            style={marquee}
          />
        )}

        {/* Zoom: out, back to fit, in. */}
        <ButtonGroup
          className="absolute right-4 bottom-4"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Zoom out"
            onClick={() => zoomAt(1 / 1.25)}
          >
            <RiSubtractLine />
          </Button>
          <Button
            variant="outline"
            size="lg"
            aria-label="Zoom to fit"
            className="w-14 tabular-nums"
            onClick={() => setView(FIT)}
          >
            {Math.round(view.zoom * 100)}%
          </Button>
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Zoom in"
            onClick={() => zoomAt(1.25)}
          >
            <RiAddLine />
          </Button>
        </ButtonGroup>
      </ContextMenuTrigger>
      {menu}
    </ContextMenu>
  );
}
