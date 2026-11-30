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
    publishTime?: string;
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

export class PlacesError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * Önbellekli fonksiyonların sonucu. Hata fırlatmak yerine sonuç döndürülür,
 * çünkü Next.js canlı sürümde "use cache" içinden fırlatılan hataların
 * mesajını gizler ve çağıran taraf kota dolduğunu (429) ayırt edemez.
 */
export type PlacesResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "quota" | "error" };

const failure = (err: unknown): PlacesResult<never> => {
  console.error(err);
  return {
    ok: false,
    reason: err instanceof PlacesError && err.status === 429 ? "quota" : "error",
  };
};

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

/**
 * Sonuçların öncelik vereceği ülke. Google, belirsiz aramaları (ör. "Kartal")
 * isteğin geldiği yere göre yorumlar; bunu sabitleyerek sunucunun nerede
 * çalıştığından bağımsız, tutarlı sonuçlar alınır.
 */
const REGION_CODE = "TR";

/** "Tümü" seçiliyken aranan varsayılan mekan türleri */
const DEFAULT_TYPES = ["cafe", "restaurant", "coworking_space", "bar", "bakery"];

/** Mekan değil, bölge/adres anlamına gelen Google türleri */
const AREA_TYPES = new Set([
  "country",
  "administrative_area_level_1",
  "administrative_area_level_2",
  "administrative_area_level_3",
  "administrative_area_level_4",
  "administrative_area_level_5",
  "administrative_area_level_6",
  "administrative_area_level_7",
  "locality",
  "sublocality",
  "sublocality_level_1",
  "sublocality_level_2",
  "sublocality_level_3",
  "sublocality_level_4",
  "sublocality_level_5",
  "neighborhood",
  "colloquial_area",
  "postal_code",
  "postal_town",
  "route",
  "street_address",
  "premise",
  "plus_code",
  "political",
  "geocode",
]);

/** Belirsiz aramalarda sorguya eklenen tür kelimeleri (bölge Türkiye olduğu için Türkçe) */
const FALLBACK_WORDS: Record<PlaceType | "all", string> = {
  all: "kafe restoran",
  cafe: "kafe",
  restaurant: "restoran",
  coworking_space: "ortak çalışma alanı",
  bar: "bar",
  bakery: "fırın pastane",
  library: "kütüphane",
};

type LatLng = { latitude: number; longitude: number };

/** Text Search'te bölge tespiti için ek olarak istenen alanlar */
type TextResult = PlaceSummary & {
  types?: string[];
  location?: LatLng;
  viewport?: { low: LatLng; high: LatLng };
};

const isArea = (p: TextResult) =>
  !p.types?.includes("establishment") &&
  (p.types ?? []).some((t) => AREA_TYPES.has(t));

