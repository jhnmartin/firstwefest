import {
  RiImageLine,
  RiPaintFill,
  RiSparklingLine,
  RiText,
  type RemixiconComponentType,
} from "@remixicon/react";
import { resolveText, type Details } from "./details";

// An asset's canvas, in pixels. Element positions and sizes are in these
// pixels, whatever size the frame is shown at.
export type Size = { width: number; height: number };

// The fonts an element can use. Each maps to a font the site already loads
// in the root layout.
export const FONTS = [
  { label: "Anton", value: "anton", family: "var(--font-anton)" },
  { label: "Figtree", value: "figtree", family: "var(--font-sans)" },
  {
    label: "Geist Mono",
    value: "geist-mono",
    family: "var(--font-geist-mono)",
  },
];

export const WEIGHTS = [
  { label: "Light", value: "300" },
  { label: "Regular", value: "400" },
  { label: "Medium", value: "500" },
  { label: "Semibold", value: "600" },
  { label: "Bold", value: "700" },
  { label: "Extrabold", value: "800" },
  { label: "Black", value: "900" },
];

export const CASES = [
  { label: "As typed", value: "none" },
  { label: "UPPERCASE", value: "uppercase" },
  { label: "lowercase", value: "lowercase" },
  { label: "Title Case", value: "capitalize" },
] as const;

export const BLENDS = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "soft-light",
  "hard-light",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "difference",
].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1).replace("-", " "),
}));

export const FITS = [
  { label: "Fill", value: "cover" },
  { label: "Fit", value: "contain" },
  { label: "Stretch", value: "fill" },
] as const;

export const EFFECTS = [
  { label: "Grain", value: "grain" },
  { label: "Blur", value: "blur" },
  { label: "Glow", value: "glow" },
] as const;

export type Align = "left" | "center" | "right";
export type TextCase = (typeof CASES)[number]["value"];
export type Fit = (typeof FITS)[number]["value"];
export type EffectKind = (typeof EFFECTS)[number]["value"];

export type ElementType = "text" | "image" | "effect";
export type ToolType = ElementType | "background";

// The toolbar. Background is not an element: every asset has exactly one,
// so its tool opens it for editing instead of adding a layer.
export const REGISTRY: {
  type: ToolType;
  label: string;
  icon: RemixiconComponentType;
}[] = [
  { type: "text", label: "Text", icon: RiText },
  { type: "background", label: "Background", icon: RiPaintFill },
  { type: "image", label: "Image", icon: RiImageLine },
  { type: "effect", label: "Effect", icon: RiSparklingLine },
];

// What every element placed on an asset has.
type Base = {
  id: string;
  // A name given in the layers list. Without one the layer names itself.
  name: string;
  // Locked elements can't be picked or moved on the flyer.
  locked: boolean;
  hidden: boolean;
  x: number;
  y: number;
  width: number;
  // 0 to 100.
  opacity: number;
  blend: string;
};

// Text has no stored height: it is as tall as its lines.
export type TextElement = Base & {
  type: "text";
  text: string;
  font: string;
  weight: string;
  fontSize: number;
  lineHeight: number;
  // Hundredths of an em.
  letterSpacing: number;
  textCase: TextCase;
  color: string;
  align: Align;
  strokeWidth: number;
  strokeColor: string;
  shadow: boolean;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;
  shadowColor: string;
};

export type ImageElement = Base & {
  type: "image";
  height: number;
  // Empty until a picture is chosen.
  src: string;
  fit: Fit;
  // Cropping: how far in the picture is zoomed (1 is none) and which part
  // stays in view, as percentages across and down.
  zoom: number;
  focusX: number;
  focusY: number;
  radius: number;
  // Filters. 100 leaves brightness, contrast and saturation untouched.
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: number;
  blur: number;
};

// A treatment laid over whatever is beneath it.
export type EffectElement = Base & {
  type: "effect";
  height: number;
  kind: EffectKind;
  // 0 to 100.
  amount: number;
  color: string;
};

export type KitElement = TextElement | ImageElement | EffectElement;

// A change to an element, of any type.
export type ElementPatch = Partial<
  Omit<TextElement, "type"> &
    Omit<ImageElement, "type"> &
    Omit<EffectElement, "type">
>;

export function patched(element: KitElement, patch: ElementPatch) {
  return { ...element, ...patch } as KitElement;
}

export type BackgroundKind = "solid" | "gradient" | "image";

export type Background = {
  kind: BackgroundKind;
  color: string;
  // Gradient.
  from: string;
  to: string;
  angle: number;
  // Image, with a black wash over it (0 to 100) to keep text readable.
  src: string;
  dim: number;
};

