"use client";

import { useRef } from "react";
import {
  RiAlignCenter,
  RiAlignLeft,
  RiAlignRight,
  RiBracesLine,
} from "@remixicon/react";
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
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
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
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TOKEN_GROUPS, tokenText } from "./details";
import {
  FONTS,
  MIN_FONT_SIZE,
  MIN_WIDTH,
  registryEntry,
  type Align,
  type KitElement,
} from "./model";

function NumberField({
  id,
  label,
  value,
  min,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min?: number;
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
        onChange={(event) => {
          const next = event.target.valueAsNumber;
          if (!Number.isNaN(next)) onChange(Math.max(min ?? -Infinity, next));
        }}
      />
    </Field>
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

// The design editor for the selected element. With nothing selected it
// edits the asset itself.
export function Inspector({
  element,
  background,
  onChange,
  onBackgroundChange,
}: {
  element: KitElement | undefined;
  background: string;
  onChange: (patch: Partial<KitElement>) => void;
  onBackgroundChange: (color: string) => void;
}) {
  if (!element) {
    return (
      <FieldGroup className="p-4">
        <FieldSet>
          <FieldLegend>Flyer</FieldLegend>
          <Field orientation="horizontal">
            <FieldLabel htmlFor="asset-background">Background</FieldLabel>
            <Input
              id="asset-background"
              type="color"
              value={background}
              onChange={(event) => onBackgroundChange(event.target.value)}
              className="w-12 p-0.5"
            />
          </Field>
        </FieldSet>
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Nothing selected</EmptyTitle>
            <EmptyDescription>
              Select an element to edit its design.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </FieldGroup>
    );
  }

  return (
    <FieldGroup className="p-4">
      <FieldSet>
        <FieldLegend>{registryEntry(element.type).label}</FieldLegend>
        <TextEditor
          text={element.text}
          onChange={(text) => onChange({ text })}
        />
        <Field>
          <FieldLabel htmlFor="element-font">Font</FieldLabel>
          <Select
            items={FONTS}
            value={element.font}
            onValueChange={(value) => {
              if (value) onChange({ font: value });
            }}
          >
            <SelectTrigger id="element-font" className="w-full">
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
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            id="element-font-size"
            label="Size"
            value={element.fontSize}
            min={MIN_FONT_SIZE}
            onChange={(fontSize) => onChange({ fontSize })}
          />
          <Field>
            <FieldLabel htmlFor="element-color">Color</FieldLabel>
            <Input
              id="element-color"
              type="color"
              value={element.color}
              onChange={(event) => onChange({ color: event.target.value })}
              className="p-0.5"
            />
          </Field>
        </div>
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
      </FieldSet>

      <FieldSet>
        <FieldLegend>Position</FieldLegend>
        <div className="grid grid-cols-3 gap-3">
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
          <NumberField
            id="element-width"
            label="Width"
            value={element.width}
            min={MIN_WIDTH}
            onChange={(width) => onChange({ width })}
          />
        </div>
      </FieldSet>
    </FieldGroup>
  );
}
