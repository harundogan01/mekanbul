import { getTranslations } from "next-intl/server";
import { SearchX, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { searchPlaces } from "@/lib/places";
import { isPlaceType } from "@/lib/place-types";
import { PlaceCard } from "./PlaceCard";

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const toCoord = (v: string | undefined, max: number) => {
  const n = Number(v);
  return v && Number.isFinite(n) && Math.abs(n) <= max ? n : undefined;
};

const SUGGESTIONS = ["Kadıköy", "Beşiktaş", "Kızılay, Ankara", "Alsancak, İzmir"];

export async function Results({
  locale,
  searchParams,
}: {
  locale: string;
  searchParams: Promise<RawParams>;
}) {
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "Results" });

  const query = first(sp.q)?.trim() || undefined;
  const rawType = first(sp.type);
  const type = isPlaceType(rawType) ? rawType : undefined;
  let lat = toCoord(first(sp.lat), 90);
  let lng = toCoord(first(sp.lng), 180);
  if (lat === undefined || lng === undefined) lat = lng = undefined;

  if (!query && lat === undefined) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
        <Sparkles className="size-8 text-accent" aria-hidden />
        <p className="text-muted">{t("start")}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <span className="sr-only">{t("suggestions")}</span>
          {SUGGESTIONS.map((s) => (
            <Link
              key={s}
              href={{ pathname: "/", query: { q: s, ...(type ? { type } : {}) } }}
              className="rounded-full bg-accent-soft px-3 py-1.5 text-sm font-medium text-accent hover:opacity-80"
            >
              {s}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const result = await searchPlaces({ query, type, lat, lng, locale });
  if (!result.ok) {
    return (
      <p role="alert" className="rounded-2xl border border-border bg-surface p-6 text-center text-muted">
        {result.reason === "quota" ? t("quota") : t("error")}
      </p>
    );
  }
  const places = result.data;

  if (places.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
        <SearchX className="size-8 text-muted" aria-hidden />
        <p className="text-muted">{t("empty")}</p>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <p className="text-sm text-muted" aria-live="polite">
        {t("count", { count: places.length })}
      </p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {places.map((p) => (
          <PlaceCard key={p.id} place={p} />
        ))}
      </div>
    </section>
  );
}

export function ResultsSkeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label={label}>
      <div className="h-4 w-32 rounded bg-border/60" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="aspect-[4/3] animate-pulse bg-border/60" />
            <div className="flex flex-col gap-2 p-4">
              <div className="h-4 w-2/3 animate-pulse rounded bg-border/60" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-border/60" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