export const DEFAULT_BACKGROUND: Background = {
  kind: "solid",
  color: "#0a0a0a",
  from: "#1e1b4b",
  to: "#0a0a0a",
  angle: 180,
  src: "",
  dim: 30,
};

export function backgroundStyle(background: Background): React.CSSProperties {
  if (background.kind === "gradient") {
    return {
      backgroundImage: `linear-gradient(${background.angle}deg, ${background.from}, ${background.to})`,
    };
  }
  if (background.kind === "image" && background.src) {
    const wash = `rgb(0 0 0 / ${background.dim}%)`;
    return {
      backgroundColor: background.color,
      backgroundImage: `linear-gradient(${wash}, ${wash}), url("${background.src}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  return { backgroundColor: background.color };
}

export const MIN_SIZE = 20;
export const MIN_FONT_SIZE = 8;

// The blend each effect starts on, and switches to when its kind changes.
export const EFFECT_BLEND: Record<EffectKind, string> = {
  grain: "overlay",
  blur: "normal",
  glow: "screen",
};

// How much bigger than the flyer an asset is, by area, so new elements come
// in at a sensible size on a wristband and a poster alike.
export function sizeScale(size: Size) {
  return Math.sqrt((size.width * size.height) / (1080 * 1350));
}

// A new element centred on a point in the frame; the middle of the frame
// when no point is given. Effects start covering the whole frame. Sizes are
// worked out for a 1080-pixel flyer and scaled to the asset.
export function createElement(
  type: ElementType,
  size: Size,
  center = { x: size.width / 2, y: size.height / 2 },
): KitElement {
  const scale = sizeScale(size);
  const scaled = (value: number) => Math.round(value * scale);
  const base = {
    id: crypto.randomUUID(),
    name: "",
    locked: false,
    hidden: false,
    opacity: 100,
    blend: "normal",
  };
  const centred = (width: number, height: number) => ({
    width,
    x: Math.round(center.x - width / 2),
    y: Math.round(center.y - height / 2),
  });

  if (type === "image") {
    return {
      ...base,
      ...centred(scaled(600), scaled(400)),
      type,
      height: scaled(400),
      src: "",
      fit: "cover",
      zoom: 1,
      focusX: 50,
      focusY: 50,
      radius: 0,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      grayscale: 0,
      blur: 0,
    };
  }
  if (type === "effect") {
    return {
      ...base,
      type,
      x: 0,
      y: 0,
      width: size.width,
      height: size.height,
      kind: "grain",
      amount: 50,
      color: "#a855f7",
      blend: EFFECT_BLEND.grain,
    };
  }
  // Plain body text; headings are made in the editor.
  const fontSize = scaled(72);
  const lineHeight = 1.2;
  return {
    ...base,
    ...centred(scaled(600), fontSize * lineHeight),
    type,
    text: "Text",
    font: "figtree",
    weight: "400",
    fontSize,
    lineHeight,
    letterSpacing: 0,
    textCase: "none",
    color: "#ffffff",
    align: "center",
    strokeWidth: 0,
    strokeColor: "#000000",
    shadow: false,
    shadowX: 0,
    shadowY: scaled(8),
    shadowBlur: scaled(24),
    shadowColor: "#000000",
  };
}

export function fontFamily(font: string) {
  return FONTS.find((item) => item.value === font)?.family;
}

export function registryEntry(type: ToolType) {
  return REGISTRY.find((item) => item.type === type)!;
}

// What a layer is called in the layers list: its own name if it has one,
// else its text as shown, like Figma, or what kind of thing it is.
export function layerName(element: KitElement, details: Details) {
  if (element.name.trim()) return element.name.trim();
  if (element.type === "effect") {
    return EFFECTS.find((effect) => effect.value === element.kind)!.label;
  }
  if (element.type === "text") {
    const shown = resolveText(element.text, details)
      .map((part) => part.text)
      .join("")
      .trim();
    if (shown) return shown;
  }
  return registryEntry(element.type).label;
}

// An element's place and size in frame pixels. Text's height comes from the
// page, since it sets its own.
export type Box = { x: number; y: number; width: number; height: number };

export function measureBox(element: KitElement): Box {
  const { x, y, width } = element;
  if (element.type !== "text") return { x, y, width, height: element.height };
  const node = document.querySelector<HTMLElement>(
    `[data-element-id="${element.id}"]`,
  );
  return {
    x,
    y,
    width,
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
