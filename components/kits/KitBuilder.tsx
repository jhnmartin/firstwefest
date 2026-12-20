"use client";

import { useEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import {
  RiArrowDownSLine,
  RiArrowGoBackLine,
  RiArrowGoForwardLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArtboardLine,
  type RemixiconComponentType,
} from "@remixicon/react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ContextMenuContent } from "@/components/ui/context-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CANVAS_DROP_ID, Canvas } from "./Canvas";
import {
  DoorsDetails,
  EventDetails,
  LineupDetails,
  PresenterDetails,
  TicketDetails,
  VenueDetails,
} from "./DetailsPanel";
import {
  ElementMenuItems,
  type ElementActions,
  type Order,
} from "./ElementMenu";
import { Inspector, type Arrange } from "./Inspector";
import { Layers } from "./Layers";
import { EMPTY_DETAILS, type Details } from "./details";
import { useHistory } from "./history";
import {
  FLYER,
  FRAME_BOX,
  REGISTRY,
  createElement,
  measureBox,
  registryEntry,
  unionBox,
  type ElementType,
  type KitElement,
} from "./model";

// How far a new element steps down and right when it would land exactly on
// top of another, so a duplicate is visible.
const DUPLICATE_OFFSET = 24;

// Tools dragged off the toolbar land on whatever is under the pointer.
// Layers being reordered only look at the other layers.
const detectCollision: CollisionDetection = (args) => {
  if (!args.active.data.current?.sortable) return pointerWithin(args);
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (container) => container.data.current?.sortable,
    ),
  });
};

// Move the picked elements through the stack. The array holds the back of
// the flyer first.
function restack(elements: KitElement[], ids: string[], order: Order) {
  const picked = (element: KitElement) => ids.includes(element.id);
  if (order === "front") {
    return [...elements.filter((e) => !picked(e)), ...elements.filter(picked)];
  }
  if (order === "back") {
    return [...elements.filter(picked), ...elements.filter((e) => !picked(e))];
  }
  const next = [...elements];
  if (order === "forward") {
    for (let i = next.length - 2; i >= 0; i--) {
      if (picked(next[i]) && !picked(next[i + 1])) {
        [next[i], next[i + 1]] = [next[i + 1], next[i]];
      }
    }
  } else {
    for (let i = 1; i < next.length; i++) {
      if (picked(next[i]) && !picked(next[i - 1])) {
        [next[i], next[i - 1]] = [next[i - 1], next[i]];
      }
    }
  }
  return next;
}

// One collapsible section of the toolbox.
function ToolGroup({
  title,
  grow = false,
  children,
}: {
  title: string;
  // Take up whatever height the sidebar has left.
  grow?: boolean;
  children: React.ReactNode;
}) {
  const fill = grow && "flex flex-1 flex-col";
  return (
    <Collapsible
      defaultOpen
      className={cn(grow && "flex min-h-40 flex-1 flex-col")}
    >
      <SidebarGroup className={cn(grow && "flex-1")}>
        <SidebarGroupLabel render={<CollapsibleTrigger />}>
          {title}
          <RiArrowDownSLine className="ml-auto transition-transform in-data-panel-open:rotate-180" />
        </SidebarGroupLabel>
        <CollapsibleContent className={cn(fill)}>
          <SidebarGroupContent className={cn(fill)}>
            {children}
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
}

// What follows the pointer while a tool is dragged off the toolbar.
function ToolPreview({ type }: { type: ElementType }) {
  const { label, icon: Icon } = registryEntry(type);
  return (
    <div className="flex w-fit items-center gap-2 rounded-md border bg-popover px-3 py-2 text-xs font-medium text-popover-foreground shadow-md">
      <Icon className="size-4" />
      {label}
    </div>
  );
}

// One tool on the toolbar. Drag it onto the flyer or the layers list, or
// click it to add the element to the middle of the frame.
function ToolButton({
  type,
  enabled,
  onAdd,
}: {
  type: ElementType;
  enabled: boolean;
  onAdd: () => void;
}) {
  const { label, icon: Icon } = registryEntry(type);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `tool-${type}`,
    data: { type },
    disabled: !enabled,
  });

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            ref={setNodeRef}
            variant="ghost"
            size="icon-lg"
            disabled={!enabled}
            aria-label={label}
            onClick={onAdd}
            className={cn(
              "size-10 cursor-grab touch-none",
              isDragging && "opacity-40",
            )}
            {...listeners}
            {...attributes}
          />
        }
      >
        <Icon className="size-5" />
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

