import { RiImageAddLine } from "@remixicon/react";
import { resolveText, type Details } from "./details";
import { fontFamily, type KitElement } from "./model";

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export function boxClass(element: KitElement) {
  return element.type === "text"
    ? "absolute min-h-[1lh] touch-none whitespace-pre-wrap wrap-break-word select-none"
    : "absolute touch-none select-none";
}

// Where an element sits and how it looks. The outline drawn around a
// selected element repeats its box, and wants the shape without the looks.
export function boxStyle(
  element: KitElement,
  shapeOnly = false,
): React.CSSProperties {
  const shape: React.CSSProperties = {
    left: element.x,
    top: element.y,
    width: element.width,
  };
  if (element.type === "text") {
    // Everything that decides how tall the text comes out.
    Object.assign(shape, {
      fontFamily: fontFamily(element.font),
      fontWeight: element.weight,
      fontSize: element.fontSize,
      lineHeight: element.lineHeight,
      letterSpacing: `${element.letterSpacing / 100}em`,
      textTransform: element.textCase,
      textAlign: element.align,
    } satisfies React.CSSProperties);
  } else {
    shape.height = element.height;
  }
  if (shapeOnly) return shape;

  const look: React.CSSProperties = {
    ...shape,
    opacity: element.opacity / 100,
    mixBlendMode: element.blend as React.CSSProperties["mixBlendMode"],
  };
  if (element.type === "text") {
    return {
      ...look,
      color: element.color,
      WebkitTextStroke: element.strokeWidth
        ? `${element.strokeWidth}px ${element.strokeColor}`
        : undefined,
      // Keep the outline behind the letters so it doesn't eat into them.
      paintOrder: "stroke fill",
      textShadow: element.shadow
        ? `${element.shadowX}px ${element.shadowY}px ${element.shadowBlur}px ${element.shadowColor}`
        : undefined,
    };
  }
  if (element.type === "image") {
    return { ...look, borderRadius: element.radius, overflow: "hidden" };
  }
  const strength = (element.opacity / 100) * (element.amount / 100);
  if (element.kind === "blur") {
    return { ...look, backdropFilter: `blur(${element.amount * 0.4}px)` };
  }
  if (element.kind === "glow") {
    return {
      ...look,
      opacity: strength,
      backgroundImage: `radial-gradient(closest-side, ${element.color}, transparent)`,
    };
  }
  return { ...look, opacity: strength, backgroundImage: NOISE };
}

// An element's text as the flyer shows it, with detail fields filled in. A
// field with nothing in it shows its name, dimmed.
function ShownText({ text, details }: { text: string; details: Details }) {
  return resolveText(text, details).map((part, index) =>
    part.empty ? (
      <span key={index} className="opacity-40">
        {part.text}
      </span>
    ) : (
      part.text
    ),
  );
}

// What goes inside an element's box.
export function ElementContent({
  element,
  details,
}: {
  element: KitElement;
  details: Details;
}) {
  if (element.type === "text") {
    return <ShownText text={element.text} details={details} />;
  }
  if (element.type === "effect") return null;
  if (!element.src) {
    return (
      // Sized off the box itself, so it reads at any asset size.
      <div className="@container size-full">
        <div className="flex size-full flex-col items-center justify-center gap-[2cqw] bg-white/10 text-center text-[4.5cqw] text-white/60 outline-dashed outline-[0.6cqw] -outline-offset-[0.6cqw] outline-white/30">
          <RiImageAddLine className="size-[10cqw]" />
          Double-click to choose an image
        </div>
      </div>
    );
  }
  const focus = `${element.focusX}% ${element.focusY}%`;
  return (
    // A picked file is a blob URL, which next/image can't optimise.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={element.src}
      alt=""
      draggable={false}
      className="pointer-events-none size-full"
      style={{
        objectFit: element.fit,
        objectPosition: focus,
        transform: `scale(${element.zoom})`,
        transformOrigin: focus,
        filter: `brightness(${element.brightness}%) contrast(${element.contrast}%) saturate(${element.saturation}%) grayscale(${element.grayscale}%) blur(${element.blur}px)`,
      }}
    />
  );
}
