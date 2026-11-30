import "server-only";
import { cacheLife } from "next/cache";

const API = "https://places.googleapis.com/v1";

import type { PlaceType } from "./place-types";

type LocalizedText = { text: string; languageCode?: string };

export type PlaceSummary = {
  id: string;
  displayName?: LocalizedText;
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  primaryTypeDisplayName?: LocalizedText;
  currentOpeningHours?: { openNow?: boolean };
  photos?: { name: string }[];
};

export type PlaceDetails = PlaceSummary & {
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  editorialSummary?: LocalizedText;
  currentOpeningHours?: { openNow?: boolean; weekdayDescriptions?: string[] };
  reviews?: {
    name: string;
    rating?: number;
    relativePublishTimeDescription?: string;
    text?: LocalizedText;
    authorAttribution?: { displayName?: string };
  }[];
};

const SUMMARY_FIELDS = [
  "id",
  "displayName",
  "formattedAddress",
  "rating",
  "userRatingCount",
  "priceLevel",
  "primaryTypeDisplayName",
  "currentOpeningHours.openNow",
  "photos",
];

const DETAIL_FIELDS = [
  ...SUMMARY_FIELDS,
  "currentOpeningHours.weekdayDescriptions",
  "nationalPhoneNumber",
  "internationalPhoneNumber",
  "websiteUri",
  "googleMapsUri",
  "editorialSummary",
  "reviews",
];

export class PlacesError extends Error {}

/**
 * Google Places isteği. API anahtarı ortam değişkeninden (GOOGLE_PLACES_API_KEY)
 * okunur; tanımlı değilse başlık gönderilmez (ör. anahtarı ağ katmanında
 * ekleyen bir proxy arkasında çalışırken).
 */
async function placesFetch(
  path: string,
  init: RequestInit & { fieldMask: string[] },
) {
  const { fieldMask, headers, ...rest } = init;
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const res = await fetch(`${API}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      "X-Goog-FieldMask": fieldMask.join(","),
      ...(key ? { "X-Goog-Api-Key": key } : {}),
      ...headers,
    },
  });
  return res;
}

export type SearchParams = {
  query?: string;
  type?: PlaceType;
  lat?: number;
  lng?: number;
  locale: string;
};

export async function searchPlaces({
  query,
  type,
  lat,
  lng,
  locale,
}: SearchParams): Promise<PlaceSummary[]> {
  "use cache";
  cacheLife("hours");

  const hasLocation = lat !== undefined && lng !== undefined;
  const circle = hasLocation
    ? { center: { latitude: lat, longitude: lng }, radius: 3000 }
    : undefined;

  let res: Response;
  if (!query && circle) {
    // Metin yok ama konum var: yakındaki mekanlar
    res = await placesFetch("/places:searchNearby", {
      method: "POST",
      fieldMask: SUMMARY_FIELDS.map((f) => `places.${f}`),
      body: JSON.stringify({
        includedTypes: type ? [type] : ["cafe", "restaurant", "coworking_space", "bar", "bakery"],
        maxResultCount: 20,
        rankPreference: "POPULARITY",
        languageCode: locale,
        locationRestriction: { circle },
      }),
    });
  } else {
    // Tür seçiliyse metne eklenir; böylece "Kadıköy" araması "kafe Kadıköy" gibi çalışır
    const textQuery = [type?.replaceAll("_", " "), query]
      .filter(Boolean)
      .join(" in ");
    if (!textQuery) return [];
    res = await placesFetch("/places:searchText", {
      method: "POST",
      fieldMask: SUMMARY_FIELDS.map((f) => `places.${f}`),
      body: JSON.stringify({
        textQuery,
        ...(type ? { includedType: type } : {}),
        pageSize: 20,
        languageCode: locale,
        ...(circle ? { locationBias: { circle } } : {}),
      }),
    });
  }

  if (!res.ok) {
    throw new PlacesError(`Places search failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { places?: PlaceSummary[] };
  return data.places ?? [];
}

export async function getPlace(
  id: string,
  locale: string,
): Promise<PlaceDetails | null> {
  "use cache";
  cacheLife("hours");

  const res = await placesFetch(
    `/places/${encodeURIComponent(id)}?languageCode=${encodeURIComponent(locale)}`,
    { method: "GET", fieldMask: DETAIL_FIELDS },
  );
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) {
    throw new PlacesError(`Place details failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as PlaceDetails;
}

/** Fotoğrafın geçici, anahtarsız URL'sini döndürür. */
export async function getPhotoUri(
  name: string,
  maxWidth: number,
): Promise<string | null> {
  "use cache";
  cacheLife("hours");

  const res = await placesFetch(
    `/${name}/media?maxWidthPx=${maxWidth}&skipHttpRedirect=true`,
    { method: "GET", fieldMask: [] },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { photoUri?: string };
  return data.photoUri ?? null;
}
