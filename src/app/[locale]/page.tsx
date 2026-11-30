import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { SearchForm, SearchFormSkeleton } from "@/components/SearchForm";
import { Results, ResultsSkeleton } from "@/components/Results";

export default function HomePage({ params, searchParams }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Home");
  const tr = useTranslations("Results");

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-6">
        <div className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{t("heroTitle")}</h1>
          <p className="text-lg text-muted text-pretty">{t("heroSubtitle")}</p>
        </div>
        <Suspense fallback={<SearchFormSkeleton />}>
          <SearchForm />
        </Suspense>
      </section>

      <Suspense fallback={<ResultsSkeleton label={tr("loading")} />}>
        <Results locale={locale} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
