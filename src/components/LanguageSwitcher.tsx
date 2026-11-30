"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

const LABELS: Record<Locale, string> = { tr: "Türkçe", en: "English" };

export function LanguageSwitcher() {
  const t = useTranslations("Header");
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onChange(next: Locale) {
    // Yol ve arama parametreleri tıklama anında okunur; böylece bileşen
    // render sırasında URL'ye bağımlı olmaz ve sayfa kabuğu statik kalır.
    const pathname = window.location.pathname.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/";
    const query = Object.fromEntries(new URLSearchParams(window.location.search));
    startTransition(() => {
      router.replace({ pathname, query }, { locale: next });
    });
  }

  return (
    <label className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface pl-3 pr-1 text-sm">
      <Languages className="size-4 text-muted" aria-hidden />
      <span className="sr-only">{t("language")}</span>
      <select
        value={locale}
        disabled={pending}
        onChange={(e) => onChange(e.target.value as Locale)}
        className="cursor-pointer appearance-none bg-transparent pr-2 outline-none disabled:opacity-50"
      >
        {routing.locales.map((l) => (
          <option key={l} value={l} className="bg-surface text-foreground">
            {LABELS[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
