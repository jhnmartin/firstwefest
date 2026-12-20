"use client";

import { useEffect, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  RiArrowDownSLine,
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
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen>
      <SidebarGroup>
        <SidebarGroupLabel render={<CollapsibleTrigger />}>
          {title}
          <RiArrowDownSLine className="ml-auto transition-transform in-data-panel-open:rotate-180" />
        </SidebarGroupLabel>
        <CollapsibleContent>
          <SidebarGroupContent>{children}</SidebarGroupContent>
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

// The elements on the focused asset, top-most first. Also a drop zone for
// registry cards.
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

  return (
    <div
      ref={setNodeRef}
      className={cn("rounded-md", isOver && "ring-2 ring-ring")}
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
        <SidebarMenu>
          {[...elements].reverse().map((element) => {
            const Icon = registryEntry(element.type).icon;
            return (
              <SidebarMenuItem key={element.id}>
                <SidebarMenuButton
                  isActive={element.id === selectedId}
                  onClick={() => onSelect(element.id)}
                >
                  <Icon />
                  <span>{layerName(element)}</span>
                </SidebarMenuButton>
                <SidebarMenuAction
                  showOnHover
                  aria-label="Delete element"
                  onClick={() => onRemove(element.id)}
                >
                  <RiDeleteBinLine />
                </SidebarMenuAction>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      )}
    </div>
  );
}

export function KitBuilder() {
  const [elements, setElements] = useState<KitElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [background, setBackground] = useState("#0a0a0a");
  const [dragging, setDragging] = useState<ElementType | null>(null);

  // A small drag distance, so a click on a registry card still counts.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  const selected = elements.find((element) => element.id === selectedId);

  function add(type: KitElement["type"], center?: { x: number; y: number }) {
    const element = createElement(type, center);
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
      sensors={sensors}
      onDragStart={({ active }) =>
        setDragging((active.data.current?.type as ElementType) ?? null)
      }
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <SidebarProvider className="h-svh">
        {/* What is in the kit: its assets, the event's details, the elements
            that can be added and the layers on the focused asset. It
            collapses to a narrow rail that keeps the trigger. */}
        <Sidebar collapsible="icon">
          <SidebarHeader className="flex-row items-center justify-between">
            <h1 className="px-2 py-1 text-xl font-extrabold uppercase leading-none text-primary group-data-[collapsible=icon]:hidden">
              Kits
            </h1>
            <SidebarTrigger />
          </SidebarHeader>
          <SidebarContent className="group-data-[collapsible=icon]:hidden">
            <ToolGroup title="Assets">
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive>
                    <RiArtboardLine />
                    <span>Flyer</span>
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

            <ToolGroup title="Elements">
              {/* The component registry: one square card per design element,
                  scrolling sideways. */}
              <ScrollArea aria-label="Component registry" className="w-full">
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

            <ToolGroup title="Layers">
              <Layers
                elements={elements}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onRemove={remove}
              />
            </ToolGroup>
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
