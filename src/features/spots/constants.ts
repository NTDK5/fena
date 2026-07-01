import type { PriceRange, SpotCategory, SpotStatus } from "@/types";

export const SPOT_CATEGORIES: SpotCategory[] = [
  "photo_spot",
  "activity",
  "gallery",
  "workspace",
  "restaurant",
  "art",
  "sports",
  "entertainment",
  "nature",
  "culture",
  "nightlife",
];

export const SPOT_STATUSES: SpotStatus[] = ["pending", "approved", "rejected"];

export const PRICE_RANGES: PriceRange[] = ["free", "low", "medium", "high"];

export const MAX_SPOT_IMAGES = 5;

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export type Weekday = (typeof WEEKDAYS)[number];

export type SpotHours = Partial<Record<Weekday, [number, number] | null>>;

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};
