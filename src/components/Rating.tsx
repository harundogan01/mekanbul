import { Star } from "lucide-react";

export function Rating({ value, count, countLabel }: { value?: number; count?: number; countLabel?: string }) {
  if (value === undefined) return null;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
      <span className="font-medium">{value.toFixed(1)}</span>
      {count !== undefined && <span className="text-muted">({countLabel ?? count})</span>}
    </span>
  );
}
