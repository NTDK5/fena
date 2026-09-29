import type { SpotPayload } from "@/api/spots";
import type { Spot, SpotStatus } from "@/types";
import type { SpotHours } from "./constants";

export interface SpotFormValues {
  title: string;
  description: string;
  category: string;
  address: string;
  priceRange: string;
  lat: string;
  lng: string;
  bestTime: string;
  tags: string[];
  features: string[];
  website: string;
  instagram: string;
  facebook: string;
  twitter: string;
  phone: string;
  email: string;
  status: SpotStatus;
  hours: SpotHours;
  discoveredBy: string;
}

export function spotToFormValues(spot: Spot): SpotFormValues {
  return {
    title: spot.title,
    description: spot.description,
    category: spot.category,
    address: spot.address,
    priceRange: spot.priceRange,
    lat: spot.lat?.toString() ?? "",
    lng: spot.lng?.toString() ?? "",
    bestTime: spot.bestTime ?? "",
    tags: spot.tags ?? [],
    features: spot.features ?? [],
    website: spot.website ?? "",
    instagram: spot.instagram ?? "",
    facebook: spot.facebook ?? "",
    twitter: spot.twitter ?? "",
    phone: spot.phone ?? "",
    email: spot.email ?? "",
    status: spot.status ?? "approved",
    hours: (spot.hours as SpotHours | null | undefined) ?? {},
    discoveredBy: spot.discoveredBy ?? "",
  };
}

export function defaultSpotFormValues(): SpotFormValues {
  return {
    title: "",
    description: "",
    category: "photo_spot",
    address: "",
    priceRange: "low",
    lat: "",
    lng: "",
    bestTime: "",
    tags: [],
    features: [],
    website: "",
    instagram: "",
    facebook: "",
    twitter: "",
    phone: "",
    email: "",
    status: "approved",
    hours: {},
    discoveredBy: "",
  };
}

function trimOrUndefined(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed || undefined;
}

function normalizeHours(hours: SpotHours): SpotHours | undefined {
  const entries = Object.entries(hours).filter(([, v]) => v != null);
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export function formValuesToPayload(
  values: SpotFormValues,
  opts?: { includeStatus?: boolean; keptImages?: string[]; includeCredit?: boolean },
): SpotPayload {
  const payload: SpotPayload = {
    title: values.title.trim(),
    description: values.description.trim(),
    category: values.category,
    address: values.address.trim(),
    priceRange: values.priceRange,
  };

  const lat = values.lat.trim();
  const lng = values.lng.trim();
  if (lat) payload.lat = Number(lat);
  if (lng) payload.lng = Number(lng);

  const bestTime = trimOrUndefined(values.bestTime);
  if (bestTime) payload.bestTime = bestTime;

  if (values.tags.length) payload.tags = values.tags;
  if (values.features.length) payload.features = values.features;

  const website = trimOrUndefined(values.website);
  const instagram = trimOrUndefined(values.instagram);
  const facebook = trimOrUndefined(values.facebook);
  const twitter = trimOrUndefined(values.twitter);
  const phone = trimOrUndefined(values.phone);
  const email = trimOrUndefined(values.email);

  if (website) payload.website = website;
  if (instagram) payload.instagram = instagram;
  if (facebook) payload.facebook = facebook;
  if (twitter) payload.twitter = twitter;
  if (phone) payload.phone = phone;
  if (email) payload.email = email;

  const hours = normalizeHours(values.hours);
  if (hours) payload.hours = hours;

  if (opts?.includeStatus) payload.status = values.status;
  if (opts?.includeCredit) payload.discoveredBy = (values.discoveredBy || "").trim();

  if (opts?.keptImages) {
    payload.images = opts.keptImages;
    payload.thumbnail = opts.keptImages[0];
  }

  return payload;
}

export function buildSpotFormData(
  payload: Partial<SpotPayload>,
  files: File[],
): FormData {
  const form = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === "hours" && typeof value === "object") {
      form.append(key, JSON.stringify(value));
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((v) => form.append(key, String(v)));
      return;
    }
    form.append(key, String(value));
  });
  files.forEach((f) => form.append("images", f));
  return form;
}
