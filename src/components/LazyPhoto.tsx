"use client";

import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { photoSrc } from "@/lib/place-types";

/**
 * Google Places fotoğrafı. Her fotoğraf ücretli bir API isteği olduğu için
 * yalnızca ekrana yaklaştığında (200px kala) istenir. Tarayıcının yerleşik
 * loading="lazy" özelliği çok daha erken yüklediği için kullanılmaz.
 * Gizli (display: none) fotoğraflar ekranla kesişmediği için hiç istenmez.
 */
export function LazyPhoto({
  name,
  width,
  alt,
  className = "",
  imgClassName = "",
}: {
  name: string;
  width: number;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`bg-border/50 ${className}`}>
      {failed ? (
        <div className="grid size-full place-items-center text-muted">
          <ImageOff className="size-6" aria-hidden />
        </div>
      ) : (
        visible && (
          // Google fotoğrafları geçici URL'lere yönlendirildiği için next/image yerine <img>
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoSrc(name, width)}
            alt={alt}
            onError={() => setFailed(true)}
            className={`size-full object-cover ${imgClassName}`}
          />
        )
      )}
    </div>
  );
}
