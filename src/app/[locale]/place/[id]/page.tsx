import { Suspense } from "react";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Clock, ExternalLink, Globe, MapPin, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getPlace } from "@/lib/places";
import { photoSrc } from "@/lib/place-types";
import { Rating } from "@/components/Rating";
import { OpenBadge } from "@/components/OpenBadge";

type Props = PageProps<"/[locale]/place/[id]">;

export async function generateMetadata({ params }: Props) {
  const { locale, id } = await params;
  const place = await getPlace(id, locale).catch(() => null);
  return { title: place?.displayName?.text };
}

export default async function PlacePage({ params }: Props) {
  // Dil kök parametreden okunur; dinamik "id" yalnızca Suspense içinde beklenir
  const locale = await rootLocale();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Place" });

  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        {t("back")}
      </Link>
      <Suspense fallback={<PlaceSkeleton label={t("loading")} />}>
        <PlaceDetailsView params={params} />
      </Suspense>
    </div>
  );
}

async function PlaceDetailsView({ params }: { params: Props["params"] }) {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "Place" });
  const place = await getPlace(id, locale);
  if (!place) notFound();

  const photos = place.photos?.slice(0, 5) ?? [];
  const hours = place.currentOpeningHours?.weekdayDescriptions;
  const hasContact = Boolean(place.nationalPhoneNumber || place.websiteUri);

  return (
    <article className="flex flex-col gap-8">
      {photos.length > 0 && (
        <div className="grid h-64 grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-2xl sm:h-96">
          {photos.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p.name}
              src={photoSrc(p.name, i === 0 ? 1200 : 500)}
              alt=""
              className={`size-full object-cover ${i === 0 ? "col-span-4 row-span-2 sm:col-span-2" : "hidden sm:block"}`}
            />
          ))}
        </div>
      )}

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">{place.displayName?.text}</h1>
          <OpenBadge open={place.currentOpeningHours?.openNow} openLabel={t("openNow")} closedLabel={t("closedNow")} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
          <Rating
            value={place.rating}
            count={place.userRatingCount}
            countLabel={place.userRatingCount !== undefined ? t("reviews", { count: place.userRatingCount }) : undefined}
          />
          {place.primaryTypeDisplayName && <span>{place.primaryTypeDisplayName.text}</span>}
        </div>
        {place.formattedAddress && (
          <p className="flex gap-1.5 text-muted">
            <MapPin className="mt-1 size-4 shrink-0" aria-hidden />
            {place.formattedAddress}
          </p>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {place.editorialSummary?.text && (
            <section className="flex flex-col gap-2">
              <h2 className="text-lg font-semibold">{t("about")}</h2>
              <p className="text-pretty">{place.editorialSummary.text}</p>
            </section>
          )}
          {place.reviews && place.reviews.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">{t("userReviews")}</h2>
              <ul className="flex flex-col gap-3">
                {place.reviews.map((r) => (
                  <li key={r.name} className="rounded-2xl border border-border bg-surface p-4">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{r.authorAttribution?.displayName}</span>
                      <span className="flex items-center gap-3 text-sm text-muted">
                        <Rating value={r.rating} />
                        {r.relativePublishTimeDescription}
                      </span>
                    </div>
                    {r.text?.text && <p className="line-clamp-6 text-sm text-pretty">{r.text.text}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          {hours && (
            <section className="rounded-2xl border border-border bg-surface p-4">
              <h2 className="mb-3 flex items-center gap-2 font-semibold">
                <Clock className="size-4" aria-hidden />
                {t("hours")}
              </h2>
              <ul className="flex flex-col gap-1 text-sm text-muted">
                {hours.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </section>
          )}
          {hasContact && (
            <section className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-4 text-sm">
              <h2 className="mb-1 font-semibold">{t("contact")}</h2>
              {place.nationalPhoneNumber && (
                <a
                  href={`tel:${place.internationalPhoneNumber ?? place.nationalPhoneNumber}`}
                  className="flex items-center gap-2 hover:text-accent"
                >
                  <Phone className="size-4" aria-hidden />
                  <span className="sr-only">{t("phone")}: </span>
                  {place.nationalPhoneNumber}
                </a>
              )}
              {place.websiteUri && (
                <a
                  href={place.websiteUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-accent"
                >
                  <Globe className="size-4" aria-hidden />
                  <span className="truncate">{t("website")}</span>
                </a>
              )}
            </section>
          )}
          {place.googleMapsUri && (
            <a
              href={place.googleMapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90"
            >
              {t("openInMaps")}
              <ExternalLink className="size-4" aria-hidden />
            </a>
          )}
        </aside>
      </div>
    </article>
  );
}

function PlaceSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-6">
      <div className="h-64 animate-pulse rounded-2xl bg-border/60 sm:h-96" />
      <div className="h-8 w-1/2 animate-pulse rounded bg-border/60" />
      <div className="h-4 w-1/3 animate-pulse rounded bg-border/60" />
    </div>
  );
}
