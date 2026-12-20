import {
  RiImageLine,
  RiPaintFill,
  RiSparklingLine,
  RiText,
  type RemixiconComponentType,
} from "@remixicon/react";
import { resolveText, type Details } from "./details";

// The flyer is the first asset in a kit. 4:5 is the Instagram feed portrait
// size. Element positions and sizes are in these pixels, whatever size the
// frame is shown at.
export const FLYER = { width: 1080, height: 1350 };

// The fonts an element can use. Each maps to a font the site already loads
// in the root layout.
export const FONTS = [
  { label: "Anton", value: "anton", family: "var(--font-anton)" },
  { label: "Figtree", value: "figtree", family: "var(--font-sans)" },
  { label: "Geist Mono", value: "geist-mono", family: "var(--font-geist-mono)" },
];

export type Align = "left" | "center" | "right";

export type ElementType = "text" | "background" | "image" | "effect";

// The design elements a flyer can be built from. Only the enabled ones can
// be placed so far.
export const REGISTRY: {
  type: ElementType;
  label: string;
  icon: RemixiconComponentType;
  enabled: boolean;
}[] = [
  { type: "text", label: "Text", icon: RiText, enabled: true },
  { type: "background", label: "Background", icon: RiPaintFill, enabled: false },
  { type: "image", label: "Image", icon: RiImageLine, enabled: false },
  { type: "effect", label: "Effect", icon: RiSparklingLine, enabled: false },
];

// An element placed on an asset. Height is not stored: text sets its own.
export type KitElement = {
  id: string;
  type: "text";
  // A name given in the layers list. Without one the layer shows its text.
  name: string;
  // Locked elements can't be picked or moved on the flyer.
  locked: boolean;
  hidden: boolean;
  x: number;
  y: number;
  width: number;
  text: string;
  font: string;
  fontSize: number;
  lineHeight: number;
  color: string;
  align: Align;
};

export const MIN_WIDTH = 40;
export const MIN_FONT_SIZE = 8;

// A new text element is plain body text; headings are made in the editor.
const DEFAULTS = {
  text: "Text",
  font: "figtree",
  fontSize: 72,
  lineHeight: 1.2,
  width: 600,
};

// A new element centred on a point in the frame; the middle of the frame
// when no point is given.
export function createElement(
  center = { x: FLYER.width / 2, y: FLYER.height / 2 },
): KitElement {
  const defaults = DEFAULTS;
  const height = defaults.fontSize * defaults.lineHeight;
  return {
    id: crypto.randomUUID(),
    type: "text",
    name: "",
    locked: false,
    hidden: false,
    ...defaults,
    x: Math.round(center.x - defaults.width / 2),
    y: Math.round(center.y - height / 2),
    color: "#ffffff",
    align: "center",
  };
}

export function fontFamily(font: string) {
  return FONTS.find((item) => item.value === font)?.family;
}

export function registryEntry(type: ElementType) {
  return REGISTRY.find((item) => item.type === type)!;
}

// What a layer is called in the layers list: its text as shown, like Figma.
export function layerName(element: KitElement, details: Details) {
  if (element.name.trim()) return element.name.trim();
  const shown = resolveText(element.text, details)
    .map((part) => part.text)
    .join("")
    .trim();
  return shown || registryEntry(element.type).label;
}

// An element's place and size in frame pixels. Height comes from the page,
// since text sets its own.
export type Box = { x: number; y: number; width: number; height: number };

export function measureBox(element: KitElement): Box {
  const node = document.querySelector<HTMLElement>(
    `[data-element-id="${element.id}"]`,
  );
  return {
    x: element.x,
    y: element.y,
    width: element.width,
    height: node?.offsetHeight ?? element.fontSize * element.lineHeight,
  };
}

export function unionBox(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
}

export const FRAME_BOX: Box = { x: 0, y: 0, ...FLYER };