// A plain toolbar button, for undo and redo.
function ActionButton({
  label,
  icon: Icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: RemixiconComponentType;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            disabled={disabled}
            aria-label={label}
            onClick={onClick}
            className="size-10"
          />
        }
      >
        <Icon className="size-5" />
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

export function KitBuilder() {
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  const updateDetails = (patch: Partial<Details>) =>
    setDetails((current) => ({ ...current, ...patch }));

  // The design, with undo and redo.
  const { doc, apply, undo, redo, canUndo, canRedo } = useHistory({
    elements: [],
    background: "#0a0a0a",
  });
  const { elements, background } = doc;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // The elements last copied, for pasting.
  const clipboard = useRef<KitElement[]>([]);
  const [canPaste, setCanPaste] = useState(false);
  // The left sidebar is two panels: the kit, and the editor for the asset
  // picked from it, which slides in over the kit.
  const [panel, setPanel] = useState<"kit" | "asset">("kit");
  const [dragging, setDragging] = useState<ElementType | null>(null);

  // A small drag distance, so a click on a tool still counts.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  // Undo can take a selected element away, so go by what is still there.
  const selection = elements.filter((element) =>
    selectedIds.includes(element.id),
  );
  const ids = selection.map((element) => element.id);

  function setElements(
    update: (elements: KitElement[]) => KitElement[],
    key?: string,
  ) {
    apply((current) => ({ ...current, elements: update(current.elements) }), key);
  }

  // Change several elements at once.
  function patch(patches: Record<string, Partial<KitElement>>, key?: string) {
    setElements(
      (current) =>
        current.map((element) =>
          patches[element.id] ? { ...element, ...patches[element.id] } : element,
        ),
      key,
    );
  }

  // The same change to everything selected.
  function patchSelection(change: Partial<KitElement>, key?: string) {
    patch(Object.fromEntries(ids.map((id) => [id, change])), key);
  }

  // Add elements in front of the rest and select them, stepping each clear
  // of anything sitting at exactly the same spot.
  function insert(added: KitElement[]) {
    const placed: KitElement[] = [];
    for (const element of added) {
      const next = { ...element, id: crypto.randomUUID() };
      while (
        [...elements, ...placed].some(
          (other) => other.x === next.x && other.y === next.y,
        )
      ) {
        next.x += DUPLICATE_OFFSET;
        next.y += DUPLICATE_OFFSET;
      }
      placed.push(next);
    }
    setElements((current) => [...current, ...placed]);
    setSelectedIds(placed.map((element) => element.id));
  }

  const actions: ElementActions = {
    hasSelection: selection.length > 0,
    canPaste,
    allLocked: selection.length > 0 && selection.every((e) => e.locked),
    allHidden: selection.length > 0 && selection.every((e) => e.hidden),
    copy() {
      if (selection.length === 0) return;
      clipboard.current = selection;
      setCanPaste(true);
    },
    cut() {
      actions.copy();
      actions.remove();
    },
    paste: () => insert(clipboard.current),
    duplicate: () => insert(selection),
    remove() {
      setElements((current) => current.filter((e) => !ids.includes(e.id)));
      setSelectedIds([]);
    },
    selectAll: () =>
      setSelectedIds(
        elements.filter((e) => !e.hidden && !e.locked).map((e) => e.id),
      ),
    reorder: (order) => setElements((current) => restack(current, ids, order)),
    toggleLocked: () => patchSelection({ locked: !actions.allLocked }),
    toggleHidden: () => patchSelection({ hidden: !actions.allHidden }),
  };

  // Line the selection up. One element lines up with the flyer; several
  // line up with the box around them all.
  function arrange(mode: Arrange) {
    const boxes = selection.map((element) => ({
      id: element.id,
      ...measureBox(element),
    }));
    if (boxes.length === 0) return;
    const target = boxes.length === 1 ? FRAME_BOX : unionBox(boxes);
    const patches: Record<string, Partial<KitElement>> = {};

    if (mode === "distribute-x" || mode === "distribute-y") {
      // Even gaps between the elements, the outer two staying put.
      const [at, size] =
        mode === "distribute-x"
          ? (["x", "width"] as const)
          : (["y", "height"] as const);
      const sorted = [...boxes].sort((a, b) => a[at] - b[at]);
      const taken = sorted.reduce((sum, box) => sum + box[size], 0);
      const gap = (target[size] - taken) / (sorted.length - 1);
      let position = target[at];
      for (const box of sorted) {
        patches[box.id] = { [at]: Math.round(position) };
        position += box[size] + gap;
      }
    } else {
      for (const box of boxes) {
        const moved: Record<string, { x?: number; y?: number }> = {
          left: { x: target.x },
          center: { x: target.x + (target.width - box.width) / 2 },
          right: { x: target.x + target.width - box.width },
          top: { y: target.y },
          middle: { y: target.y + (target.height - box.height) / 2 },
          bottom: { y: target.y + target.height - box.height },
        };
        const { x, y } = moved[mode];
        patches[box.id] = {
          ...(x !== undefined && { x: Math.round(x) }),
          ...(y !== undefined && { y: Math.round(y) }),
        };
      }
    }
    patch(patches);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);

    // A layer dropped on another layer takes its place in the stack. The
    // list shows the top-most element first; the array holds it last.
    if (active.data.current?.sortable) {
      if (over && over.id !== active.id) {
        setElements((current) => {
          const from = current.findIndex((item) => item.id === active.id);
          const to = current.findIndex((item) => item.id === over.id);
          return from < 0 || to < 0 ? current : arrayMove(current, from, to);
        });
      }
      return;
    }

    if (!active.data.current?.type || !over) return;

    const dropped = active.rect.current.translated;
    if (over.id === CANVAS_DROP_ID && dropped) {
      // Place the element where the tool was let go, in frame pixels.
      const scale = over.rect.width / FLYER.width;
      insert([
        createElement({
          x: (dropped.left + dropped.width / 2 - over.rect.left) / scale,
          y: (dropped.top + dropped.height / 2 - over.rect.top) / scale,
        }),
      ]);
    } else {
      insert([createElement()]);
    }
  }

  // Keyboard shortcuts, left alone while typing. Re-bound on every render
  // so the handler always sees the current design and selection.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;

      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      const run = (action: () => void) => {
        event.preventDefault();
        action();
      };

      if (mod && key === "z") return run(event.shiftKey ? redo : undo);
      if (mod && key === "y") return run(redo);
      if (mod && key === "c") return run(actions.copy);
      if (mod && key === "x") return run(actions.cut);
      if (mod && key === "v") return run(actions.paste);
      if (mod && key === "d") return run(actions.duplicate);
      if (mod && key === "a") return run(actions.selectAll);
      if (mod && event.shiftKey && key === "l") return run(actions.toggleLocked);
      if (mod && event.shiftKey && key === "h") return run(actions.toggleHidden);
      if (key === "]") {
        return run(() => actions.reorder(mod ? "forward" : "front"));
      }
      if (key === "[") {
        return run(() => actions.reorder(mod ? "backward" : "back"));
      }
      if (key === "escape") return setSelectedIds([]);
      if (ids.length === 0) return;
      if (key === "delete" || key === "backspace") return run(actions.remove);

      // Arrows nudge by a pixel, or ten with Shift.
      const step = event.shiftKey ? 10 : 1;
      const nudge = {
        arrowleft: { x: -step, y: 0 },
        arrowright: { x: step, y: 0 },
        arrowup: { x: 0, y: -step },
        arrowdown: { x: 0, y: step },
      }[key];
      if (nudge) {
        run(() =>
          patch(
            Object.fromEntries(
              selection
                .filter((element) => !element.locked)
                .map((element) => [
                  element.id,
                  { x: element.x + nudge.x, y: element.y + nudge.y },
                ]),
            ),
            `nudge:${ids.join()}`,
          ),
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <DndContext
      id="kit-builder"
      autoScroll={false}
      collisionDetection={detectCollision}
      sensors={sensors}
      onDragStart={({ active }) =>
        setDragging((active.data.current?.type as ElementType) ?? null)
      }
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <SidebarProvider className="h-svh">
        {/* The kit and, one level in, the focused asset's editor. It
            collapses to a narrow rail that keeps the trigger. */}
        <Sidebar collapsible="icon">
          <SidebarHeader className="flex-row items-center justify-between">
            <h1 className="px-2 py-1 text-xl font-extrabold uppercase leading-none text-primary group-data-[collapsible=icon]:hidden">
              Kits
            </h1>
            <SidebarTrigger />
          </SidebarHeader>
          <SidebarContent className="overflow-hidden! group-data-[collapsible=icon]:hidden">
            <div
              className={cn(
                "flex min-h-0 w-[200%] flex-1 transition-transform duration-200 ease-out motion-reduce:transition-none",
                panel === "asset" && "-translate-x-1/2",
              )}
            >
              {/* The kit: its assets and the event's details, which text
                  elements can show. */}
              <div
                className="no-scrollbar flex w-1/2 flex-col overflow-y-auto"
                inert={panel !== "kit"}
              >
                <ToolGroup title="Assets">
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        isActive
                        onClick={() => setPanel("asset")}
                      >
                        <RiArtboardLine />
                        <span>Flyer</span>
                        <RiArrowRightSLine className="ml-auto" />
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </ToolGroup>

                <ToolGroup title="Event">
                  <EventDetails details={details} update={updateDetails} />
                </ToolGroup>
                <ToolGroup title="Doors">
                  <DoorsDetails details={details} update={updateDetails} />
                </ToolGroup>
                <ToolGroup title="Venue">
                  <VenueDetails details={details} update={updateDetails} />
                </ToolGroup>
                <ToolGroup title="Lineup">
                  <LineupDetails details={details} update={updateDetails} />
                </ToolGroup>
                <ToolGroup title="Tickets & entry">
                  <TicketDetails details={details} update={updateDetails} />
                </ToolGroup>
                <ToolGroup title="Presenters">
                  <PresenterDetails details={details} update={updateDetails} />
                </ToolGroup>
              </div>

              {/* The focused asset's editor: the layers on it. */}
              <div
                className="no-scrollbar flex w-1/2 flex-col overflow-y-auto"
                inert={panel !== "asset"}
              >
                <SidebarGroup>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton onClick={() => setPanel("kit")}>
                        <RiArrowLeftSLine />
                        <span className="font-medium">Flyer</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroup>

                <ToolGroup title="Layers" grow>
                  <Layers
                    elements={elements}
                    details={details}
                    selectedIds={ids}
                    actions={actions}
                    onSelect={setSelectedIds}
                    onPatch={(id, change) => patch({ [id]: change })}
                  />
                </ToolGroup>
              </div>
            </div>
          </SidebarContent>
        </Sidebar>

        <SidebarInset className="min-h-0 min-w-0">
          {/* The left sidebar is a sheet on phones, so its own trigger is out
              of reach there. */}
          <SidebarTrigger className="absolute top-2 left-2 z-10 md:hidden" />
          <Canvas
            elements={elements}
            details={details}
            selectedIds={ids}
            background={background}
            menu={
              <ContextMenuContent className="w-52">
                <ElementMenuItems actions={actions} />
              </ContextMenuContent>
            }
            onSelect={setSelectedIds}
            onChange={patch}
          />
          {/* The toolbar: every element that can be added, then undo and
              redo, always in reach at the foot of the canvas. */}
          <div
            role="toolbar"
            aria-label="Elements"
            className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-xl border bg-popover p-1.5 shadow-lg"
          >
            {REGISTRY.map(({ type, enabled }) => (
              <ToolButton
                key={type}
                type={type}
                enabled={enabled}
                onAdd={() => insert([createElement()])}
              />
            ))}
            <Separator orientation="vertical" className="mx-1 h-6!" />
            <ActionButton
              label="Undo"
              icon={RiArrowGoBackLine}
              disabled={!canUndo}
              onClick={undo}
            />
            <ActionButton
              label="Redo"
              icon={RiArrowGoForwardLine}
              disabled={!canRedo}
              onClick={redo}
            />
          </div>
        </SidebarInset>

        {/* The design editor for the selection. */}
        <Sidebar
          side="right"
          collapsible="none"
          className="hidden border-l md:flex"
        >
          <SidebarHeader>
            <h2 className="px-2 py-1 text-xl font-extrabold uppercase leading-none text-primary">
              Design
            </h2>
          </SidebarHeader>
          <SidebarContent>
            <Inspector
              // A fresh editor per selection, so open menus don't carry over.
              key={ids.join() || "asset"}
              selection={selection}
              background={background}
              onChange={(change) =>
                patchSelection(
                  change,
                  `edit:${ids.join()}:${Object.keys(change).join()}`,
                )
              }
              onArrange={arrange}
              onBackgroundChange={(color) =>
                apply(
                  (current) => ({ ...current, background: color }),
                  "background",
                )
              }
            />
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>

      <DragOverlay dropAnimation={null}>
        {dragging && <ToolPreview type={dragging} />}
      </DragOverlay>
    </DndContext>
  );
}
