import type { Metadata } from "next";
import {
  RiAlignCenter,
  RiAlignLeft,
  RiAlignRight,
  RiArrowDownSLine,
} from "@remixicon/react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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

export const metadata: Metadata = {
  title: "Kits — FirstWeFest",
  robots: { index: false },
};

// The flyer is the first asset in a kit. 4:5 is the Instagram feed portrait
// size, 1080 × 1350.
const FLYER = { width: 1080, height: 1350 };

// The event details a kit is built from. Nothing reads these yet.
const DETAIL_FIELDS = [
  { id: "event-title", label: "Event title", type: "text", placeholder: "" },
  { id: "doors-open", label: "Doors open", type: "time", placeholder: "" },
  { id: "doors-close", label: "Doors close", type: "time", placeholder: "" },
  {
    id: "doors-custom-text",
    label: "Doors custom text",
    type: "text",
    placeholder: "e.g. Doors at 9, 21+",
  },
  { id: "venue-name", label: "Venue name", type: "text", placeholder: "" },
  {
    id: "venue-address",
    label: "Venue address",
    type: "text",
    placeholder: "",
  },
];

// Placeholder style options, to be refined.
const FONTS = [
  { label: "Anton", value: "anton" },
  { label: "Figtree", value: "figtree" },
  { label: "Geist Mono", value: "geist-mono" },
];

const FONT_FIELDS = [
  { id: "heading-font", label: "Heading font", defaultValue: "anton" },
  { id: "body-font", label: "Body font", defaultValue: "figtree" },
];

const COLOR_FIELDS = [
  { id: "background-color", label: "Background", defaultValue: "#0a0a0a" },
  { id: "text-color", label: "Text", defaultValue: "#ffffff" },
  { id: "accent-color", label: "Accent", defaultValue: "#bef264" },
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

export default function KitsPage() {
  return (
    <SidebarProvider className="h-svh">
      {/* The toolbox. Each tool is a collapsible group. On phones the
          sidebar becomes a sheet opened from the trigger in the top bar. */}
      <Sidebar>
        <SidebarHeader>
          <h1 className="px-2 py-1 text-xl font-extrabold uppercase leading-none text-primary">
            Kits
          </h1>
        </SidebarHeader>
        <SidebarContent>
          <ToolGroup title="Details">
            <FieldGroup className="px-2 pb-2">
              {DETAIL_FIELDS.map((field) => (
                <Field key={field.id}>
                  <FieldLabel htmlFor={field.id}>{field.label}</FieldLabel>
                  <Input
                    id={field.id}
                    name={field.id}
                    type={field.type}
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
                  <Select items={FONTS} defaultValue={field.defaultValue}>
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
                    defaultValue={field.defaultValue}
                    className="w-12 p-0.5"
                  />
                </Field>
              ))}
              <Field>
                <FieldLabel>Text alignment</FieldLabel>
                <ToggleGroup
                  defaultValue={["center"]}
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
        <header className="flex shrink-0 items-center justify-between gap-6 border-b px-3 py-2 md:px-4">
          <SidebarTrigger />
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Untitled event
          </p>
        </header>

        {/* The canvas. A size container, so the artboard can fit itself to
            whichever of the canvas's width or height runs out first. */}
        <div className="@container-[size] min-h-0 flex-1 bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] bg-size-[24px_24px] p-6 md:p-10">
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
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
