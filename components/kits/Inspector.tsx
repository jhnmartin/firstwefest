"use client";

import { useRef } from "react";
import {
  RiAlignCenter,
  RiAlignItemBottomLine,
  RiAlignItemHorizontalCenterLine,
  RiAlignItemLeftLine,
  RiAlignItemRightLine,
  RiAlignItemTopLine,
  RiAlignItemVerticalCenterLine,
  RiAlignLeft,
  RiAlignRight,
  RiBracesLine,
  RiImageAddLine,
  RiLayoutColumnLine,
  RiLayoutRowLine,
  type RemixiconComponentType,
} from "@remixicon/react";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { assetSize, type Asset } from "./assets";
import { TOKEN_GROUPS, tokenText } from "./details";
import {
  BLENDS,
  CASES,
  EFFECTS,
  EFFECT_BLEND,
  FITS,
  FONTS,
  MIN_FONT_SIZE,
  MIN_SIZE,
  WEIGHTS,
  type Align,
  type Background,
  type BackgroundKind,
  type EffectElement,
  type EffectKind,
  type ElementPatch,
  type ImageElement,
  type KitElement,
  type TextElement,
} from "./model";

type Change = (patch: ElementPatch) => void;

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <FieldSet>
      <FieldLegend>{title}</FieldLegend>
      {children}
    </FieldSet>
  );
}

// Fields side by side.
function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}

function NumberField({
  id,
  label,
  value,
  min,
  step,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min?: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="number"
        value={value}
        min={min}
        step={step}
        onChange={(event) => {
          const next = event.target.valueAsNumber;
          if (!Number.isNaN(next)) onChange(Math.max(min ?? -Infinity, next));
        }}
      />
    </Field>
  );
}

function SliderField({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  return (
    <Field>
      <div className="flex items-center justify-between">
        <FieldLabel>{label}</FieldLabel>
        <span className="text-xs text-muted-foreground tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <Slider
        aria-label={label}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(next) => onChange(Array.isArray(next) ? next[0] : next)}
      />
    </Field>
  );
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="p-0.5"
      />
    </Field>
  );
}

function SelectField<Value extends string>({
  id,
  label,
  value,
  items,
  onChange,
}: {
  id: string;
  label: string;
  value: Value;
  items: readonly { label: string; value: Value }[];
  onChange: (value: Value) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next as Value);
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

export type Arrange =
  | "left"
  | "center"
  | "right"
  | "top"
  | "middle"
  | "bottom"
  | "distribute-x"
  | "distribute-y";

const ALIGN: { id: Arrange; label: string; icon: RemixiconComponentType }[][] =
  [
    [
      { id: "left", label: "Align left", icon: RiAlignItemLeftLine },
      {
        id: "center",
        label: "Align centre",
        icon: RiAlignItemHorizontalCenterLine,
      },
      { id: "right", label: "Align right", icon: RiAlignItemRightLine },
    ],
    [
      { id: "top", label: "Align top", icon: RiAlignItemTopLine },
      {
        id: "middle",
        label: "Align middle",
        icon: RiAlignItemVerticalCenterLine,
      },
      { id: "bottom", label: "Align bottom", icon: RiAlignItemBottomLine },
    ],
    [
      {
        id: "distribute-x",
        label: "Distribute horizontally",
        icon: RiLayoutColumnLine,
      },
      {
        id: "distribute-y",
        label: "Distribute vertically",
        icon: RiLayoutRowLine,
      },
    ],
  ];

// Align and distribute. One element lines up with the flyer; several line up
// with each other. Distributing needs three or more.
function ArrangeTools({
  count,
  onArrange,
}: {
  count: number;
  onArrange: (arrange: Arrange) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {ALIGN.map((group, index) => (
        <ButtonGroup key={index}>
          {group.map(({ id, label, icon: Icon }) => (
            <Tooltip key={id}>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={label}
                    disabled={id.startsWith("distribute") && count < 3}
                    onClick={() => onArrange(id)}
                  />
                }
              >
                <Icon />
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          ))}
        </ButtonGroup>
      ))}
    </div>
  );
}

