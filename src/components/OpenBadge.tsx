export function OpenBadge({ open, openLabel, closedLabel }: { open?: boolean; openLabel: string; closedLabel: string }) {
  if (open === undefined) return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
        open
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
          : "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
      }`}
    >
      <span className={`size-1.5 rounded-full ${open ? "bg-emerald-500" : "bg-stone-500"}`} aria-hidden />
      {open ? openLabel : closedLabel}
    </span>
  );
}
