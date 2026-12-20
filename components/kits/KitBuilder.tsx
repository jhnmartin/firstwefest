"use client";

import { useEffect, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  RiArrowDownSLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArtboardLine,
  RiDeleteBinLine,
} from "@remixicon/react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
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
import { Inspector } from "./Inspector";
import { EMPTY_DETAILS, type Details } from "./details";
import {
  FLYER,
  REGISTRY,
  createElement,
  layerName,
  registryEntry,
  type ElementType,
  type KitElement,
} from "./model";

const LAYERS_DROP_ID = "layers";

// How far a new element steps down and right when it would land exactly on
// top of another, so a duplicate is visible.
const DUPLICATE_OFFSET = 24;

// Tools dragged off the toolbar land on whatever is under the pointer. Layers being
// reordered only look at the other layers.
const detectCollision: CollisionDetection = (args) => {
  if (!args.active.data.current?.sortable) return pointerWithin(args);
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (container) => container.data.current?.sortable,
    ),
  });
};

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

// One line in the layers list. Drag it to reorder.
function LayerItem({
  element,
  details,
  isSelected,
  onSelect,
  onRemove,
}: {
  element: KitElement;
  details: Details;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: element.id });
  const Icon = registryEntry(element.type).icon;

  return (
    <SidebarMenuItem
      ref={setNodeRef}
      className={cn(isDragging && "z-10 opacity-80")}
      style={{
        // Layers only move up and down.
        transform: transform ? `translateY(${transform.y}px)` : undefined,
        transition,
      }}
    >
      <SidebarMenuButton
        isActive={isSelected}
        onClick={onSelect}
        className="cursor-grab touch-none"
        {...attributes}
        {...listeners}
      >
        <Icon />
        <span>{layerName(element, details)}</span>
      </SidebarMenuButton>
      <SidebarMenuAction
        showOnHover
        aria-label="Delete element"
        onClick={onRemove}
      >
        <RiDeleteBinLine />
      </SidebarMenuAction>
    </SidebarMenuItem>
  );
}

// The elements on the focused asset, top-most first: the top of the list is
// the front of the flyer. Also a drop zone for tools, filling the
// rest of the sidebar.
function Layers({
  elements,
  details,
  selectedId,
  onSelect,
  onRemove,
}: {
  elements: KitElement[];
  details: Details;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: LAYERS_DROP_ID });
  const topFirst = [...elements].reverse();

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-1 flex-col rounded-md",
        isOver && "ring-2 ring-ring",
      )}
    >
      {elements.length === 0 ? (
        <Empty className="mx-2 mb-2 border">
          <EmptyHeader>
            <EmptyTitle>No elements yet</EmptyTitle>
            <EmptyDescription>
              Drag an element from the toolbar here or onto the flyer.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <SortableContext
          items={topFirst.map((element) => element.id)}
          strategy={verticalListSortingStrategy}
        >
          <SidebarMenu>
            {topFirst.map((element) => (
              <LayerItem
                key={element.id}
                element={element}
                details={details}
                isSelected={element.id === selectedId}
                onSelect={() => onSelect(element.id)}
                onRemove={() => onRemove(element.id)}
              />
            ))}
          </SidebarMenu>
        </SortableContext>
      )}
    </div>
  );
}

export function KitBuilder() {
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  const updateDetails = (patch: Partial<Details>) =>
    setDetails((current) => ({ ...current, ...patch }));
  const [elements, setElements] = useState<KitElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [background, setBackground] = useState("#0a0a0a");
  // The left sidebar is two panels: the kit, and the editor for the asset
  // picked from it, which slides in over the kit.
  const [panel, setPanel] = useState<"kit" | "asset">("kit");
  const [dragging, setDragging] = useState<ElementType | null>(null);

  // A small drag distance, so a click on a tool still counts.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  const selected = elements.find((element) => element.id === selectedId);

  function add(center?: { x: number; y: number }) {
    const element = createElement(center);
    // Step clear of anything sitting at exactly the same spot.
    while (
      elements.some((other) => other.x === element.x && other.y === element.y)
    ) {
      element.x += DUPLICATE_OFFSET;
      element.y += DUPLICATE_OFFSET;
    }
    setElements((current) => [...current, element]);
    setSelectedId(element.id);
  }

  function change(id: string, patch: Partial<KitElement>) {
    setElements((current) =>
      current.map((element) =>
        element.id === id ? { ...element, ...patch } : element,
      ),
    );
  }

  function remove(id: string) {
    setElements((current) => current.filter((element) => element.id !== id));
    setSelectedId((current) => (current === id ? null : current));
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
      // Place the element where the card was let go, in frame pixels.
      const scale = over.rect.width / FLYER.width;
      add({
        x: (dropped.left + dropped.width / 2 - over.rect.left) / scale,
        y: (dropped.top + dropped.height / 2 - over.rect.top) / scale,
      });
    } else {
      add();
    }
  }

  // Delete removes the selection and Escape clears it, unless typing.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "Escape") setSelectedId(null);
      if ((event.key === "Delete" || event.key === "Backspace") && selectedId) {
        event.preventDefault();
        setElements((current) =>
          current.filter((element) => element.id !== selectedId),
        );
        setSelectedId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId]);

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
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    onRemove={remove}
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
            selectedId={selectedId}
            background={background}
            onSelect={setSelectedId}
            onChange={change}
          />
          {/* The toolbar: every element that can be added, always in reach
              at the foot of the canvas. */}
          <div
            role="toolbar"
            aria-label="Elements"
            className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-xl border bg-popover p-1.5 shadow-lg"
          >
            {REGISTRY.map(({ type, enabled }) => (
              <ToolButton
                key={type}
                type={type}
                enabled={enabled}
                onAdd={() => add()}
              />
            ))}
          </div>
        </SidebarInset>

        {/* The design editor for the selected element. */}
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
              // A fresh editor per element, so open menus don't carry over.
              key={selected?.id ?? "asset"}
              element={selected}
              background={background}
              onChange={(patch) => selected && change(selected.id, patch)}
              onBackgroundChange={setBackground}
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
