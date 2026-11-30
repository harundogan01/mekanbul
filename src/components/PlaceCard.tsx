import { useTranslations } from "next-intl";
import { ImageOff, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { PlaceSummary } from "@/lib/places";
import { photoSrc } from "@/lib/place-types";
import { Rating } from "./Rating";
import { OpenBadge } from "./OpenBadge";

export function PlaceCard({ place }: { place: PlaceSummary }) {
  const t = useTranslations("Place");
  const photo = place.photos?.[0]?.name;

  return (
    <Link
      href={`/place/${place.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-accent"
    >
      <div className="relative aspect-[4/3] bg-border/50">
        {photo ? (
          // Google fotoğrafları geçici URL'lere yönlendirildiği için next/image yerine <img>
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoSrc(photo, 600)}
            alt={place.displayName?.text ?? ""}
            loading="lazy"
            className="size-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid size-full place-items-center text-muted">
            <ImageOff className="size-6" aria-label={t("noPhoto")} />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug">{place.displayName?.text}</h3>
          <Rating value={place.rating} count={place.userRatingCount} />
        </div>
        {place.primaryTypeDisplayName && (
          <p className="text-sm text-muted">{place.primaryTypeDisplayName.text}</p>
        )}
        {place.formattedAddress && (
          <p className="flex gap-1.5 text-sm text-muted">
            <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span className="line-clamp-2">{place.formattedAddress}</span>
          </p>
        )}
        <div className="mt-auto pt-1">
          <OpenBadge open={place.currentOpeningHours?.openNow} openLabel={t("openNow")} closedLabel={t("closedNow")} />
        </div>
      </div>
    </Link>
  );
}
