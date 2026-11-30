/** Arama formunda sunulan mekan türleri (Google Places "includedType" değerleri). */
export const PLACE_TYPES = [
  "cafe",
  "restaurant",
  "coworking_space",
  "bar",
  "bakery",
  "library",
] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];

export const isPlaceType = (v: unknown): v is PlaceType =>
  typeof v === "string" && (PLACE_TYPES as readonly string[]).includes(v);

/** Tarayıcıda kullanılacak fotoğraf adresi (kendi API route'umuz üzerinden). */
export const photoSrc = (name: string, width = 600) =>
  `/api/photo?name=${encodeURIComponent(name)}&w=${width}`;
