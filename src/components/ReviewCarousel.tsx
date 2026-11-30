"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Rating } from "./Rating";

export type Review = {
  id: string;
  author?: string;
  rating?: number;
  relativeTime?: string;
  text?: string;
};

export function ReviewCarousel({ reviews }: { reviews: Review[] }) {
  const t = useTranslations("Place");
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: reviews.length <= 1 });

  // Kaydırma konumundan aktif kartı ve kenarlara ulaşılıp ulaşılmadığını hesapla
  const sync = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(track.children) as HTMLElement[];
    const left = track.scrollLeft;
    let nearest = 0;
    cards.forEach((card, i) => {
      if (Math.abs(card.offsetLeft - track.offsetLeft - left) <
          Math.abs(cards[nearest].offsetLeft - track.offsetLeft - left)) nearest = i;
    });
    setActive(nearest);
    setEdges({
      start: left <= 4,
      end: left + track.clientWidth >= track.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    sync();
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      track.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [sync]);

  function goTo(index: number) {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;
    track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: "smooth" });
  }

  const step = (dir: 1 | -1) => goTo(Math.min(Math.max(active + dir, 0), reviews.length - 1));

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t("userReviews")}
      className="flex flex-col gap-3"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t("userReviews")}</h2>
          <p className="text-sm text-muted">{t("newestFirst")}</p>
        </div>
        {reviews.length > 1 && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={edges.start}
              aria-label={t("previous")}
              className="grid size-9 place-items-center rounded-full border border-border bg-surface transition hover:border-foreground/40 disabled:opacity-40"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={edges.end}
              aria-label={t("next")}
              className="grid size-9 place-items-center rounded-full border border-border bg-surface transition hover:border-foreground/40 disabled:opacity-40"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>

      <ul
        ref={trackRef}
        tabIndex={0}
        className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-2 outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-scrollbar]:hidden"
      >
        {reviews.map((r, i) => (
          <li
            key={r.id}
            aria-roledescription="slide"
            aria-label={t("reviewPosition", { current: i + 1, total: reviews.length })}
            className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-0.375rem)]"
          >
            <ReviewCard review={r} />
          </li>
        ))}
      </ul>

      {reviews.length > 1 && (
        <div className="flex justify-center gap-1.5">
          {reviews.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={t("reviewPosition", { current: i + 1, total: reviews.length })}
              aria-current={i === active}
              className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-accent" : "w-1.5 bg-border"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const t = useTranslations("Place");
  const [expanded, setExpanded] = useState(false);
  const long = (review.text?.length ?? 0) > 220;
  const initial = review.author?.trim().charAt(0).toLocaleUpperCase() ?? "?";

  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <header className="flex items-center gap-3">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-accent"
          aria-hidden
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{review.author}</p>
          <p className="text-xs text-muted">{review.relativeTime}</p>
        </div>
        <Rating value={review.rating} />
      </header>
      {review.text && (
        <div className="flex flex-col items-start gap-1">
          <p className={`text-sm text-pretty ${!expanded && long ? "line-clamp-5" : ""}`}>{review.text}</p>
          {long && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="text-sm font-medium text-accent hover:underline"
            >
              {expanded ? t("showLess") : t("readMore")}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
