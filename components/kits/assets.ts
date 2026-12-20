import { DEFAULT_BACKGROUND, type Background, type KitElement } from "./model";

// Print sizes are in inches and built at 300 dots per inch, with an eighth
// of an inch of bleed past the trim on every side and a quarter of an inch
// of safe margin inside it.
const DPI = 300;
const BLEED_IN = 0.125;
const SAFE_IN = 0.25;

type Preset = {
  id: string;
  name: string;
  // Pixels for screens, inches for print.
  width: number;
  height: number;
  print?: boolean;
};

// Every size a kit can hold. Nightlife runs on a short list of them.
export const PRESET_GROUPS: { label: string; presets: Preset[] }[] = [
  {
    label: "Social",
    presets: [
      { id: "feed-portrait", name: "Flyer", width: 1080, height: 1350 },
      { id: "story", name: "Story / Reel", width: 1080, height: 1920 },
      { id: "square", name: "Square post", width: 1080, height: 1080 },
      { id: "landscape", name: "Event cover", width: 1920, height: 1080 },
      { id: "link-preview", name: "Link preview", width: 1200, height: 630 },
    ],
  },
  {
    label: "Print",
    presets: [
      {
        id: "poster-11x17",
        name: "Poster 11 × 17",
        width: 11,
        height: 17,
        print: true,
      },
      {
        id: "poster-18x24",
        name: "Poster 18 × 24",
        width: 18,
        height: 24,
        print: true,
      },
      {
        id: "poster-24x36",
        name: "Poster 24 × 36",
        width: 24,
        height: 36,
        print: true,
      },
      {
        id: "handbill-4x6",
        name: "Handbill 4 × 6",
        width: 4,
        height: 6,
        print: true,
      },
      {
        id: "handbill-5x7",
        name: "Handbill 5 × 7",
        width: 5,
        height: 7,
        print: true,
      },
      {
        id: "table-tent",
        name: "Table tent 4 × 6",
        width: 4,
        height: 6,
        print: true,
      },
      {
        id: "ticket",
        name: "Ticket 5.5 × 2",
        width: 5.5,
        height: 2,
        print: true,
      },
    ],
  },
  {
    label: "Screens",
    presets: [
      { id: "tv-landscape", name: "TV landscape", width: 1920, height: 1080 },
      { id: "tv-portrait", name: "TV portrait", width: 1080, height: 1920 },
      { id: "tv-4k", name: "TV 4K", width: 3840, height: 2160 },
    ],
  },
  {
    label: "On-site",
    presets: [
      {
        id: "wristband",
        name: "Wristband 10 × 1",
        width: 10,
        height: 1,
        print: true,
      },
      { id: "badge", name: "Badge 4 × 6", width: 4, height: 6, print: true },
      {
        id: "drink-ticket",
        name: "Drink ticket 3.5 × 2",
        width: 3.5,
        height: 2,
        print: true,
      },
      {
        id: "set-times",
        name: "Set-time board 18 × 24",
        width: 18,
        height: 24,
        print: true,
      },
      { id: "sign", name: "Sign 24 × 18", width: 24, height: 18, print: true },
    ],
  },
  {
    label: "Custom",
    presets: [{ id: "custom", name: "Custom size", width: 1080, height: 1080 }],
  },
];

const PRESETS = PRESET_GROUPS.flatMap((group) => group.presets);

export function presetSize(preset: Preset) {
  return preset.print
    ? `${preset.width} × ${preset.height} in`
    : `${preset.width} × ${preset.height}`;
}

// One design in the kit. Width and height are the full canvas in pixels,
// bleed included; elements are placed in those pixels.
export type Asset = {
  id: string;
  name: string;
  presetId: string;
  width: number;
  height: number;
  // For print: how far in from the canvas edge the sheet is trimmed, and
  // how far in from the trim the safe area starts. Zero otherwise.
  bleed: number;
  safe: number;
  elements: KitElement[];
  background: Background;
};

// The first asset is made while the page renders on the server, where ids
// have to come out the same every time, so it is given one.
export function createAsset(
  presetId: string,
  id: string = crypto.randomUUID(),
): Asset {
  const preset = PRESETS.find((item) => item.id === presetId)!;
  const bleed = preset.print ? BLEED_IN * DPI : 0;
  const pixels = (size: number) =>
    preset.print ? Math.round(size * DPI + bleed * 2) : size;
  return {
    id,
    name: preset.name,
    presetId,
    width: pixels(preset.width),
    height: pixels(preset.height),
    bleed,
    safe: preset.print ? SAFE_IN * DPI : 0,
    elements: [],
    background: DEFAULT_BACKGROUND,
  };
}

// An asset's size as a person would say it.
export function assetSize(asset: Asset) {
  if (!asset.bleed) return `${asset.width} × ${asset.height} px`;
  const inches = (pixels: number) =>
    Number(((pixels - asset.bleed * 2) / DPI).toFixed(2));
  return `${inches(asset.width)} × ${inches(asset.height)} in`;
}
