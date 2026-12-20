import {
  RiHeading,
  RiImageLine,
  RiPaintFill,
  RiSparklingLine,
  RiText,
  type RemixiconComponentType,
} from "@remixicon/react";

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

export type ElementType = "heading" | "text" | "background" | "image" | "effect";

// The design elements a flyer can be built from. Only the enabled ones can
// be placed so far.
export const REGISTRY: {
  type: ElementType;
  label: string;
  icon: RemixiconComponentType;
  enabled: boolean;
}[] = [
  { type: "heading", label: "Heading", icon: RiHeading, enabled: true },
  { type: "text", label: "Text", icon: RiText, enabled: true },
  { type: "background", label: "Background", icon: RiPaintFill, enabled: false },
  { type: "image", label: "Image", icon: RiImageLine, enabled: false },
  { type: "effect", label: "Effect", icon: RiSparklingLine, enabled: false },
];

// An element placed on an asset. Height is not stored: text sets its own.
export type KitElement = {
  id: string;
  type: "heading" | "text";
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

const DEFAULTS = {
  heading: {
    text: "HEADING",
    font: "anton",
    fontSize: 160,
    lineHeight: 1,
    width: 840,
  },
  text: {
    text: "Text",
    font: "figtree",
    fontSize: 48,
    lineHeight: 1.3,
    width: 600,
  },
};

// A new element centred on a point in the frame; the middle of the frame
// when no point is given.
export function createElement(
  type: KitElement["type"],
  center = { x: FLYER.width / 2, y: FLYER.height / 2 },
): KitElement {
  const defaults = DEFAULTS[type];
  const height = defaults.fontSize * defaults.lineHeight;
  return {
    id: crypto.randomUUID(),
    type,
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

// What a layer is called in the layers list: its text, like Figma.
export function layerName(element: KitElement) {
  return element.text.trim() || registryEntry(element.type).label;
}
