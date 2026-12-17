// Placeholder events for the MVP landing page.
// This is the single source of dummy data until the grid reads from Convex;
// convex/seed.ts inserts the same list.

export type EventItem = {
  id: string;
  title: string;
  venue: string;
  city: string;
  state: string;
  /** ISO date (YYYY-MM-DD) in the venue's local time. */
  date: string;
  genre: string;
  imageUrl: string;
};

const ROWS = [
  ["Neon Cathedral", "Brooklyn Mirage", "New York", "NY", "2027-01-08", "Techno"],
  ["Low End Theory", "Exchange LA", "Los Angeles", "CA", "2027-01-08", "Bass"],
  ["Sunrise Ritual", "Club Space", "Miami", "FL", "2027-01-09", "House"],
  ["Warehouse 312", "Radius", "Chicago", "IL", "2027-01-09", "Tech House"],
  ["Desert Bloom", "Walter Where?House", "Phoenix", "AZ", "2027-01-09", "Melodic House"],
  ["Afterglow", "Zouk", "Las Vegas", "NV", "2027-01-10", "Big Room"],
  ["Mile High Frequencies", "Mission Ballroom", "Denver", "CO", "2027-01-10", "Dubstep"],
  ["Fog City Sessions", "The Midway", "San Francisco", "CA", "2027-01-15", "Progressive"],
  ["Peach State Pressure", "District", "Atlanta", "GA", "2027-01-15", "Drum & Bass"],
  ["Lone Star Rave", "Stereo Live", "Houston", "TX", "2027-01-16", "Trance"],
  ["Emerald Hours", "Q Nightclub", "Seattle", "WA", "2027-01-16", "Deep House"],
  ["Motor City Machine", "TV Lounge", "Detroit", "MI", "2027-01-16", "Techno"],
  ["Sixth Street Static", "The Concourse Project", "Austin", "TX", "2027-01-17", "House"],
  ["Capitol Sound", "Echostage", "Washington", "DC", "2027-01-22", "Future Bass"],
  ["Harbor Lights", "Big Night Live", "Boston", "MA", "2027-01-23", "Electro"],
  ["Bayou Bounce", "Republic NOLA", "New Orleans", "LA", "2027-01-23", "Trap"],
] as const;

export const SEED_EVENTS: EventItem[] = ROWS.map(
  ([title, venue, city, state, date, genre], i) => ({
    id: `seed-${i + 1}`,
    title,
    venue,
    city,
    state,
    date,
    genre,
    imageUrl: `https://picsum.photos/seed/firstwefest-${i + 1}/800/1000`,
  }),
);