/** İki nokta arası mesafe (metre) */
function distance(a: LatLng, b: LatLng) {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Bölgenin büyüklüğüne göre arama yarıçapı: 1-5 km arası */
function areaRadius(p: TextResult) {
  if (!p.viewport) return 2000;
  const half = distance(p.viewport.low, p.viewport.high) / 2;
  return Math.min(Math.max(half, 1000), 5000);
}

async function nearby(
  center: LatLng,
  radius: number,
  type: PlaceType | undefined,
  locale: string,
): Promise<PlaceSummary[]> {
  const res = await placesFetch("/places:searchNearby", {
    method: "POST",
    fieldMask: SUMMARY_FIELDS.map((f) => `places.${f}`),
    body: JSON.stringify({
      includedTypes: type ? [type] : DEFAULT_TYPES,
      maxResultCount: 20,
      rankPreference: "POPULARITY",
      languageCode: locale,
      regionCode: REGION_CODE,
      locationRestriction: { circle: { center, radius } },
    }),
  });
  if (!res.ok) {
    throw new PlacesError(`Places nearby search failed: ${res.status} ${await res.text()}`, res.status);
  }
  const data = (await res.json()) as { places?: PlaceSummary[] };
  return data.places ?? [];
}

async function textSearch(
  textQuery: string,
  type: PlaceType | undefined,
  locale: string,
  bias?: LatLng,
): Promise<TextResult[]> {
  const res = await placesFetch("/places:searchText", {
    method: "POST",
    fieldMask: [...SUMMARY_FIELDS, "types", "location", "viewport"].map((f) => `places.${f}`),
    body: JSON.stringify({
      textQuery,
      ...(type ? { includedType: type } : {}),
      pageSize: 20,
      languageCode: locale,
      regionCode: REGION_CODE,
      ...(bias ? { locationBias: { circle: { center: bias, radius: 3000 } } } : {}),
    }),
  });
  if (!res.ok) {
    throw new PlacesError(`Places search failed: ${res.status} ${await res.text()}`, res.status);
  }
  return ((await res.json()) as { places?: TextResult[] }).places ?? [];
}

/**
 * Bir bölgedeki popüler mekanlar. Arama dairesi komşu bölgelere taşabileceği
 * için adresinde bölgenin adı geçen mekanlar öne alınır.
 */
async function placesInArea(
  area: TextResult & { location: LatLng },
  type: PlaceType | undefined,
  locale: string,
): Promise<PlaceSummary[]> {
  const places = await nearby(area.location, areaRadius(area), type, locale);
  const name = area.displayName?.text.toLocaleLowerCase("tr");
  if (!name) return places;
  const inArea = (p: PlaceSummary) =>
    p.formattedAddress?.toLocaleLowerCase("tr").includes(name) ?? false;
  return [...places.filter(inArea), ...places.filter((p) => !inArea(p))];
}

const hasLocation = (p: TextResult): p is TextResult & { location: LatLng } =>
  p.location !== undefined;

export async function searchPlaces(
  params: SearchParams,
): Promise<PlacesResult<PlaceSummary[]>> {
  "use cache";
  try {
    const data = await findPlaces(params);
    cacheLife("hours");
    return { ok: true, data };
  } catch (err) {
    // Hatalar yalnızca kısa süre saklanır; kota dolduğunda Google'a art arda
    // istek gitmez ama bir dakika sonra yeniden denenir.
    cacheLife("seconds");
    return failure(err);
  }
}

async function findPlaces({
  query,
  type,
  lat,
  lng,
  locale,
}: SearchParams): Promise<PlaceSummary[]> {
  const userLocation =
    lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng } : undefined;

  // Metin yok ama konum var: yakındaki mekanlar
  if (!query) {
    return userLocation ? nearby(userLocation, 3000, type, locale) : [];
  }

  // Tür seçiliyse metne eklenir; böylece "Kadıköy" araması "cafe in Kadıköy" olur
  const textQuery = type ? `${type.replaceAll("_", " ")} in ${query}` : query;
  const results = await textSearch(textQuery, type, locale, userLocation);

  // Google bazen "Kartal" gibi aramalarda mekanlar yerine bölgenin kendisini
  // döndürür. İlk sonuç bir bölgeyse, o bölgedeki popüler mekanları getir.
  const [first] = results;
  if (first && isArea(first) && hasLocation(first)) {
    return placesInArea(first, type, locale);
  }

  // Kısa ve belirsiz aramalar (ör. "Beşiktaş": hem semt hem kulüp adı) bazen hiç
  // sonuç vermez. Aramaya tür kelimesi eklenerek ("Beşiktaş kafe restoran")
  // bir kez daha denenir.
  if (results.length === 0) {
    const retry = await textSearch(`${query} ${FALLBACK_WORDS[type ?? "all"]}`, type, locale, userLocation);
    const [area] = retry;
    if (area && isArea(area) && hasLocation(area)) {
      return placesInArea(area, type, locale);
    }
    return retry.filter((p) => !isArea(p));
  }

  // Mekan sonuçlarının arasına karışmış bölge/adres kayıtlarını ayıkla
  return results.filter((p) => !isArea(p));
}

export async function getPlace(
  id: string,
  locale: string,
): Promise<PlacesResult<PlaceDetails | null>> {
  "use cache";
  try {
    const res = await placesFetch(
      `/places/${encodeURIComponent(id)}?languageCode=${encodeURIComponent(locale)}`,
      { method: "GET", fieldMask: DETAIL_FIELDS },
    );
    if (res.status === 404 || res.status === 400) {
      cacheLife("hours");
      return { ok: true, data: null };
    }
    if (!res.ok) {
      throw new PlacesError(`Place details failed: ${res.status} ${await res.text()}`, res.status);
    }
    const data = (await res.json()) as PlaceDetails;
    cacheLife("hours");
    return { ok: true, data };
  } catch (err) {
    cacheLife("seconds");
    return failure(err);
  }
}

/** Fotoğrafın geçici, anahtarsız URL'sini döndürür. */
export async function getPhotoUri(
  name: string,
  maxWidth: number,
): Promise<string | null> {
  "use cache";
  const res = await placesFetch(
    `/${name}/media?maxWidthPx=${maxWidth}&skipHttpRedirect=true`,
    { method: "GET", fieldMask: [] },
  );
  const photoUri = res.ok ? ((await res.json()) as { photoUri?: string }).photoUri : undefined;
  if (!photoUri) {
    // Başarısız sonuç (ör. kota dolu) bir gün boyunca saklanmasın
    cacheLife("seconds");
    return null;
  }
  // Fotoğraf adresleri bir gün saklanır: aynı fotoğraf gün içinde tekrar
  // istendiğinde Google'a yeni (ücretli) istek gitmez.
  cacheLife({ stale: 300, revalidate: 86400, expire: 86400 });
  return photoUri;
}
