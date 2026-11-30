import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <p className="text-6xl font-bold text-accent">404</p>
      <h1 className="text-xl font-semibold">{t("title")}</h1>
      <Link href="/" className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-foreground">
        {t("back")}
      </Link>
    </div>
  );
}