// The element's text, with a menu that drops a detail field in at the caret.
function TextEditor({
  text,
  onChange,
}: {
  text: string;
  onChange: (text: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function insert(label: string) {
    const area = ref.current;
    const start = area?.selectionStart ?? text.length;
    const end = area?.selectionEnd ?? text.length;
    const token = tokenText(label);
    onChange(text.slice(0, start) + token + text.slice(end));
    // Put the caret after the field once the new text is in.
    requestAnimationFrame(() => {
      area?.focus();
      area?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <Field>
      <FieldLabel htmlFor="element-text">Text</FieldLabel>
      <Textarea
        ref={ref}
        id="element-text"
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          <RiBracesLine data-icon="inline-start" />
          Insert detail
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          {TOKEN_GROUPS.map((group) => (
            <DropdownMenuGroup key={group.label}>
              <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
              {group.tokens.map((token) => (
                <DropdownMenuItem
                  key={token.label}
                  onClick={() => insert(token.label)}
                >
                  {token.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </Field>
  );
}

function TextControls({
  element,
  onChange,
}: {
  element: TextElement;
  onChange: Change;
}) {
  return (
    <>
      <Section title="Text">
        <TextEditor
          text={element.text}
          onChange={(text) => onChange({ text })}
        />
        <SelectField
          id="element-font"
          label="Font"
          value={element.font}
          items={FONTS}
          onChange={(font) => onChange({ font })}
        />
        <Row>
          <SelectField
            id="element-weight"
            label="Weight"
            value={element.weight}
            items={WEIGHTS}
            onChange={(weight) => onChange({ weight })}
          />
          <NumberField
            id="element-font-size"
            label="Size"
            value={element.fontSize}
            min={MIN_FONT_SIZE}
            onChange={(fontSize) => onChange({ fontSize })}
          />
        </Row>
        <Row>
          <NumberField
            id="element-line-height"
            label="Line height"
            value={element.lineHeight}
            min={0.5}
            step={0.05}
            onChange={(lineHeight) => onChange({ lineHeight })}
          />
          <NumberField
            id="element-letter-spacing"
            label="Spacing"
            value={element.letterSpacing}
            onChange={(letterSpacing) => onChange({ letterSpacing })}
          />
        </Row>
        <Row>
          <SelectField
            id="element-case"
            label="Case"
            value={element.textCase}
            items={CASES}
            onChange={(textCase) => onChange({ textCase })}
          />
          <ColorField
            id="element-color"
            label="Color"
            value={element.color}
            onChange={(color) => onChange({ color })}
          />
        </Row>
        <Field>
          <FieldLabel>Alignment</FieldLabel>
          <ToggleGroup
            value={[element.align]}
            onValueChange={(value) => {
              // Clicking the active item clears it; keep the current one.
              if (value[0]) onChange({ align: value[0] as Align });
            }}
            variant="outline"
            aria-label="Alignment"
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
      </Section>

      <Section title="Outline">
        <Row>
          <NumberField
            id="element-stroke-width"
            label="Width"
            value={element.strokeWidth}
            min={0}
            onChange={(strokeWidth) => onChange({ strokeWidth })}
          />
          <ColorField
            id="element-stroke-color"
            label="Color"
            value={element.strokeColor}
            onChange={(strokeColor) => onChange({ strokeColor })}
          />
        </Row>
      </Section>

      <Section title="Shadow">
        <Field orientation="horizontal">
          <FieldLabel htmlFor="element-shadow">Show shadow</FieldLabel>
          <Switch
            id="element-shadow"
            checked={element.shadow}
            onCheckedChange={(shadow) => onChange({ shadow })}
          />
        </Field>
        {element.shadow && (
          <>
            <Row>
              <NumberField
                id="element-shadow-x"
                label="X"
                value={element.shadowX}
                onChange={(shadowX) => onChange({ shadowX })}
              />
              <NumberField
                id="element-shadow-y"
                label="Y"
                value={element.shadowY}
                onChange={(shadowY) => onChange({ shadowY })}
              />
            </Row>
            <Row>
              <NumberField
                id="element-shadow-blur"
                label="Blur"
                value={element.shadowBlur}
                min={0}
                onChange={(shadowBlur) => onChange({ shadowBlur })}
              />
              <ColorField
                id="element-shadow-color"
                label="Color"
                value={element.shadowColor}
                onChange={(shadowColor) => onChange({ shadowColor })}
              />
            </Row>
          </>
        )}
      </Section>
    </>
  );
}

function ImageControls({
  element,
  onChange,
  onPick,
}: {
  element: ImageElement;
  onChange: Change;
  onPick: () => void;
}) {
  return (
    <>
      <Section title="Image">
        <Button variant="outline" onClick={onPick}>
          <RiImageAddLine data-icon="inline-start" />
          {element.src ? "Replace image" : "Choose image"}
        </Button>
        <Row>
          <SelectField
            id="element-fit"
            label="Fit"
            value={element.fit}
            items={FITS}
            onChange={(fit) => onChange({ fit })}
          />
          <NumberField
            id="element-radius"
            label="Corner radius"
            value={element.radius}
            min={0}
            onChange={(radius) => onChange({ radius })}
          />
        </Row>
      </Section>

      <Section title="Crop">
        <SliderField
          label="Zoom"
          value={element.zoom}
          min={1}
          max={4}
          step={0.05}
          unit="×"
          onChange={(zoom) => onChange({ zoom })}
        />
        <SliderField
          label="Across"
          value={element.focusX}
          unit="%"
          onChange={(focusX) => onChange({ focusX })}
        />
        <SliderField
          label="Down"
          value={element.focusY}
          unit="%"
          onChange={(focusY) => onChange({ focusY })}
        />
      </Section>

      <Section title="Adjust">
        <SliderField
          label="Brightness"
          value={element.brightness}
          max={200}
          unit="%"
          onChange={(brightness) => onChange({ brightness })}
        />
        <SliderField
          label="Contrast"
          value={element.contrast}
          max={200}
          unit="%"
          onChange={(contrast) => onChange({ contrast })}
        />
        <SliderField
          label="Saturation"
          value={element.saturation}
          max={200}
          unit="%"
          onChange={(saturation) => onChange({ saturation })}
        />
        <SliderField
          label="Black & white"
          value={element.grayscale}
          unit="%"
          onChange={(grayscale) => onChange({ grayscale })}
        />
        <SliderField
          label="Blur"
          value={element.blur}
          max={40}
          unit="px"
          onChange={(blur) => onChange({ blur })}
        />
      </Section>
    </>
  );
}

function EffectControls({
  element,
  onChange,
}: {
  element: EffectElement;
  onChange: Change;
}) {
  return (
    <Section title="Effect">
      <SelectField<EffectKind>
        id="element-kind"
        label="Type"
        value={element.kind}
        items={EFFECTS}
        // Each effect has the blend that suits it.
        onChange={(kind) => onChange({ kind, blend: EFFECT_BLEND[kind] })}
      />
      <SliderField
        label="Amount"
        value={element.amount}
        unit="%"
        onChange={(amount) => onChange({ amount })}
      />
      {element.kind === "glow" && (
        <ColorField
          id="element-effect-color"
          label="Color"
          value={element.color}
          onChange={(color) => onChange({ color })}
        />
      )}
    </Section>
  );
}

const BACKGROUND_KINDS: { label: string; value: BackgroundKind }[] = [
  { label: "Solid", value: "solid" },
  { label: "Gradient", value: "gradient" },
  { label: "Image", value: "image" },
];

// The asset's own background: a colour, a gradient or a picture.
function BackgroundControls({
  background,
  onChange,
  onPick,
}: {
  background: Background;
  onChange: (patch: Partial<Background>) => void;
  onPick: () => void;
}) {
  return (
    <Section title="Background">
      <ToggleGroup
        value={[background.kind]}
        onValueChange={(value) => {
          if (value[0]) onChange({ kind: value[0] as BackgroundKind });
        }}
        variant="outline"
        aria-label="Background type"
      >
        {BACKGROUND_KINDS.map((kind) => (
          <ToggleGroupItem key={kind.value} value={kind.value}>
            {kind.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {background.kind === "solid" && (
        <ColorField
          id="background-color"
          label="Color"
          value={background.color}
          onChange={(color) => onChange({ color })}
        />
      )}
      {background.kind === "gradient" && (
        <>
          <Row>
            <ColorField
              id="background-from"
              label="From"
              value={background.from}
              onChange={(from) => onChange({ from })}
            />
            <ColorField
              id="background-to"
              label="To"
              value={background.to}
              onChange={(to) => onChange({ to })}
            />
          </Row>
          <SliderField
            label="Angle"
            value={background.angle}
            max={360}
            unit="°"
            onChange={(angle) => onChange({ angle })}
          />
        </>
      )}
      {background.kind === "image" && (
        <>
          <Button variant="outline" onClick={onPick}>
            <RiImageAddLine data-icon="inline-start" />
            {background.src ? "Replace image" : "Choose image"}
          </Button>
          <SliderField
            label="Darken"
            value={background.dim}
            unit="%"
            onChange={(dim) => onChange({ dim })}
          />
        </>
      )}
    </Section>
  );
}

// The asset itself: its name and size, and for print its guides.
function AssetControls({
  asset,
  showGuides,
  onShowGuidesChange,
  onChange,
}: {
  asset: Asset;
  showGuides: boolean;
  onShowGuidesChange: (show: boolean) => void;
  onChange: (patch: Partial<Pick<Asset, "name" | "width" | "height">>) => void;
}) {
  return (
    <Section title="Asset">
      <Field>
        <FieldLabel htmlFor="asset-name">Name</FieldLabel>
        <Input
          id="asset-name"
          value={asset.name}
          onChange={(event) => onChange({ name: event.target.value })}
          autoComplete="off"
        />
      </Field>
      {asset.presetId === "custom" ? (
        <Row>
          <NumberField
            id="asset-width"
            label="Width"
            value={asset.width}
            min={MIN_SIZE}
            onChange={(width) => onChange({ width })}
          />
          <NumberField
            id="asset-height"
            label="Height"
            value={asset.height}
            min={MIN_SIZE}
            onChange={(height) => onChange({ height })}
          />
        </Row>
      ) : (
        <Field>
          <FieldLabel>Size</FieldLabel>
          <FieldDescription>
            {assetSize(asset)}
            {asset.bleed > 0 &&
              ` · ${asset.width} × ${asset.height} px with bleed`}
          </FieldDescription>
        </Field>
      )}
      {asset.bleed > 0 && (
        <Field orientation="horizontal">
          <FieldLabel htmlFor="asset-guides">Trim and safe lines</FieldLabel>
          <Switch
            id="asset-guides"
            checked={showGuides}
            onCheckedChange={onShowGuidesChange}
          />
        </Field>
      )}
    </Section>
  );
}

// The design editor for the selection. With nothing selected it edits the
// asset and its background.
export function Inspector({
  selection,
  asset,
  showGuides,
  onShowGuidesChange,
  onAssetChange,
  onChange,
  onArrange,
  onBackgroundChange,
  onPickImage,
}: {
  selection: KitElement[];
  asset: Asset;
  showGuides: boolean;
  onShowGuidesChange: (show: boolean) => void;
  onAssetChange: (
    patch: Partial<Pick<Asset, "name" | "width" | "height">>,
  ) => void;
  onChange: Change;
  onArrange: (arrange: Arrange) => void;
  onBackgroundChange: (patch: Partial<Background>) => void;
  // Choose a picture for an element, or for the background.
  onPickImage: (target: string) => void;
}) {
  const [element] = selection;

  if (!element) {
    return (
      <FieldGroup className="p-4">
        <AssetControls
          asset={asset}
          showGuides={showGuides}
          onShowGuidesChange={onShowGuidesChange}
          onChange={onAssetChange}
        />
        <BackgroundControls
          background={asset.background}
          onChange={onBackgroundChange}
          onPick={() => onPickImage("background")}
        />
      </FieldGroup>
    );
  }

  if (selection.length > 1) {
    return (
      <FieldGroup className="p-4">
        <Section title={`${selection.length} elements`}>
          <ArrangeTools count={selection.length} onArrange={onArrange} />
        </Section>
      </FieldGroup>
    );
  }

  return (
    <FieldGroup className="p-4">
      <ArrangeTools count={1} onArrange={onArrange} />

      {element.type === "text" && (
        <TextControls element={element} onChange={onChange} />
      )}
      {element.type === "image" && (
        <ImageControls
          element={element}
          onChange={onChange}
          onPick={() => onPickImage(element.id)}
        />
      )}
      {element.type === "effect" && (
        <EffectControls element={element} onChange={onChange} />
      )}

      <Section title="Layer">
        <SliderField
          label="Opacity"
          value={element.opacity}
          unit="%"
          onChange={(opacity) => onChange({ opacity })}
        />
        <SelectField
          id="element-blend"
          label="Blend"
          value={element.blend}
          items={BLENDS}
          onChange={(blend) => onChange({ blend })}
        />
      </Section>

      <Section title="Position">
        <Row>
          <NumberField
            id="element-x"
            label="X"
            value={element.x}
            onChange={(x) => onChange({ x })}
          />
          <NumberField
            id="element-y"
            label="Y"
            value={element.y}
            onChange={(y) => onChange({ y })}
          />
        </Row>
        <Row>
          <NumberField
            id="element-width"
            label="Width"
            value={element.width}
            min={MIN_SIZE}
            onChange={(width) => onChange({ width })}
          />
          {element.type !== "text" && (
            <NumberField
              id="element-height"
              label="Height"
              value={element.height}
              min={MIN_SIZE}
              onChange={(height) => onChange({ height })}
            />
          )}
        </Row>
      </Section>
    </FieldGroup>
  );
}
