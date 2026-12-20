"use client";

import { useState } from "react";
import {
  RiAlignCenter,
  RiAlignLeft,
  RiAlignRight,
  RiArrowDownSLine,
  RiCalendarLine,
  RiHeading,
  RiImageLine,
  RiPaintFill,
  RiSparklingLine,
  RiText,
} from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

// The flyer is the first asset in a kit. 4:5 is the Instagram feed portrait
// size, 1080 × 1350.
const FLYER = { width: 1080, height: 1350 };

// Placeholder style options, to be refined. Each maps to a font the site
// already loads in the root layout.
const FONTS = [
  { label: "Anton", value: "anton", family: "var(--font-anton)" },
  { label: "Figtree", value: "figtree", family: "var(--font-sans)" },
  { label: "Geist Mono", value: "geist-mono", family: "var(--font-geist-mono)" },
];

type Align = "left" | "center" | "right";

type Kit = {
  title: string;
  headingFont: string;
  bodyFont: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  align: Align;
};

const DEFAULT_KIT: Kit = {
  title: "",
  headingFont: "anton",
  bodyFont: "figtree",
  backgroundColor: "#0a0a0a",
  textColor: "#ffffff",
  accentColor: "#bef264",
  align: "center",
};

const FONT_FIELDS = [
  { key: "headingFont", id: "heading-font", label: "Heading font" },
  { key: "bodyFont", id: "body-font", label: "Body font" },
] as const;

const COLOR_FIELDS = [
  { key: "backgroundColor", id: "background-color", label: "Background" },
  { key: "textColor", id: "text-color", label: "Text" },
  { key: "accentColor", id: "accent-color", label: "Accent" },
] as const;

const TEXT_FIELDS = [
  {
    id: "doors-custom-text",
    label: "Doors custom text",
    placeholder: "e.g. Doors at 9, 21+",
  },
  { id: "venue-name", label: "Venue name", placeholder: "" },
  { id: "venue-address", label: "Venue address", placeholder: "" },
];

// The design elements a flyer can be built from. Cards only for now.
const DESIGN_COMPONENTS = [
  { id: "heading", label: "Heading", icon: RiHeading },
  { id: "text", label: "Text", icon: RiText },
  { id: "background", label: "Background", icon: RiPaintFill },
  { id: "image", label: "Image", icon: RiImageLine },
  { id: "effect", label: "Effect", icon: RiSparklingLine },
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

export function KitBuilder() {
  const [kit, setKit] = useState<Kit>(DEFAULT_KIT);
  const update = (patch: Partial<Kit>) =>
    setKit((current) => ({ ...current, ...patch }));

  const headingFamily = FONTS.find(
    (font) => font.value === kit.headingFont,
  )?.family;

  return (
    <SidebarProvider className="h-svh">
      {/* The toolbox. Each tool is a collapsible group. It collapses to
          a narrow rail that keeps the trigger, and is a sheet on phones. */}
      <Sidebar collapsible="icon">
        <SidebarHeader className="flex-row items-center justify-between">
          <h1 className="px-2 py-1 text-xl font-extrabold uppercase leading-none text-primary group-data-[collapsible=icon]:hidden">
            Kits
          </h1>
          <SidebarTrigger />
        </SidebarHeader>
        <SidebarContent className="group-data-[collapsible=icon]:hidden">
          <ToolGroup title="Details">
            <FieldGroup className="px-2 pb-2">
              <Field>
                <FieldLabel htmlFor="event-title">Event title</FieldLabel>
                <Input
                  id="event-title"
                  name="event-title"
                  value={kit.title}
                  onChange={(event) => update({ title: event.target.value })}
                  autoComplete="off"
                />
              </Field>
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

          <ToolGroup title="Style">
            <FieldGroup className="px-2 pb-2">
              {FONT_FIELDS.map((field) => (
                <Field key={field.id}>
                  <FieldLabel htmlFor={field.id}>{field.label}</FieldLabel>
                  <Select
                    items={FONTS}
                    value={kit[field.key]}
                    onValueChange={(value) => {
                      if (value) update({ [field.key]: value });
                    }}
                  >
                    <SelectTrigger id={field.id} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {FONTS.map((font) => (
                          <SelectItem key={font.value} value={font.value}>
                            {font.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              ))}
              {COLOR_FIELDS.map((field) => (
                <Field key={field.id} orientation="horizontal">
                  <FieldLabel htmlFor={field.id}>{field.label}</FieldLabel>
                  <Input
                    id={field.id}
                    name={field.id}
                    type="color"
                    value={kit[field.key]}
                    onChange={(event) =>
                      update({ [field.key]: event.target.value })
                    }
                    className="w-12 p-0.5"
                  />
                </Field>
              ))}
              <Field>
                <FieldLabel>Text alignment</FieldLabel>
                <ToggleGroup
                  value={[kit.align]}
                  onValueChange={(value) => {
                    // Clicking the active item clears it; keep the current one.
                    if (value[0]) update({ align: value[0] as Align });
                  }}
                  variant="outline"
                  aria-label="Text alignment"
                >
                  <ToggleGroupItem value="left" aria-label="Left">
                    <RiAlignLeft />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="center" aria-label="Center">
                    <RiAlignCenter />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="right" aria-label="Right">
                    <RiAlignRight />
                  </ToggleGroupItem>
                </ToggleGroup>
              </Field>
            </FieldGroup>
          </ToolGroup>
        </SidebarContent>
      </Sidebar>

      <SidebarInset className="min-h-0 min-w-0">
        {/* The left sidebar is a sheet on phones, so its own trigger is out
            of reach there. */}
        <SidebarTrigger className="absolute top-2 left-2 z-10 md:hidden" />

        {/* The canvas. A size container, so the artboard can fit itself to
            whichever of the canvas's width or height runs out first. */}
        <div className="@container-[size] min-h-0 flex-1 bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] bg-size-[24px_24px] p-6 md:p-10">
          <div className="flex h-full flex-col items-center justify-center gap-3">
            {/* The flyer. Its own container, so text sizes in cqw scale with
                the artboard rather than the window. */}
            <div
              aria-label="Flyer"
              className="@container flex aspect-4/5 w-[min(100cqw,(100cqh-2rem)*4/5)] flex-col justify-center overflow-hidden rounded-lg border"
              style={{
                backgroundColor: kit.backgroundColor,
                color: kit.textColor,
                textAlign: kit.align,
              }}
            >
              <p
                className="px-[8cqw] text-[14cqw] uppercase leading-none wrap-break-word"
                style={{
                  fontFamily: headingFamily,
                  opacity: kit.title ? 1 : 0.3,
                }}
              >
                {kit.title || "Event title"}
              </p>
            </div>
            <p className="h-5 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Initial flyer · 4:5 · {FLYER.width} × {FLYER.height}
            </p>
          </div>
        </div>
      </SidebarInset>

      {/* Design tools will move here from the left sidebar once they work. */}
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
          {/* The component registry: one square card per design element,
              scrolling sideways. */}
          <ScrollArea aria-label="Component registry" className="w-full">
            <ul className="flex w-max gap-2 px-2 pb-3">
              {DESIGN_COMPONENTS.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <Card size="sm" className="size-30 justify-between">
                    <CardContent>
                      <Icon className="size-6 text-muted-foreground" />
                    </CardContent>
                    <CardHeader>
                      <CardTitle>{label}</CardTitle>
                    </CardHeader>
                  </Card>
                </li>
              ))}
            </ul>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}
