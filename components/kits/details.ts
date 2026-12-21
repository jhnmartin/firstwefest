// The event's facts. Text elements can show any of them by naming the field
// in braces, e.g. "Doors {Doors open} · {Venue name}".

export type Act = { id: string; name: string; headliner: boolean };

export type Details = {
  eventName: string;
  eventDate: Date | undefined;
  tagline: string;
  doorsOpenDate: Date | undefined;
  doorsOpenTime: string;
  doorsCloseDate: Date | undefined;
  doorsCloseTime: string;
  doorsText: string;
  venueName: string;
  venueAddress: string;
  lineup: Act[];
  price: string;
  age: string;
  dressCode: string;
  ticketLink: string;
  presentedBy: string;
  sponsors: string;
};

export const EMPTY_DETAILS: Details = {
  eventName: "",
  eventDate: undefined,
  tagline: "",
  doorsOpenDate: undefined,
  doorsOpenTime: "",
  doorsCloseDate: undefined,
  doorsCloseTime: "",
  doorsText: "",
  venueName: "",
  venueAddress: "",
  lineup: [],
  price: "",
  age: "",
  dressCode: "",
  ticketLink: "",
  presentedBy: "",
  sponsors: "",
};

export const AGES = [
  { label: "Not set", value: "" },
  { label: "All ages", value: "All ages" },
  { label: "18+", value: "18+" },
  { label: "21+", value: "21+" },
];

export function formatDate(date: Date | undefined) {
  return (
    date?.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }) ?? ""
  );
}

// "21:00" → "9 PM", "21:30" → "9:30 PM".
export function formatTime(time: string) {
  if (!/^\d{1,2}:\d{2}/.test(time)) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const hour = hours % 12 || 12;
  const suffix = hours < 12 ? "AM" : "PM";
  return minutes
    ? `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`
    : `${hour} ${suffix}`;
}

const ACT_SEPARATOR = " · ";

function acts(details: Details, filter: (act: Act) => boolean) {
  return details.lineup
    .filter((act) => act.name.trim() && filter(act))
    .map((act) => act.name.trim())
    .join(ACT_SEPARATOR);
}

type Token = { label: string; value: (details: Details) => string };

// Every field a text element can show, grouped as the Details panel is.
export const TOKEN_GROUPS: { label: string; tokens: Token[] }[] = [
  {
    label: "Event",
    tokens: [
      { label: "Event name", value: (d) => d.eventName },
      { label: "Event date", value: (d) => formatDate(d.eventDate) },
      { label: "Tagline", value: (d) => d.tagline },
    ],
  },
  {
    label: "Doors",
    tokens: [
      // The time when there is one, else the date.
      {
        label: "Doors open",
        value: (d) =>
          formatTime(d.doorsOpenTime) || formatDate(d.doorsOpenDate),
      },
      {
        label: "Doors close",
        value: (d) =>
          formatTime(d.doorsCloseTime) || formatDate(d.doorsCloseDate),
      },
      { label: "Doors text", value: (d) => d.doorsText },
    ],
  },
  {
    label: "Venue",
    tokens: [
      { label: "Venue name", value: (d) => d.venueName },
      { label: "Venue address", value: (d) => d.venueAddress },
    ],
  },
  {
    label: "Lineup",
    tokens: [
      { label: "Headliners", value: (d) => acts(d, (act) => act.headliner) },
      { label: "Support", value: (d) => acts(d, (act) => !act.headliner) },
      { label: "Lineup", value: (d) => acts(d, () => true) },
    ],
  },
  {
    label: "Tickets & entry",
    tokens: [
      { label: "Price", value: (d) => d.price },
      { label: "Age", value: (d) => d.age },
      { label: "Dress code", value: (d) => d.dressCode },
      { label: "Ticket link", value: (d) => d.ticketLink },
    ],
  },
  {
    label: "Presenters",
    tokens: [
      { label: "Presented by", value: (d) => d.presentedBy },
      { label: "Sponsors", value: (d) => d.sponsors },
    ],
  },
];

const TOKENS = new Map(
  TOKEN_GROUPS.flatMap((group) => group.tokens).map((token) => [
    token.label.toLowerCase(),
    token,
  ]),
);

export function tokenText(label: string) {
  return `{${label}}`;
}

// A run of an element's text. `empty` marks a field with nothing in it yet,
// which shows as its own name.
export type TextPart = { text: string; empty: boolean };

// Swap each {Field name} in the text for that field's value. Braces that
// don't name a field are left as typed.
export function resolveText(text: string, details: Details): TextPart[] {
  return text
    .split(/(\{[^{}]+\})/)
    .filter(Boolean)
    .map((part) => {
      const token = TOKENS.get(part.slice(1, -1).trim().toLowerCase());
      if (!part.startsWith("{") || !token) return { text: part, empty: false };
      const value = token.value(details).trim();
      return value
        ? { text: value, empty: false }
        : { text: tokenText(token.label), empty: true };
    });
}

// What a group of details holds so far, on one line, for the list of groups.
export function groupSummary(label: string, details: Details) {
  const group = TOKEN_GROUPS.find((item) => item.label === label)!;
  // The lineup's three fields overlap; the full lineup says it all.
  const tokens =
    label === "Lineup"
      ? group.tokens.filter((t) => t.label === "Lineup")
      : group.tokens;
  return tokens
    .map((token) => token.value(details).trim())
    .filter(Boolean)
    .join(" · ");
}
