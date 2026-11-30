"use client";

import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Crosshair, Loader2, Search, X } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { PLACE_TYPES, isPlaceType, type PlaceType } from "@/lib/place-types";

type Filters = { q: string; type?: PlaceType; lat?: string; lng?: string };

export function SearchForm() {
  // URL'deki "q" değiştiğinde (ör. öneri linki, geri tuşu) form durumunu sıfırla
  const params = useSearchParams();
  return <SearchFormInner key={params.get("q") ?? ""} />;
}

function SearchFormInner() {
  const t = useTranslations("Search");
  const tTypes = useTranslations("Types");
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(false);

  const current: Filters = {
    q: params.get("q") ?? "",
    type: isPlaceType(params.get("type")) ? (params.get("type") as PlaceType) : undefined,
    lat: params.get("lat") ?? undefined,
    lng: params.get("lng") ?? undefined,
  };
  const [q, setQ] = useState(current.q);

  function go(next: Partial<Filters>) {
    const merged = { ...current, q, ...next };
    const query: Record<string, string> = {};
    if (merged.q.trim()) query.q = merged.q.trim();
    if (merged.type) query.type = merged.type;
    if (merged.lat && merged.lng) {
      query.lat = merged.lat;
      query.lng = merged.lng;
    }
    startTransition(() => router.push({ pathname: "/", query }, { scroll: false }));
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) return setGeoError(true);
    setLocating(true);
    setGeoError(false);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        go({ lat: coords.latitude.toFixed(5), lng: coords.longitude.toFixed(5) });
      },
      () => {
        setLocating(false);
        setGeoError(true);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  const hasLocation = Boolean(current.lat && current.lng);

  return (
    <div className="flex flex-col gap-4">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go({});
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <label className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-surface px-4 shadow-sm focus-within:border-accent">
          <Search className="size-5 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">{t("placeholder")}</span>
          <input
            type="search"
            name="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("placeholder")}
            className="h-12 w-full bg-transparent outline-none placeholder:text-muted"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 font-medium text-accent-foreground transition hover:opacity-90 disabled:opacity-60"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t("submit")}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {hasLocation ? (
          <button
            type="button"
            onClick={() => go({ lat: undefined, lng: undefined })}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent-soft px-3 text-sm font-medium text-accent"
          >
            <Crosshair className="size-4" aria-hidden />
            {t("locationActive")}
            <X className="size-3.5" aria-label={t("clearLocation")} />
          </button>
        ) : (
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm hover:border-accent disabled:opacity-60"
          >
            {locating ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Crosshair className="size-4" aria-hidden />}
            {locating ? t("locating") : t("useLocation")}
          </button>
        )}

        <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />

        <div role="radiogroup" aria-label={t("typeLabel")} className="flex flex-wrap gap-2">
          {([undefined, ...PLACE_TYPES] as (PlaceType | undefined)[]).map((type) => {
            const active = current.type === type;
            return (
              <button
                key={type ?? "all"}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => go({ type })}
                className={`h-9 rounded-full border px-3 text-sm transition-colors ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface hover:border-foreground/40"
                }`}
              >
                {tTypes(type ?? "all")}
              </button>
            );
          })}
        </div>
      </div>

      {geoError && (
        <p role="alert" className="text-sm text-accent">
          {t("locationError")}
        </p>
      )}
    </div>
  );
}

export function SearchFormSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <div className="h-12 rounded-xl border border-border bg-surface" />
      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-9 w-20 rounded-full bg-border/60" />
        ))}
      </div>
    </div>
  );
}
