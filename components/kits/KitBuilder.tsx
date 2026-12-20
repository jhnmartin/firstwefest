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
  RiCalendarLine,
  RiDeleteBinLine,
} from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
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
import { cn } from "@/lib/utils";
import { CANVAS_DROP_ID, Canvas } from "./Canvas";
import { Inspector } from "./Inspector";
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

// Registry cards land on whatever is under the pointer. Layers being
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

const TEXT_FIELDS = [
  {
    id: "doors-custom-text",
    label: "Doors custom text",
    placeholder: "e.g. Doors at 9, 21+",
  },
  { id: "venue-name", label: "Venue name", placeholder: "" },
  { id: "venue-address", label: "Venue address", placeholder: "" },
];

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

// A date picker with a time input beside it.
function DateTimeField({ id, label }: { id: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<Date | undefined>();

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button
                id={id}
                variant="outline"
                className="min-w-0 flex-1 justify-between font-normal"
              />
            }
          >
            <span className="truncate">
              {date
                ? date.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Pick a date"}
            </span>
            <RiCalendarLine data-icon="inline-end" />
          </PopoverTrigger>
          <PopoverContent className="w-auto overflow-hidden p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(next) => {
                setDate(next);
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <Input
          type="time"
          name={`${id}-time`}
          aria-label={`${label} time`}
          className="w-24 shrink-0"
        />
      </div>
    </Field>
  );
}

function RegistryCard({ type }: { type: ElementType }) {
  const { label, icon: Icon } = registryEntry(type);
  return (
    <Card className="size-20 justify-center py-0">
      <CardContent className="flex flex-col items-center gap-1.5 px-1">
        <Icon className="size-5 text-muted-foreground" />
        <CardTitle className="text-xs">{label}</CardTitle>
      </CardContent>
    </Card>
  );
}

// A registry card that can be dragged onto the canvas or the layers list,
// or clicked to add the element to the middle of the frame.
function RegistryItem({
  type,
  enabled,
  onAdd,
}: {
  type: ElementType;
  enabled: boolean;
  onAdd: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `registry-${type}`,
    data: { type },
    disabled: !enabled,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      disabled={!enabled}
      onClick={onAdd}
      className={cn(
        "block cursor-grab touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
        isDragging && "opacity-40",
      )}
      {...listeners}
      {...attributes}
    >
      <RegistryCard type={type} />
    </button>
  );
}

// One line in the layers list. Drag it to reorder.
function LayerItem({
  element,
  isSelected,
  onSelect,
  onRemove,
}: {
  element: KitElement;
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
        <span>{layerName(element)}</span>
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
// the front of the flyer. Also a drop zone for registry cards, filling the
// rest of the sidebar.
function Layers({
  elements,
  selectedId,
  onSelect,
  onRemove,
}: {
  elements: KitElement[];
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
              Drag an element here or onto the flyer.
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
  const [elements, setElements] = useState<KitElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [background, setBackground] = useState("#0a0a0a");
  // The left sidebar is two panels: the kit, and the editor for the asset
  // picked from it, which slides in over the kit.
  const [panel, setPanel] = useState<"kit" | "asset">("kit");
  const [dragging, setDragging] = useState<ElementType | null>(null);

  // A small drag distance, so a click on a registry card still counts.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  const selected = elements.find((element) => element.id === selectedId);

  function add(type: KitElement["type"], center?: { x: number; y: number }) {
    const element = createElement(type, center);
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

    const type = active.data.current?.type as KitElement["type"] | undefined;
    if (!type || !over) return;

    const dropped = active.rect.current.translated;
    if (over.id === CANVAS_DROP_ID && dropped) {
      // Place the element where the card was let go, in frame pixels.
      const scale = over.rect.width / FLYER.width;
      add(type, {
        x: (dropped.left + dropped.width / 2 - over.rect.left) / scale,
        y: (dropped.top + dropped.height / 2 - over.rect.top) / scale,
      });
    } else {
      add(type);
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
              {/* The kit: its assets and the event's details. */}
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

                <ToolGroup title="Details">
                  <FieldGroup className="px-2 pb-2">
                    <DateTimeField id="doors-open" label="Doors open" />
                    <DateTimeField id="doors-close" label="Doors close" />
                    {TEXT_FIELDS.map((field) => (
                      <Field key={field.id}>
                        <FieldLabel htmlFor={field.id}>{field.label}</FieldLabel>
                        <Input
                          id={field.id}
                          name={field.id}
                          placeholder={field.placeholder}
                          autoComplete="off"
                        />
                      </Field>
                    ))}
                  </FieldGroup>
                </ToolGroup>
              </div>

              {/* The focused asset's editor: the elements that can be added
                  and the layers already on it. */}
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

                <ToolGroup title="Elements">
                  {/* The component registry: one square card per design
                      element, scrolling sideways. */}
                  <ScrollArea
                    aria-label="Component registry"
                    className="w-full"
                  >
                    <ul className="flex w-max gap-2 px-2 pt-1 pb-3">
                      {REGISTRY.map(({ type, enabled }) => (
                        <li key={type}>
                          <RegistryItem
                            type={type}
                            enabled={enabled}
                            onAdd={() => add(type as KitElement["type"])}
                          />
                        </li>
                      ))}
                    </ul>
                    <ScrollBar orientation="horizontal" />
                  </ScrollArea>
                </ToolGroup>

                <ToolGroup title="Layers" grow>
                  <Layers
                    elements={elements}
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
            selectedId={selectedId}
            background={background}
            onSelect={setSelectedId}
            onChange={change}
          />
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
        {dragging && <RegistryCard type={dragging} />}
      </DragOverlay>
    </DndContext>
  );
}
